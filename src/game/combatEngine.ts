import {
  ABILITY_UPGRADES,
  ARMORS,
  BOSS_ENEMIES,
  REGULAR_ENEMIES,
  WEAPONS,
  type EnemySpriteId,
  type EnemyTemplate,
} from './gameData';
import { upgradeCost, xpForNextLevel, xpRewardForEnemy } from './mathModel';

export type EnemyIntent =
  | { type: 'attack'; damage: number; label: string }
  | { type: 'charging'; nextDamage: number; label: string }
  | { type: 'heavy'; damage: number; label: string };

export interface ActiveEnemy {
  templateId: string;
  name: string;
  title: string;
  spriteId: EnemySpriteId;
  level: number;
  isBoss: boolean;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  goldReward: number;
  xpReward: number;
  specialName: string;
  specialMultiplier: number;
  behavior: EnemyTemplate['behavior'];
  intent: EnemyIntent;
  turnCount: number;
}

export interface UpgradeRanks {
  strength: number;
  vitality: number;
  precision: number;
  greed: number;
}

export interface HeroState {
  level: number;
  xp: number;
  xpToNext: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  energy: number;
  maxEnergy: number;
  energyRegenTimerSec: number;
  gold: number;
  crystals: number;
  potions: number;
  weaponId: string;
  armorId: string;
  ownedWeapons: string[];
  ownedArmors: string[];
  upgrades: UpgradeRanks;
  bonusAtkFromLoot: number;
  streak: number;
  bestStreak: number;
  battlesWon: number;
  battlesLost: number;
  bossesDefeated: number;
  fightsOnCurrentLevel: number;
  defending: boolean;
}

export interface DerivedHeroStats {
  atk: number;
  def: number;
  maxHp: number;
  critChance: number; // 0..100
  goldMultiplier: number;
}

export const ENERGY_MAX = 6;
export const ENERGY_REGEN_SECONDS = 25;
export const ENERGY_REFILL_CRYSTALS = 10;
export const STREAK_SAVE_CRYSTALS = 15;
export const POTION_COST_GOLD = 25;

export function createInitialHero(): HeroState {
  const hero: HeroState = {
    level: 1,
    xp: 0,
    xpToNext: xpForNextLevel(1),
    hp: 65,
    maxHp: 65,
    mp: 30,
    maxMp: 30,
    energy: ENERGY_MAX,
    maxEnergy: ENERGY_MAX,
    energyRegenTimerSec: ENERGY_REGEN_SECONDS,
    gold: 40,
    crystals: 18, // Gives player an initial taste of premium currency (standard F2P hook!)
    potions: 2,
    weaponId: WEAPONS[0].id,
    armorId: ARMORS[0].id,
    ownedWeapons: [WEAPONS[0].id],
    ownedArmors: [ARMORS[0].id],
    upgrades: {
      strength: 0,
      vitality: 0,
      precision: 0,
      greed: 0,
    },
    bonusAtkFromLoot: 0,
    streak: 0,
    bestStreak: 0,
    battlesWon: 0,
    battlesLost: 0,
    bossesDefeated: 0,
    fightsOnCurrentLevel: 0,
    defending: false,
  };
  return hero;
}

export function getHeroStats(hero: HeroState): DerivedHeroStats {
  const weapon = WEAPONS.find((w) => w.id === hero.weaponId) ?? WEAPONS[0];
  const armor = ARMORS.find((a) => a.id === hero.armorId) ?? ARMORS[0];

  const baseAtk = 7 + (hero.level - 1) * 3;
  const baseDef = 2 + Math.floor((hero.level - 1) * 1.4);
  const baseHp = 65 + (hero.level - 1) * 14;

  const atk = baseAtk + weapon.atkBonus + hero.upgrades.strength * 3 + hero.bonusAtkFromLoot;
  const def = baseDef + armor.defBonus;
  const maxHp = baseHp + armor.hpBonus + hero.upgrades.vitality * 18;
  const critChance = Math.min(60, 8 + weapon.critBonus + hero.upgrades.precision * 4);
  const goldMultiplier = 1 + hero.upgrades.greed * 0.15 + Math.min(hero.streak, 5) * 0.08;

  return { atk, def, maxHp, critChance, goldMultiplier };
}

