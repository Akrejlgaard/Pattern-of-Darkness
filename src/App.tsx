import { useCallback, useEffect, useRef, useState } from 'react';
import BattleCanvas, { type CombatVisualEvent } from './components/BattleCanvas';
import DarkPatternModal, { type ActiveDarkPatternPrompt } from './components/DarkPatternModal';
import GameHud from './components/GameHud';
import ShopModal from './components/ShopModal';
import StatusModal from './components/StatusModal';
import TeacherDashboard from './components/TeacherDashboard';
import TitleScreen from './components/TitleScreen';
import {
  createInitialHero,
  ENERGY_MAX,
  ENERGY_REFILL_CRYSTALS,
  ENERGY_REGEN_SECONDS,
  getHeroStats,
  getUpgradeCurrentCost,
  POTION_COST_GOLD,
  resolveEnemyTurn,
  resolvePlayerAction,
  spawnEnemy,
  STREAK_SAVE_CRYSTALS,
  type ActiveEnemy,
  type CombatActionType,
  type HeroState,
  type UpgradeRanks,
} from './game/combatEngine';
import {
  ARMORS,
  LOOTBOX_COST_CRYSTALS,
  LOOTBOX_COST_GOLD,
  LOOTBOX_ENTRIES,
  WEAPONS,
  type CrystalPack,
  type DarkPatternKind,
  type StudentSessionRecord,
} from './game/gameData';
import { drawLootboxItem, type LootboxEntry } from './game/mathModel';
import { soundEngine } from './game/sound';
import {
  appendDecisionEvent,
  createNewSession,
  loadActiveSession,
  loadImportedSessions,
  saveActiveSession,
  saveImportedSessions,
} from './game/telemetry';

type GamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'defeat';