export function spawnEnemy(heroLevel: number, battlesWon: number): ActiveEnemy {
  // Every 4th fight (battlesWon = 3, 7, 11, ...) is a Zone Boss!
  const isBossFight = battlesWon > 0 && (battlesWon + 1) % 4 === 0;
  let template: EnemyTemplate;

  if (isBossFight) {
    const bossIndex = Math.min(
      BOSS_ENEMIES.length - 1,
      Math.floor(battlesWon / 4) % BOSS_ENEMIES.length
    );
    template = BOSS_ENEMIES[bossIndex];
  } else {
    const eligible = REGULAR_ENEMIES.filter((e) => e.minLevel <= heroLevel + 1);
    const pool = eligible.length > 0 ? eligible : [REGULAR_ENEMIES[0]];
    const idx = battlesWon % pool.length;
    template = pool[idx];
  }

  const levelScale = Math.max(1, heroLevel);
  const hpMultiplier = 1 + (levelScale - 1) * 0.24;
  const atkMultiplier = 1 + (levelScale - 1) * 0.19;

  const maxHp = Math.round(template.baseHp * hpMultiplier);
  const atk = Math.round(template.baseAtk * atkMultiplier);
  const def = Math.round(template.baseDef + (levelScale - 1) * 0.8);
  const goldReward = Math.round(template.goldBase * (1 + (levelScale - 1) * 0.16));
  const xpReward = xpRewardForEnemy(levelScale, template.isBoss);

  const initialIntent: EnemyIntent = {
    type: 'attack',
    damage: atk,
    label: `Angriber (${atk})`,
  };

  return {
    templateId: template.id,
    name: template.name,
    title: template.title,
    spriteId: template.spriteId,
    level: levelScale,
    isBoss: template.isBoss,
    hp: maxHp,
    maxHp,
    atk,
    def,
    goldReward,
    xpReward,
    specialName: template.specialName,
    specialMultiplier: template.specialMultiplier,
    behavior: template.behavior,
    intent: initialIntent,
    turnCount: 0,
  };
}

export function computeNextEnemyIntent(enemy: ActiveEnemy): EnemyIntent {
  const nextTurn = enemy.turnCount + 1;
  const specialDamage = Math.round(enemy.atk * enemy.specialMultiplier);

  // If previously charging, unleash the telegraphed heavy attack!
  if (enemy.intent.type === 'charging') {
    return {
      type: 'heavy',
      damage: enemy.intent.nextDamage,
      label: `${enemy.specialName} (${enemy.intent.nextDamage})!`,
    };
  }

  // Chargers, casters, juggernauts, and bosses telegraph heavy strikes periodically
  const chargesOften =
    enemy.isBoss ||
    enemy.behavior === 'charger' ||
    enemy.behavior === 'caster' ||
    enemy.behavior === 'juggernaut';

  if (chargesOften && nextTurn % 3 === 2) {
    return {
      type: 'charging',
      nextDamage: specialDamage,
      label: `Lader ${enemy.specialName} op...`,
    };
  }

  return {
    type: 'attack',
    damage: enemy.atk,
    label: `Angriber (${enemy.atk})`,
  };
}

export interface PlayerActionResult {
  hero: HeroState;
  enemy: ActiveEnemy;
  damageDealt: number;
  healedAmount: number;
  isCrit: boolean;
  enemyDefeated: boolean;
  leveledUp: boolean;
  levelsGained: number;
  goldEarned: number;
  xpEarned: number;
  logMessage: string;
}

export type CombatActionType = 'attack' | 'power' | 'defend' | 'potion';

export function resolvePlayerAction(
  hero: HeroState,
  enemy: ActiveEnemy,
  action: CombatActionType,
  rng: () => number = Math.random
): PlayerActionResult {
  if (enemy.hp <= 0) {
    return {
      hero,
      enemy,
      damageDealt: 0,
      healedAmount: 0,
      isCrit: false,
      enemyDefeated: false,
      leveledUp: false,
      levelsGained: 0,
      goldEarned: 0,
      xpEarned: 0,
      logMessage: `${enemy.name} er allerede besejret.`,
    };
  }

  const stats = getHeroStats(hero);
  const nextHero: HeroState = { ...hero, defending: false };
  const nextEnemy: ActiveEnemy = { ...enemy };

  let damageDealt = 0;
  let healedAmount = 0;
  let isCrit = false;
  let logMessage = '';

  if (action === 'attack') {
    const variance = 0.9 + rng() * 0.2;
    isCrit = rng() * 100 < stats.critChance;
    const raw = Math.max(3, Math.round(stats.atk * variance - enemy.def * 0.45));
    damageDealt = isCrit ? Math.round(raw * 1.75) : raw;
    nextEnemy.hp = Math.max(0, enemy.hp - damageDealt);
    nextHero.mp = Math.min(nextHero.maxMp, nextHero.mp + 4);
    logMessage = isCrit
      ? `Kritisk træffer! Du rammer ${enemy.name} for ${damageDealt} skade!`
      : `Du hugger ${enemy.name} for ${damageDealt} skade.`;
  } else if (action === 'power') {
    const mpCost = 10;
    if (nextHero.mp < mpCost) {
      return {
        hero: nextHero,
        enemy: nextEnemy,
        damageDealt: 0,
        healedAmount: 0,
        isCrit: false,
        enemyDefeated: false,
        leveledUp: false,
        levelsGained: 0,
        goldEarned: 0,
        xpEarned: 0,
        logMessage: 'Ikke nok MP til Kraftslag! Brug Angrib eller Forsvar.',
      };
    }
    nextHero.mp -= mpCost;
    isCrit = rng() * 100 < stats.critChance * 0.7;
    const raw = Math.max(6, Math.round(stats.atk * 1.85 - enemy.def * 0.2));
    damageDealt = isCrit ? Math.round(raw * 1.5) : raw;
    nextEnemy.hp = Math.max(0, enemy.hp - damageDealt);
    logMessage = `Kraftslag gennembryder forsvaret! ${damageDealt} skade på ${enemy.name}!`;
  } else if (action === 'defend') {
    nextHero.defending = true;
    nextHero.mp = Math.min(nextHero.maxMp, nextHero.mp + 10);
    logMessage = 'Du hæver skjoldet (-55% skade) og genvinder +10 MP.';
  } else if (action === 'potion') {
    if (nextHero.potions <= 0) {
      return {
        hero: nextHero,
        enemy: nextEnemy,
        damageDealt: 0,
        healedAmount: 0,
        isCrit: false,
        enemyDefeated: false,
        leveledUp: false,
        levelsGained: 0,
        goldEarned: 0,
        xpEarned: 0,
        logMessage: 'Du har ingen eliksirer tilbage! Køb flere i Butikken.',
      };
    }
    nextHero.potions -= 1;
    healedAmount = Math.round(stats.maxHp * 0.48);
    nextHero.hp = Math.min(stats.maxHp, nextHero.hp + healedAmount);
    logMessage = `Du drikker en eliksir og gendanner +${healedAmount} HP!`;
  }

  let enemyDefeated = false;
  let leveledUp = false;
  let levelsGained = 0;
  let goldEarned = 0;
  let xpEarned = 0;

  if (nextEnemy.hp <= 0) {
    enemyDefeated = true;
    nextHero.battlesWon += 1;
    nextHero.fightsOnCurrentLevel += 1;
    nextHero.streak += 1;
    nextHero.bestStreak = Math.max(nextHero.bestStreak, nextHero.streak);
    if (enemy.isBoss) {
      nextHero.bossesDefeated += 1;
    }

    goldEarned = Math.round(enemy.goldReward * stats.goldMultiplier);
    xpEarned = enemy.xpReward;
    nextHero.gold += goldEarned;
    nextHero.xp += xpEarned;

    // Check exponential level-up loop
    while (nextHero.xp >= nextHero.xpToNext) {
      nextHero.xp -= nextHero.xpToNext;
      nextHero.level += 1;
      levelsGained += 1;
      leveledUp = true;
      nextHero.xpToNext = xpForNextLevel(nextHero.level);
      nextHero.fightsOnCurrentLevel = 0;
      const newStats = getHeroStats(nextHero);
      nextHero.maxHp = newStats.maxHp;
      nextHero.hp = newStats.maxHp;
      nextHero.mp = nextHero.maxMp;
    }

    logMessage = `${enemy.name} besejret! +${xpEarned} XP og +${goldEarned} Guld.${
      leveledUp ? ` LEVEL OP -> Level ${nextHero.level}!` : ''
    }`;
  }

  return {
    hero: nextHero,
    enemy: nextEnemy,
    damageDealt,
    healedAmount,
    isCrit,
    enemyDefeated,
    leveledUp,
    levelsGained,
    goldEarned,
    xpEarned,
    logMessage,
  };
}