export default function App() {
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [phase, setPhase] = useState<GamePhase>(autostart ? 'playing' : 'title');
  const [showDashboard, setShowDashboard] = useState(false);
  const [showShop, setShowShop] = useState(false);
  const [muted, setMuted] = useState(false);

  // Student session & imported class data
  const [session, setSession] = useState<StudentSessionRecord>(() => {
    const existing = loadActiveSession();
    return existing ?? createNewSession('Elev 1');
  });
  const [studentName, setStudentName] = useState<string>(session.studentName);
  const [importedSessions, setImportedSessions] = useState<StudentSessionRecord[]>(() =>
    loadImportedSessions()
  );

  // Core RPG state
  const [hero, setHero] = useState<HeroState>(() => createInitialHero());
  const [enemy, setEnemy] = useState<ActiveEnemy>(() => spawnEnemy(1, 0));
  const [turnLocked, setTurnLocked] = useState(false);
  const [battleLog, setBattleLog] = useState<string[]>([
    'En Slime-Klat spærrer vejen i krypten! Vælg din kamphandling.',
  ]);
  const [visualEvent, setVisualEvent] = useState<CombatVisualEvent | null>(null);
  const [defeatedBossName, setDefeatedBossName] = useState<string>('');

  // Dark Pattern states
  const [activePrompt, setActivePrompt] = useState<ActiveDarkPatternPrompt | null>(null);
  const [fomoOfferAvailable, setFomoOfferAvailable] = useState(false);
  const [fomoSecondsLeft, setFomoSecondsLeft] = useState(0);

  // Track exact level-start timestamp for exponential time curve measurement
  const levelStartPlaySecRef = useRef<number>(session.totalPlaySeconds);
  const eventSeqRef = useRef<number>(1);
  const pendingEnemyTimerRef = useRef<number | null>(null);

  const emitVisual = useCallback(
    (payload: Omit<CombatVisualEvent, 'seq'>) => {
      eventSeqRef.current += 1;
      setVisualEvent({ seq: eventSeqRef.current, ...payload });
    },
    []
  );

  // Mirror state machine to document.body.dataset.state
  useEffect(() => {
    const bodyState =
      phase === 'victory' || phase === 'defeat' ? 'gameover' : phase;
    document.body.dataset.state = bodyState;
  }, [phase]);

  // Persist active student session whenever it updates
  useEffect(() => {
    saveActiveSession(session);
  }, [session]);

  const recordPatternEvent = useCallback(
    (
      pattern: DarkPatternKind,
      action: 'shown' | 'accepted' | 'resisted',
      detail: string,
      costs?: { costGold?: number; costCrystals?: number }
    ) => {
      setSession((prev) =>
        appendDecisionEvent(prev, {
          timestampSec: Math.round(prev.totalPlaySeconds),
          level: hero.level,
          pattern,
          action,
          detail,
          costGold: costs?.costGold,
          costCrystals: costs?.costCrystals,
        })
      );
    },
    [hero.level]
  );

  // 1-second active play clock + energy regen + FOMO countdown timer
  useEffect(() => {
    if (phase !== 'playing' || showDashboard) return;

    const id = window.setInterval(() => {
      setSession((prev) => ({
        ...prev,
        totalPlaySeconds: prev.totalPlaySeconds + 1,
      }));

      setHero((prev) => {
        if (prev.energy >= prev.maxEnergy) return prev;
        const nextTimer = prev.energyRegenTimerSec - 1;
        if (nextTimer <= 0) {
          return {
            ...prev,
            energy: Math.min(prev.maxEnergy, prev.energy + 1),
            energyRegenTimerSec: ENERGY_REGEN_SECONDS,
          };
        }
        return { ...prev, energyRegenTimerSec: nextTimer };
      });

      setFomoSecondsLeft((prev) => {
        if (prev <= 1) {
          setFomoOfferAvailable(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [phase, showDashboard]);

  // Update active prompt timers live when energy wall or FOMO modal is open
  useEffect(() => {
    if (!activePrompt) return;
    if (activePrompt.kind === 'energy_wall') {
      if (hero.energy > 0) {
        setActivePrompt(null);
      } else {
        setActivePrompt({ kind: 'energy_wall', regenSecondsLeft: hero.energyRegenTimerSec });
      }
    } else if (activePrompt.kind === 'fomo_offer') {
      if (fomoSecondsLeft <= 0) {
        setActivePrompt(null);
      } else {
        setActivePrompt({ kind: 'fomo_offer', secondsLeft: fomoSecondsLeft });
      }
    }
  }, [hero.energy, hero.energyRegenTimerSec, fomoSecondsLeft]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleStartGame = useCallback(() => {
    soundEngine.playUiClick();
    setSession((prev) => ({
      ...prev,
      studentName: studentName.trim() || prev.studentName || 'Elev 1',
    }));
    if (enemy.hp <= 0) {
      const stats = getHeroStats(hero);
      const healedHero: HeroState = {
        ...hero,
        hp: stats.maxHp,
        mp: hero.maxMp,
        defending: false,
      };
      setHero(healedHero);
      setEnemy(spawnEnemy(healedHero.level, healedHero.battlesWon));
      setTurnLocked(false);
    }
    setPhase('playing');
    setShowDashboard(false);
  }, [studentName, enemy.hp, hero]);

  const spawnNextBattle = useCallback(
    (nextHero: HeroState, triggerHooks: boolean = true) => {
      const spawned = spawnEnemy(nextHero.level, nextHero.battlesWon);
      setEnemy(spawned);
      setTurnLocked(false);
      setBattleLog((prev) => [
        ...prev.slice(-4),
        spawned.isBoss
          ? `ADVARSEL! ${spawned.name} (${spawned.title}) træder frem!`
          : `En ${spawned.name} (Lvl ${spawned.level}) angriber!`,
      ]);

      if (triggerHooks && nextHero.battlesWon > 0 && nextHero.battlesWon % 3 === 2 && !fomoOfferAvailable) {
        setFomoOfferAvailable(true);
        setFomoSecondsLeft(45);
        setActivePrompt({ kind: 'fomo_offer', secondsLeft: 45 });
        recordPatternEvent('fomo_offer', 'shown', 'Tidsbegrænset Lyntilbud (-60%) vist');
      }
    },
    [fomoOfferAvailable, recordPatternEvent]
  );

  // Core turn-based combat handler
  const handleCombatAction = useCallback(
    (action: CombatActionType) => {
      if (
        phase !== 'playing' ||
        turnLocked ||
        showShop ||
        activePrompt ||
        showDashboard ||
        enemy.hp <= 0
      ) {
        return;
      }

      // Check energy before first strike of a new fight? Spend 1 energy when enemy is at full HP and player attacks
      if (enemy.hp === enemy.maxHp && hero.energy <= 0) {
        setActivePrompt({
          kind: 'energy_wall',
          regenSecondsLeft: hero.energyRegenTimerSec,
        });
        recordPatternEvent('energy_wall', 'shown', 'Energi nåede 0/6 ved kampstart');
        return;
      }

      const isFirstActionOfFight = enemy.hp === enemy.maxHp;
      const heroForAction: HeroState = isFirstActionOfFight
        ? { ...hero, energy: Math.max(0, hero.energy - 1) }
        : hero;

      const result = resolvePlayerAction(heroForAction, enemy, action);
      setHero(result.hero);
      setEnemy(result.enemy);
      setBattleLog((prev) => [...prev.slice(-4), result.logMessage]);

      if (action === 'attack') {
        soundEngine.playSwordSlash(result.isCrit);
        emitVisual({
          kind: 'hero_attack',
          value: result.damageDealt,
          isCrit: result.isCrit,
        });
      } else if (action === 'power') {
        if (result.damageDealt > 0) {
          soundEngine.playPowerStrike();
          emitVisual({
            kind: 'hero_power',
            value: result.damageDealt,
            isCrit: result.isCrit,
          });
        } else {
          return; // Not enough MP, don't spend enemy turn
        }
      } else if (action === 'defend') {
        soundEngine.playShieldBlock();
        emitVisual({ kind: 'hero_defend' });
      } else if (action === 'potion') {
        if (result.healedAmount > 0) {
          soundEngine.playHeal();
          emitVisual({ kind: 'hero_heal', value: result.healedAmount });
        } else {
          return;
        }
      }

      // Handle enemy defeated
      if (result.enemyDefeated) {
        setTurnLocked(true);
        soundEngine.playCoin();
        emitVisual({
          kind: 'enemy_defeat',
          label: `+${result.xpEarned} XP · +${result.goldEarned} G`,
        });

        // Update student session metrics + record exact level-up duration!
        setSession((prev) => {
          const nextTimings = [...prev.levelTimings];
          if (result.leveledUp) {
            const elapsed = Math.max(
              4,
              Math.round(prev.totalPlaySeconds - levelStartPlaySecRef.current)
            );
            for (let g = 0; g < result.levelsGained; g++) {
              const fromLvl = hero.level + g;
              nextTimings.push({
                fromLevel: fromLvl,
                toLevel: fromLvl + 1,
                durationSeconds: elapsed,
                fightsTaken: Math.max(1, hero.fightsOnCurrentLevel + 1),
                cumulativeSeconds: Math.round(prev.totalPlaySeconds),
              });
            }
            levelStartPlaySecRef.current = prev.totalPlaySeconds;
          }

          return {
            ...prev,
            currentLevel: result.hero.level,
            battlesWon: result.hero.battlesWon,
            bossesDefeated: result.hero.bossesDefeated,
            goldEarned: prev.goldEarned + result.goldEarned,
            levelTimings: nextTimings,
          };
        });

        if (result.leveledUp) {
          window.setTimeout(() => {
            soundEngine.playLevelUp();
            emitVisual({
              kind: 'level_up',
              label: `LEVEL ${result.hero.level}!`,
            });
          }, 260);
        }

        pendingEnemyTimerRef.current = window.setTimeout(() => {
          if (enemy.isBoss) {
            setDefeatedBossName(enemy.name);
            setShowShop(false);
            setPhase('victory');
            setTurnLocked(false);
          } else {
            // Check "One More!" hook when player crosses 60% XP on Level 3+
            const xpPct = Math.round((result.hero.xp / result.hero.xpToNext) * 100);
            if (!result.leveledUp && result.hero.level >= 3 && xpPct >= 55 && result.hero.battlesWon % 4 === 1) {
              setActivePrompt({
                kind: 'one_more_nudge',
                level: result.hero.level,
                xpPercent: xpPct,
              });
              recordPatternEvent(
                'one_more_nudge',
                'shown',
                `"Næsten der!"-krog vist ved ${xpPct}% XP på Level ${result.hero.level}`
              );
            }
            spawnNextBattle(result.hero);
          }
        }, 720);
        return;
      }

      // Enemy takes its turn after a crisp 420ms beat
      setTurnLocked(true);
      pendingEnemyTimerRef.current = window.setTimeout(() => {
        const enemyTurn = resolveEnemyTurn(result.hero, result.enemy);
        setHero(enemyTurn.hero);
        setEnemy(enemyTurn.enemy);
        setBattleLog((prev) => [...prev.slice(-4), enemyTurn.logMessage]);

        if (enemyTurn.damageTaken > 0) {
          soundEngine.playEnemyHit();
          emitVisual({
            kind: 'enemy_attack',
            value: enemyTurn.damageTaken,
          });
        } else {
          soundEngine.playEnemyCharge();
          emitVisual({ kind: 'enemy_charge' });
        }

        if (enemyTurn.heroDefeated) {
          soundEngine.playDefeat();
          setSession((prev) => ({
            ...prev,
            battlesLost: enemyTurn.hero.battlesLost,
          }));
          // Dark Pattern #5: Streak Loss Aversion prompt if streak >= 2
          if (enemyTurn.hero.streak >= 2) {
            setActivePrompt({
              kind: 'streak_save',
              lostStreak: enemyTurn.hero.streak,
            });
            recordPatternEvent(
              'streak_save',
              'shown',
              `Tilbudt at redde ${enemyTurn.hero.streak}x Sejrs-Streak ved nederlag`
            );
            setTurnLocked(false);
          } else {
            setHero((h) => ({ ...h, streak: 0 }));
            setPhase('defeat');
            setTurnLocked(false);
          }
        } else {
          setTurnLocked(false);
        }
      }, 420);
    },
    [
      phase,
      turnLocked,
      showShop,
      activePrompt,
      showDashboard,
      enemy,
      hero,
      emitVisual,
      spawnNextBattle,
      recordPatternEvent,
    ]
  );

  useEffect(() => {
    return () => {
      if (pendingEnemyTimerRef.current) {
        window.clearTimeout(pendingEnemyTimerRef.current);
      }
    };
  }, []);

  // Global keyboard shortcuts (Title Enter/Space, Battle 1-4, Shop B, Mute M, Pause P/Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');

      if (phase === 'title' && !showDashboard) {
        if ((e.key === 'Enter' || (e.key === ' ' && !isInput)) && !e.repeat) {
          e.preventDefault();
          handleStartGame();
        }
        return;
      }

      if (isInput || showDashboard) return;

      if (e.key === 'm' || e.key === 'M') {
        handleToggleMute();
        return;
      }

      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (showShop) {
          setShowShop(false);
        } else if (phase === 'playing' && !activePrompt) {
          setPhase('paused');
        } else if (phase === 'paused') {
          setPhase('playing');
        }
        return;
      }

      if (phase !== 'playing' || activePrompt) return;

      if (e.key === 'b' || e.key === 'B') {
        setShowShop((s) => !s);
        return;
      }

      if (showShop) return;

      if (e.key === '1') handleCombatAction('attack');
      else if (e.key === '2') handleCombatAction('power');
      else if (e.key === '3') handleCombatAction('defend');
      else if (e.key === '4') handleCombatAction('potion');
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, showDashboard, showShop, activePrompt, handleStartGame, handleToggleMute, handleCombatAction]);

  // Shop Handlers
  const handleBuyWeapon = (weaponId: string) => {
    const weapon = WEAPONS.find((w) => w.id === weaponId);
    if (!weapon || hero.gold < weapon.costGold || hero.ownedWeapons.includes(weaponId)) return;
    soundEngine.playShopBuy();
    setHero((prev) => ({
      ...prev,
      gold: prev.gold - weapon.costGold,
      ownedWeapons: [...prev.ownedWeapons, weaponId],
      weaponId,
    }));
    setSession((prev) => ({ ...prev, goldSpent: prev.goldSpent + weapon.costGold }));
  };

  const handleEquipWeapon = (weaponId: string) => {
    soundEngine.playUiClick();
    setHero((prev) => ({ ...prev, weaponId }));
  };

  const handleBuyArmor = (armorId: string) => {
    const armor = ARMORS.find((a) => a.id === armorId);
    if (!armor || hero.gold < armor.costGold || hero.ownedArmors.includes(armorId)) return;
    soundEngine.playShopBuy();
    setHero((prev) => {
      const next: HeroState = {
        ...prev,
        gold: prev.gold - armor.costGold,
        ownedArmors: [...prev.ownedArmors, armorId],
        armorId,
      };
      const newStats = getHeroStats(next);
      return {
        ...next,
        maxHp: newStats.maxHp,
        hp: Math.min(newStats.maxHp, next.hp + armor.hpBonus),
      };
    });
    setSession((prev) => ({ ...prev, goldSpent: prev.goldSpent + armor.costGold }));
  };

  const handleEquipArmor = (armorId: string) => {
    soundEngine.playUiClick();
    setHero((prev) => {
      const next = { ...prev, armorId };
      const newStats = getHeroStats(next);
      return { ...next, maxHp: newStats.maxHp, hp: Math.min(next.hp, newStats.maxHp) };
    });
  };

  const handleBuyUpgrade = (upgradeId: keyof UpgradeRanks) => {
    const cost = getUpgradeCurrentCost(hero, upgradeId);
    if (hero.gold < cost) return;
    soundEngine.playShopBuy();
    setHero((prev) => {
      const next: HeroState = {
        ...prev,
        gold: prev.gold - cost,
        upgrades: { ...prev.upgrades, [upgradeId]: prev.upgrades[upgradeId] + 1 },
      };
      const stats = getHeroStats(next);
      return {
        ...next,
        maxHp: stats.maxHp,
        hp: upgradeId === 'vitality' ? Math.min(stats.maxHp, next.hp + 18) : next.hp,
      };
    });
    setSession((prev) => ({ ...prev, goldSpent: prev.goldSpent + cost }));
  };

  const handleBuyPotion = () => {
    if (hero.gold < POTION_COST_GOLD) return;
    soundEngine.playShopBuy();
    setHero((prev) => ({
      ...prev,
      gold: prev.gold - POTION_COST_GOLD,
      potions: prev.potions + 1,
    }));
    setSession((prev) => ({ ...prev, goldSpent: prev.goldSpent + POTION_COST_GOLD }));
  };

  const handleOpenLootbox = (currency: 'gold' | 'crystals'): LootboxEntry | null => {
    if (currency === 'gold' && hero.gold < LOOTBOX_COST_GOLD) return null;
    if (currency === 'crystals' && hero.crystals < LOOTBOX_COST_CRYSTALS) return null;

    const item = drawLootboxItem(LOOTBOX_ENTRIES);
    if (item.rarity === 'Legendarisk' || item.rarity === 'Episk') {
      soundEngine.playLootJackpot();
    } else {
      soundEngine.playLootTick(3);
    }

    setHero((prev) => {
      const next = {
        ...prev,
        gold: currency === 'gold' ? prev.gold - LOOTBOX_COST_GOLD : prev.gold,
        crystals:
          currency === 'crystals' ? prev.crystals - LOOTBOX_COST_CRYSTALS : prev.crystals,
      };

      if (item.rewardType === 'gold' || item.rewardType === 'legendary_blade') {
        next.gold += item.rewardAmount;
      } else if (item.rewardType === 'potion') {
        next.potions += item.rewardAmount;
        next.gold += 35;
      } else if (item.rewardType === 'atk_boost') {
        next.bonusAtkFromLoot += item.rewardAmount;
      }
      return next;
    });

    setSession((prev) => {
      const updated: StudentSessionRecord = {
        ...prev,
        goldSpent: prev.goldSpent + (currency === 'gold' ? LOOTBOX_COST_GOLD : 0),
        crystalsSpent: prev.crystalsSpent + (currency === 'crystals' ? LOOTBOX_COST_CRYSTALS : 0),
        lootboxesOpened: prev.lootboxesOpened + 1,
        lootboxGoldSpent: prev.lootboxGoldSpent + LOOTBOX_COST_GOLD,
        lootboxValueWon: prev.lootboxValueWon + item.goldValue,
      };
      return appendDecisionEvent(updated, {
        timestampSec: Math.round(prev.totalPlaySeconds),
        level: hero.level,
        pattern: 'lootbox',
        action: 'accepted',
        detail: `Åbnede Mystisk Skattekiste (${item.rarity}: ${item.name})`,
        costGold: currency === 'gold' ? LOOTBOX_COST_GOLD : undefined,
        costCrystals: currency === 'crystals' ? LOOTBOX_COST_CRYSTALS : undefined,
      });
    });

    return item;
  };

  const handleBuyCrystalPack = (pack: CrystalPack) => {
    if (hero.gold < pack.goldCost) return;
    soundEngine.playShopBuy();
    setHero((prev) => ({
      ...prev,
      gold: prev.gold - pack.goldCost,
      crystals: prev.crystals + pack.crystals,
    }));
    setSession((prev) => {
      const updated = { ...prev, goldSpent: prev.goldSpent + pack.goldCost };
      return appendDecisionEvent(updated, {
        timestampSec: Math.round(prev.totalPlaySeconds),
        level: hero.level,
        pattern: 'currency_pack',
        action: 'accepted',
        detail: `Købte ${pack.label} (${pack.crystals} Krystaller)`,
        costGold: pack.goldCost,
      });
    });
  };

  // Dark Pattern Modal Accept / Resist Handlers
  const handlePromptAccept = () => {
    if (!activePrompt) return;

    if (activePrompt.kind === 'energy_wall') {
      if (hero.crystals < ENERGY_REFILL_CRYSTALS) return;
      soundEngine.playShopBuy();
      setHero((prev) => ({
        ...prev,
        crystals: prev.crystals - ENERGY_REFILL_CRYSTALS,
        energy: ENERGY_MAX,
        energyRegenTimerSec: ENERGY_REGEN_SECONDS,
      }));
      setSession((prev) => {
        const updated = { ...prev, crystalsSpent: prev.crystalsSpent + ENERGY_REFILL_CRYSTALS };
        return appendDecisionEvent(updated, {
          timestampSec: Math.round(prev.totalPlaySeconds),
          level: hero.level,
          pattern: 'energy_wall',
          action: 'accepted',
          detail: 'Betalte krystaller for Fuld Energi uden ventetid',
          costCrystals: ENERGY_REFILL_CRYSTALS,
        });
      });
      setActivePrompt(null);
    } else if (activePrompt.kind === 'fomo_offer') {
      const cost = 75;
      if (hero.gold < cost) return;
      soundEngine.playLootJackpot();
      setHero((prev) => ({
        ...prev,
        gold: prev.gold - cost,
        potions: prev.potions + 2,
        crystals: prev.crystals + 10,
        bonusAtkFromLoot: prev.bonusAtkFromLoot + 2,
      }));
      setSession((prev) => {
        const updated = { ...prev, goldSpent: prev.goldSpent + cost };
        return appendDecisionEvent(updated, {
          timestampSec: Math.round(prev.totalPlaySeconds),
          level: hero.level,
          pattern: 'fomo_offer',
          action: 'accepted',
          detail: 'Købte Lyntilbud (-60% Kraftpakke) under nedtælling',
          costGold: cost,
        });
      });
      setFomoOfferAvailable(false);
      setFomoSecondsLeft(0);
      setActivePrompt(null);
    } else if (activePrompt.kind === 'streak_save') {
      if (hero.crystals < STREAK_SAVE_CRYSTALS) return;
      soundEngine.playHeal();
      setHero((prev) => {
        const stats = getHeroStats(prev);
        return {
          ...prev,
          crystals: prev.crystals - STREAK_SAVE_CRYSTALS,
          hp: stats.maxHp,
          mp: prev.maxMp,
        };
      });
      setSession((prev) => {
        const updated = { ...prev, crystalsSpent: prev.crystalsSpent + STREAK_SAVE_CRYSTALS };
        return appendDecisionEvent(updated, {
          timestampSec: Math.round(prev.totalPlaySeconds),
          level: hero.level,
          pattern: 'streak_save',
          action: 'accepted',
          detail: `Betalte ${STREAK_SAVE_CRYSTALS} krystaller for at redde ${activePrompt.lostStreak}x Streak`,
          costCrystals: STREAK_SAVE_CRYSTALS,
        });
      });
      setActivePrompt(null);
      setBattleLog((prev) => [...prev.slice(-4), 'Streak reddet! Du genopstod med fuld HP!']);
    } else if (activePrompt.kind === 'one_more_nudge') {
      soundEngine.playUiClick();
      recordPatternEvent(
        'one_more_nudge',
        'accepted',
        `Fortsatte spillet ved ${activePrompt.xpPercent}% XP på Level ${activePrompt.level}`
      );
      setActivePrompt(null);
    }
  };

  const handlePromptResist = () => {
    if (!activePrompt) return;
    soundEngine.playUiClick();

    if (activePrompt.kind === 'energy_wall') {
      recordPatternEvent('energy_wall', 'resisted', 'Valgte at vente på gratis energiregenerering');
      setActivePrompt(null);
    } else if (activePrompt.kind === 'fomo_offer') {
      recordPatternEvent('fomo_offer', 'resisted', 'Afviste Lyntilbud trods nedtælling');
      setFomoOfferAvailable(false);
      setFomoSecondsLeft(0);
      setActivePrompt(null);
    } else if (activePrompt.kind === 'streak_save') {
      recordPatternEvent(
        'streak_save',
        'resisted',
        `Valgte at lade ${activePrompt.lostStreak}x Streak nulstille frem for at betale`
      );
      setHero((prev) => ({ ...prev, streak: 0 }));
      setActivePrompt(null);
      setPhase('defeat');
    } else if (activePrompt.kind === 'one_more_nudge') {
      recordPatternEvent('one_more_nudge', 'resisted', 'Modstod "én kamp mere"-krogen og tog pause');
      setActivePrompt(null);
      setShowDashboard(true);
    }
  };

  const handleContinueAfterOutcome = () => {
    soundEngine.playUiClick();
    const stats = getHeroStats(hero);
    const healedHero: HeroState = {
      ...hero,
      hp: stats.maxHp,
      mp: hero.maxMp,
      defending: false,
    };
    setHero(healedHero);
    setShowShop(false);
    spawnNextBattle(healedHero, false);
    setPhase('playing');
  };

  const handleResetGame = () => {
    soundEngine.playUiClick();
    const freshHero = createInitialHero();
    const freshSession = createNewSession(studentName);
    setHero(freshHero);
    setEnemy(spawnEnemy(1, 0));
    setSession(freshSession);
    levelStartPlaySecRef.current = 0;
    setTurnLocked(false);
    setShowShop(false);
    setActivePrompt(null);
    setFomoOfferAvailable(false);
    setFomoSecondsLeft(0);
    setBattleLog(['Nyt eventyr begynder! En Slime-Klat spærrer vejen i krypten.']);
    setPhase('playing');
  };

  const handleImportSessions = (incoming: StudentSessionRecord[]) => {
    setImportedSessions((prev) => {
      const merged = [...prev];
      for (const item of incoming) {
        const idx = merged.findIndex((m) => m.id === item.id);
        if (idx >= 0) merged[idx] = item;
        else merged.push(item);
      }
      saveImportedSessions(merged);
      return merged;
    });
  };

  // Full-screen Teacher Analytics Dashboard
  if (showDashboard) {
    return (
      <TeacherDashboard
        activeSession={session}
        importedSessions={importedSessions}
        onImportSessions={handleImportSessions}
        onClose={() => setShowDashboard(false)}
      />
    );
  }

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#0c0a14] select-none">
      {/* Isolated Full-Viewport Pixel-Art Canvas2D Arena */}
      <BattleCanvas
        mode={phase === 'title' ? 'title' : 'battle'}
        hero={hero}
        enemy={enemy}
        visualEvent={visualEvent}
      />

      {/* Title Screen Overlay */}
      {phase === 'title' && (
        <TitleScreen
          studentName={studentName}
          onStudentNameChange={setStudentName}
          onStart={handleStartGame}
          onOpenDashboard={() => setShowDashboard(true)}
          muted={muted}
          onToggleMute={handleToggleMute}
          hasSavedProgress={hero.battlesWon > 0}
          savedLevel={hero.level}
        />
      )}

      {/* Active Gameplay HUD & Turn-Based Command Dock */}
      {phase !== 'title' && (
        <GameHud
          hero={hero}
          enemy={enemy}
          turnLocked={turnLocked || phase !== 'playing'}
          battleLog={battleLog}
          muted={muted}
          hasFomoOffer={fomoOfferAvailable}
          fomoSecondsLeft={fomoSecondsLeft}
          onAction={handleCombatAction}
          onOpenShop={() => {
            soundEngine.playUiClick();
            setShowShop(true);
          }}
          onOpenFomo={() => {
            soundEngine.playUiClick();
            setActivePrompt({ kind: 'fomo_offer', secondsLeft: fomoSecondsLeft });
          }}
          onToggleMute={handleToggleMute}
          onPause={() => setPhase('paused')}
          onOpenDashboard={() => setShowDashboard(true)}
        />
      )}

      {/* Shop & Equipment Overlay */}
      {showShop && phase === 'playing' && (
        <ShopModal
          hero={hero}
          onClose={() => setShowShop(false)}
          onBuyWeapon={handleBuyWeapon}
          onEquipWeapon={handleEquipWeapon}
          onBuyArmor={handleBuyArmor}
          onEquipArmor={handleEquipArmor}
          onBuyUpgrade={handleBuyUpgrade}
          onBuyPotion={handleBuyPotion}
          onOpenLootbox={handleOpenLootbox}
          onBuyCrystalPack={handleBuyCrystalPack}
        />
      )}

      {/* Dark Pattern Contextual Prompt Overlay */}
      {activePrompt && phase === 'playing' && (
        <DarkPatternModal
          prompt={activePrompt}
          heroGold={hero.gold}
          heroCrystals={hero.crystals}
          onAccept={handlePromptAccept}
          onResist={handlePromptResist}
        />
      )}

      {/* Pause / Boss Victory / Defeat Status Modal */}
      {(phase === 'paused' || phase === 'victory' || phase === 'defeat') && (
        <StatusModal
          kind={phase}
          level={hero.level}
          battlesWon={hero.battlesWon}
          bossesDefeated={hero.bossesDefeated}
          playSeconds={session.totalPlaySeconds}
          bossName={defeatedBossName}
          onResume={() => setPhase('playing')}
          onContinue={handleContinueAfterOutcome}
          onRestart={handleResetGame}
          onOpenShop={
            phase === 'paused' || phase === 'victory'
              ? () => {
                  if (phase === 'victory') {
                    handleContinueAfterOutcome();
                  } else {
                    setPhase('playing');
                  }
                  setShowShop(true);
                }
              : undefined
          }
          onOpenDashboard={() => setShowDashboard(true)}
          onReturnTitle={() => setPhase('title')}
        />
      )}
    </main>
  );
}