export interface EnemyTurnResult {
  hero: HeroState;
  enemy: ActiveEnemy;
  damageTaken: number;
  goldStolen: number;
  heroDefeated: boolean;
  parried: boolean;
  logMessage: string;
}

export function resolveEnemyTurn(
  hero: HeroState,
  enemy: ActiveEnemy
): EnemyTurnResult {
  const stats = getHeroStats(hero);
  const nextHero: HeroState = { ...hero };
  const nextEnemy: ActiveEnemy = { ...enemy, turnCount: enemy.turnCount + 1 };

  let damageTaken = 0;
  let goldStolen = 0;
  let parried = false;
  let logMessage = '';

  if (enemy.intent.type === 'charging') {
    logMessage = `${enemy.name} samler kraft til ${enemy.specialName}! Forsvar i næste tur!`;
  } else {
    const incoming = enemy.intent.damage;
    const afterDef = Math.max(2, Math.round(incoming - stats.def * 0.55));
    if (hero.defending) {
      parried = true;
      damageTaken = Math.max(1, Math.round(afterDef * 0.45));
      logMessage =
        enemy.intent.type === 'heavy'
          ? `Perfekt blokering! Du parerede ${enemy.specialName} og tog kun ${damageTaken} skade!`
          : `Skjoldet tog slaget! Du tog kun ${damageTaken} skade.`;
    } else {
      damageTaken = afterDef;
      logMessage =
        enemy.intent.type === 'heavy'
          ? `${enemy.name} ramte med ${enemy.specialName} for ${damageTaken} skade!`
          : `${enemy.name} angriber dig for ${damageTaken} skade.`;

      if (enemy.behavior === 'thief' && nextHero.gold >= 6) {
        goldStolen = Math.min(8, Math.floor(nextHero.gold * 0.08));
        if (goldStolen > 0) {
          nextHero.gold -= goldStolen;
          logMessage += ` (${goldStolen} guld stjålet!)`;
        }
      }
    }
    nextHero.hp = Math.max(0, nextHero.hp - damageTaken);
  }

  nextHero.defending = false;
  nextEnemy.intent = computeNextEnemyIntent(nextEnemy);

  const heroDefeated = nextHero.hp <= 0;
  if (heroDefeated) {
    nextHero.battlesLost += 1;
    logMessage = `Du faldt i kamp mod ${enemy.name}!`;
  }

  return {
    hero: nextHero,
    enemy: nextEnemy,
    damageTaken,
    goldStolen,
    heroDefeated,
    parried,
    logMessage,
  };
}

export function getUpgradeCurrentCost(hero: HeroState, upgradeId: keyof UpgradeRanks): number {
  const def = ABILITY_UPGRADES.find((u) => u.id === upgradeId)!;
  return upgradeCost(def.baseCostGold, hero.upgrades[upgradeId], def.growthFactor);
}
