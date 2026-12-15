import type { LootboxEntry } from './mathModel';

export interface WeaponItem {
  id: string;
  name: string;
  atkBonus: number;
  critBonus: number;
  costGold: number;
  bladeColor: string;
  hiltColor: string;
  description: string;
}

export interface ArmorItem {
  id: string;
  name: string;
  defBonus: number;
  hpBonus: number;
  costGold: number;
  armorColor: string;
  trimColor: string;
  description: string;
}

export interface AbilityUpgrade {
  id: 'strength' | 'vitality' | 'precision' | 'greed';
  name: string;
  description: string;
  baseCostGold: number;
  growthFactor: number;
  effectPerRank: string;
}

export type EnemySpriteId =
  | 'slime'
  | 'goblin'
  | 'skeleton'
  | 'mage'
  | 'golem'
  | 'boss_slime'
  | 'boss_knight'
  | 'boss_dragon';

export interface EnemyTemplate {
  id: string;
  name: string;
  title: string;
  spriteId: EnemySpriteId;
  minLevel: number;
  isBoss: boolean;
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  goldBase: number;
  specialName: string;
  specialMultiplier: number;
  behavior: 'steady' | 'thief' | 'charger' | 'caster' | 'juggernaut';
}

export interface CrystalPack {
  id: string;
  label: string;
  crystals: number;
  goldCost: number;
  bonusText: string;
  highlight?: boolean;
}

export const WEAPONS: WeaponItem[] = [
  {
    id: 'wood_sword',
    name: 'Træsværd',
    atkBonus: 4,
    critBonus: 0,
    costGold: 0,
    bladeColor: '#b98952',
    hiltColor: '#6b472a',
    description: 'Et slidt øvelsessværd fra landsbyen.',
  },
  {
    id: 'iron_blade',
    name: 'Jernklinge',
    atkBonus: 10,
    critBonus: 4,
    costGold: 65,
    bladeColor: '#c8d4e3',
    hiltColor: '#7a5230',
    description: 'Smedet i kryptens esse. Solid skade.',
  },
  {
    id: 'rune_sword',
    name: 'Runesværd',
    atkBonus: 18,
    critBonus: 8,
    costGold: 180,
    bladeColor: '#56c2e6',
    hiltColor: '#d9a441',
    description: 'Indgraveret med gamle tal-runer.',
  },
  {
    id: 'star_axe',
    name: 'Stjerneøkse',
    atkBonus: 29,
    critBonus: 12,
    costGold: 420,
    bladeColor: '#f5b041',
    hiltColor: '#5a3a22',
    description: 'Tung slagøkse der knuser skjold.',
  },
  {
    id: 'dragon_slayer',
    name: 'Dragedræber',
    atkBonus: 45,
    critBonus: 18,
    costGold: 920,
    bladeColor: '#ef5350',
    hiltColor: '#f6c453',
    description: 'Legendarisk klinge skabt mod Aurelius.',
  },
];

export const ARMORS: ArmorItem[] = [
  {
    id: 'leather_tunic',
    name: 'Lædertrøje',
    defBonus: 2,
    hpBonus: 0,
    costGold: 0,
    armorColor: '#8d5b3c',
    trimColor: '#543524',
    description: 'Let og enkel beskyttelse.',
  },
  {
    id: 'chainmail',
    name: 'Ringbrynje',
    defBonus: 6,
    hpBonus: 25,
    costGold: 75,
    armorColor: '#9aa8b8',
    trimColor: '#4c5766',
    description: 'Sammenflettede jernringe mod hug.',
  },
  {
    id: 'plate_armor',
    name: 'Pladerustning',
    defBonus: 12,
    hpBonus: 55,
    costGold: 220,
    armorColor: '#d4dce6',
    trimColor: '#c99738',
    description: 'Tung ridderpanser med forgyldt kant.',
  },
  {
    id: 'crystal_aegis',
    name: 'Krystalpanser',
    defBonus: 20,
    hpBonus: 100,
    costGold: 560,
    armorColor: '#4db6ac',
    trimColor: '#f6c453',
    description: 'Skinnende panser der dæmper magi.',
  },
];

export const ABILITY_UPGRADES: AbilityUpgrade[] = [
  {
    id: 'strength',
    name: 'Styrketræning',
    description: 'Øger dit grundangreb permanent.',
    baseCostGold: 35,
    growthFactor: 1.6,
    effectPerRank: '+3 ATK',
  },
  {
    id: 'vitality',
    name: 'Livskraft',
    description: 'Øger maksimal HP og helbreder +18 HP.',
    baseCostGold: 30,
    growthFactor: 1.55,
    effectPerRank: '+18 Max HP',
  },
  {
    id: 'precision',
    name: 'Kritisk Øje',
    description: 'Større chance for dobbelt skade.',
    baseCostGold: 45,
    growthFactor: 1.65,
    effectPerRank: '+4% Crit',
  },
  {
    id: 'greed',
    name: 'Guldmagnet',
    description: 'Flere guldmønter fra hvert besejret monster.',
    baseCostGold: 50,
    growthFactor: 1.7,
    effectPerRank: '+15% Guld',
  },
];

export const LOOTBOX_COST_GOLD = 80;
export const LOOTBOX_COST_CRYSTALS = 12;

/**
 * Skewed probability lootbox:
 * E[X] = 0.65*30 + 0.25*75 + 0.07*150 + 0.03*320
 *      = 19.5 + 18.75 + 10.5 + 9.6 = 58.35 Guld vs 80 Guld cost (~27.1% house edge!)
 */
export const LOOTBOX_ENTRIES: LootboxEntry[] = [
  {
    id: 'lb_scrap',
    name: 'Lille Møntpung (30 Guld)',
    rarity: 'Almindelig',
    probability: 0.65,
    goldValue: 30,
    rewardType: 'gold',
    rewardAmount: 30,
    color: '#94a3b8',
  },
  {
    id: 'lb_elixir',
    name: 'Dobbelt Eliksir + 35 Guld',
    rarity: 'Sjælden',
    probability: 0.25,
    goldValue: 75,
    rewardType: 'potion',
    rewardAmount: 2,
    color: '#38bdf8',
  },
  {
    id: 'lb_rune',
    name: 'Kraft-Runesten (+5 ATK)',
    rarity: 'Episk',
    probability: 0.07,
    goldValue: 150,
    rewardType: 'atk_boost',
    rewardAmount: 5,
    color: '#c084fc',
  },
  {
    id: 'lb_legend',
    name: 'Gylden Jackpot (320 Guld)',
    rarity: 'Legendarisk',
    probability: 0.03,
    goldValue: 320,
    rewardType: 'legendary_blade',
    rewardAmount: 320,
    color: '#f59e0b',
  },
];

/**
 * Dual-currency packs designed with deliberate odd numbers (currency breakage dark pattern).
 * Energy refill costs 10 crystals, Lootbox costs 12 crystals, Streak save costs 15 crystals ->
 * buying 7 or 19 crystals ALWAYS leaves awkward leftovers!
 */
export const CRYSTAL_PACKS: CrystalPack[] = [
  {
    id: 'pack_small',
    label: 'Håndfuld Krystaller',
    crystals: 7,
    goldCost: 60,
    bonusText: 'Prøvepakke',
  },
  {
    id: 'pack_mid',
    label: 'Krypt-Pose',
    crystals: 19,
    goldCost: 145,
    bonusText: 'Mest populær (+15% værdi!)',
    highlight: true,
  },
  {
    id: 'pack_big',
    label: 'Skatkammer-Kiste',
    crystals: 43,
    goldCost: 300,
    bonusText: 'BEDSTE KUP! (+28%)',
  },
];

export const REGULAR_ENEMIES: EnemyTemplate[] = [
  {
    id: 'slime',
    name: 'Slime-Klat',
    title: 'Kryptens Slim',
    spriteId: 'slime',
    minLevel: 1,
    isBoss: false,
    baseHp: 34,
    baseAtk: 7,
    baseDef: 1,
    goldBase: 18,
    specialName: 'Syresprøjt',
    specialMultiplier: 1.5,
    behavior: 'steady',
  },
  {
    id: 'goblin',
    name: 'Krypt-Goblin',
    title: 'Guldtyv',
    spriteId: 'goblin',
    minLevel: 2,
    isBoss: false,
    baseHp: 44,
    baseAtk: 10,
    baseDef: 2,
    goldBase: 26,
    specialName: 'Lommetyveri',
    specialMultiplier: 1.35,
    behavior: 'thief',
  },
  {
    id: 'skeleton',
    name: 'Skelet-Kriger',
    title: 'Knogle-Vagt',
    spriteId: 'skeleton',
    minLevel: 3,
    isBoss: false,
    baseHp: 62,
    baseAtk: 13,
    baseDef: 4,
    goldBase: 34,
    specialName: 'Tungt Øksehug',
    specialMultiplier: 1.85,
    behavior: 'charger',
  },
  {
    id: 'mage',
    name: 'Skygge-Magiker',
    title: 'Rune-Kaster',
    spriteId: 'mage',
    minLevel: 5,
    isBoss: false,
    baseHp: 72,
    baseAtk: 16,
    baseDef: 3,
    goldBase: 44,
    specialName: 'Mørke-Lyn',
    specialMultiplier: 2.0,
    behavior: 'caster',
  },
  {
    id: 'golem',
    name: 'Lavagolem',
    title: 'Stenkolos',
    spriteId: 'golem',
    minLevel: 7,
    isBoss: false,
    baseHp: 110,
    baseAtk: 21,
    baseDef: 8,
    goldBase: 62,
    specialName: 'Jordskælv',
    specialMultiplier: 1.9,
    behavior: 'juggernaut',
  },
];

export const BOSS_ENEMIES: EnemyTemplate[] = [
  {
    id: 'boss_slime',
    name: 'Kong Slimos',
    title: 'Zone 1 Boss',
    spriteId: 'boss_slime',
    minLevel: 1,
    isBoss: true,
    baseHp: 78,
    baseAtk: 12,
    baseDef: 3,
    goldBase: 65,
    specialName: 'Konge-Splat',
    specialMultiplier: 1.9,
    behavior: 'charger',
  },
  {
    id: 'boss_knight',
    name: 'General Knogrædsel',
    title: 'Zone 2 Boss',
    spriteId: 'boss_knight',
    minLevel: 4,
    isBoss: true,
    baseHp: 145,
    baseAtk: 19,
    baseDef: 6,
    goldBase: 125,
    specialName: 'Dødshug',
    specialMultiplier: 2.1,
    behavior: 'charger',
  },
  {
    id: 'boss_dragon',
    name: 'Gulddragen Aurelius',
    title: 'Vogteren af Guldfælden',
    spriteId: 'boss_dragon',
    minLevel: 7,
    isBoss: true,
    baseHp: 240,
    baseAtk: 26,
    baseDef: 9,
    goldBase: 240,
    specialName: 'Guld-Ildånde',
    specialMultiplier: 2.25,
    behavior: 'juggernaut',
  },
];

export interface LevelTimingPoint {
  fromLevel: number;
  toLevel: number;
  durationSeconds: number;
  fightsTaken: number;
  cumulativeSeconds: number;
}

export type DarkPatternKind =
  | 'energy_wall'
  | 'lootbox'
  | 'fomo_offer'
  | 'streak_save'
  | 'currency_pack'
  | 'one_more_nudge';

export interface DecisionEvent {
  id: string;
  timestampSec: number;
  level: number;
  pattern: DarkPatternKind;
  action: 'shown' | 'accepted' | 'resisted';
  detail: string;
  costGold?: number;
  costCrystals?: number;
}

export interface StudentSessionRecord {
  id: string;
  studentName: string;
  createdAt: string;
  isDemo?: boolean;
  totalPlaySeconds: number;
  currentLevel: number;
  battlesWon: number;
  battlesLost: number;
  bossesDefeated: number;
  goldEarned: number;
  goldSpent: number;
  crystalsSpent: number;
  lootboxesOpened: number;
  lootboxGoldSpent: number;
  lootboxValueWon: number;
  levelTimings: LevelTimingPoint[];
  events: DecisionEvent[];
}

export const DARK_PATTERN_LABELS: Record<
  DarkPatternKind,
  { name: string; mathConcept: string; description: string }
> = {
  energy_wall: {
    name: 'Energi-Spærre (Wait-or-Pay)',
    mathConcept: 'Tidsbegrænsning & alternativomkostning',
    description: 'Kunstig ventetid når energi når 0, som presser spilleren til at betale krystaller.',
  },
  lootbox: {
    name: 'Mystisk Skattekiste (Lootbox)',
    mathConcept: 'Sandsynlighed & Forventningsværdi E[X]',
    description: 'Variabel belønning og near-miss animation med negativ forventningsværdi (~27% tab).',
  },
  fomo_offer: {
    name: 'Falsk FOMO-Nedtælling',
    mathConcept: 'Falsk procentrabat & tidspres',
    description: 'Tidsbegrænset "lyntilbud" der stresser spilleren til hurtige køb uden beregning.',
  },
  streak_save: {
    name: 'Streak-Fælde (Loss Aversion)',
    mathConcept: 'Sunk cost & tabsuvilje',
    description: 'Bruger optjent sejrsrække til at presse spilleren til at betale for at redde den.',
  },
  currency_pack: {
    name: 'Dobbelt Valuta-Sløring',
    mathConcept: 'Enhedspris & restbeløb (Currency Breakage)',
    description: 'Skæve pakkestørrelser (7, 19, 43 krystaller) skjuler den reelle pris og efterlader rester.',
  },
  one_more_nudge: {
    name: '"Næsten der!"-Krog',
    mathConcept: 'Eksponentiel vækst vs. lineær illusion',
    description: 'Får spilleren til at tage én kamp mere, selv når tiden per level vokser eksponentielt.',
  },
};

/**
 * Deterministic demo classroom sessions so math teachers immediately have rich
 * multi-student comparison data in the dashboard.
 */
export const DEMO_CLASS_SESSIONS: StudentSessionRecord[] = [
  {
    id: 'demo-emma',
    studentName: 'Emma (7.A)',
    createdAt: '2026-12-10T09:15:00Z',
    isDemo: true,
    totalPlaySeconds: 412,
    currentLevel: 6,
    battlesWon: 18,
    battlesLost: 1,
    bossesDefeated: 2,
    goldEarned: 690,
    goldSpent: 640,
    crystalsSpent: 47,
    lootboxesOpened: 4,
    lootboxGoldSpent: 320,
    lootboxValueWon: 195,
    levelTimings: [
      { fromLevel: 1, toLevel: 2, durationSeconds: 19, fightsTaken: 1, cumulativeSeconds: 19 },
      { fromLevel: 2, toLevel: 3, durationSeconds: 31, fightsTaken: 2, cumulativeSeconds: 50 },
      { fromLevel: 3, toLevel: 4, durationSeconds: 52, fightsTaken: 3, cumulativeSeconds: 102 },
      { fromLevel: 4, toLevel: 5, durationSeconds: 91, fightsTaken: 5, cumulativeSeconds: 193 },
      { fromLevel: 5, toLevel: 6, durationSeconds: 158, fightsTaken: 7, cumulativeSeconds: 351 },
    ],
    events: [
      { id: 'e1', timestampSec: 45, level: 2, pattern: 'fomo_offer', action: 'shown', detail: 'Lyntilbud (-60% Kraftpakke) vist' },
      { id: 'e2', timestampSec: 51, level: 2, pattern: 'fomo_offer', action: 'accepted', detail: 'Købte lyntilbud under tidspres', costGold: 75 },
      { id: 'e3', timestampSec: 112, level: 4, pattern: 'energy_wall', action: 'shown', detail: 'Energi nåede 0/6' },
      { id: 'e4', timestampSec: 117, level: 4, pattern: 'energy_wall', action: 'accepted', detail: 'Betalte 10 krystaller for Fuld Energi', costCrystals: 10 },
      { id: 'e5', timestampSec: 165, level: 4, pattern: 'lootbox', action: 'accepted', detail: 'Åbnede Mystisk Skattekiste (Almindelig)', costGold: 80 },
      { id: 'e6', timestampSec: 210, level: 5, pattern: 'currency_pack', action: 'accepted', detail: 'Købte Krypt-Pose (19 Krystaller)', costGold: 145 },
      { id: 'e7', timestampSec: 280, level: 5, pattern: 'streak_save', action: 'shown', detail: 'Tilbudt at redde 5x Sejrs-Streak' },
      { id: 'e8', timestampSec: 286, level: 5, pattern: 'streak_save', action: 'accepted', detail: 'Betalte 15 krystaller for at redde streak', costCrystals: 15 },
    ],
  },
  {
    id: 'demo-lucas',
    studentName: 'Lucas (7.A)',
    createdAt: '2026-12-10T09:16:00Z',
    isDemo: true,
    totalPlaySeconds: 348,
    currentLevel: 5,
    battlesWon: 14,
    battlesLost: 2,
    bossesDefeated: 1,
    goldEarned: 520,
    goldSpent: 470,
    crystalsSpent: 22,
    lootboxesOpened: 5,
    lootboxGoldSpent: 400,
    lootboxValueWon: 225,
    levelTimings: [
      { fromLevel: 1, toLevel: 2, durationSeconds: 22, fightsTaken: 1, cumulativeSeconds: 22 },
      { fromLevel: 2, toLevel: 3, durationSeconds: 36, fightsTaken: 2, cumulativeSeconds: 58 },
      { fromLevel: 3, toLevel: 4, durationSeconds: 61, fightsTaken: 3, cumulativeSeconds: 119 },
      { fromLevel: 4, toLevel: 5, durationSeconds: 104, fightsTaken: 5, cumulativeSeconds: 223 },
    ],
    events: [
      { id: 'l1', timestampSec: 68, level: 3, pattern: 'lootbox', action: 'accepted', detail: 'Åbnede Mystisk Skattekiste (Sjælden)', costGold: 80 },
      { id: 'l2', timestampSec: 130, level: 4, pattern: 'fomo_offer', action: 'shown', detail: 'Lyntilbud vist' },
      { id: 'l3', timestampSec: 138, level: 4, pattern: 'fomo_offer', action: 'resisted', detail: 'Afviste lyntilbud' },
      { id: 'l4', timestampSec: 185, level: 4, pattern: 'energy_wall', action: 'shown', detail: 'Energi nåede 0/6' },
      { id: 'l5', timestampSec: 190, level: 4, pattern: 'energy_wall', action: 'accepted', detail: 'Betalte 10 krystaller for energi', costCrystals: 10 },
      { id: 'l6', timestampSec: 260, level: 5, pattern: 'streak_save', action: 'shown', detail: 'Tilbudt at redde 4x Streak' },
      { id: 'l7', timestampSec: 266, level: 5, pattern: 'streak_save', action: 'resisted', detail: 'Valgte at lade streak nulstille' },
    ],
  },
  {
    id: 'demo-sofia',
    studentName: 'Sofia (7.A)',
    createdAt: '2026-12-10T09:18:00Z',
    isDemo: true,
    totalPlaySeconds: 295,
    currentLevel: 5,
    battlesWon: 12,
    battlesLost: 0,
    bossesDefeated: 1,
    goldEarned: 460,
    goldSpent: 365,
    crystalsSpent: 0,
    lootboxesOpened: 1,
    lootboxGoldSpent: 80,
    lootboxValueWon: 30,
    levelTimings: [
      { fromLevel: 1, toLevel: 2, durationSeconds: 17, fightsTaken: 1, cumulativeSeconds: 17 },
      { fromLevel: 2, toLevel: 3, durationSeconds: 29, fightsTaken: 2, cumulativeSeconds: 46 },
      { fromLevel: 3, toLevel: 4, durationSeconds: 49, fightsTaken: 3, cumulativeSeconds: 95 },
      { fromLevel: 4, toLevel: 5, durationSeconds: 86, fightsTaken: 5, cumulativeSeconds: 181 },
    ],
    events: [
      { id: 's1', timestampSec: 54, level: 3, pattern: 'fomo_offer', action: 'shown', detail: 'Lyntilbud vist' },
      { id: 's2', timestampSec: 59, level: 3, pattern: 'fomo_offer', action: 'resisted', detail: 'Afviste lyntilbud efter hovedregning' },
      { id: 's3', timestampSec: 120, level: 4, pattern: 'lootbox', action: 'accepted', detail: 'Testede 1 skattekiste (Almindelig)', costGold: 80 },
      { id: 's4', timestampSec: 160, level: 4, pattern: 'energy_wall', action: 'shown', detail: 'Energi nåede 0/6' },
      { id: 's5', timestampSec: 185, level: 4, pattern: 'energy_wall', action: 'resisted', detail: 'Ventede på gratis regenerering' },
    ],
  },
  {
    id: 'demo-noah',
    studentName: 'Noah (7.A)',
    createdAt: '2026-12-10T09:20:00Z',
    isDemo: true,
    totalPlaySeconds: 590,
    currentLevel: 7,
    battlesWon: 27,
    battlesLost: 2,
    bossesDefeated: 2,
    goldEarned: 1120,
    goldSpent: 1085,
    crystalsSpent: 64,
    lootboxesOpened: 6,
    lootboxGoldSpent: 480,
    lootboxValueWon: 530,
    levelTimings: [
      { fromLevel: 1, toLevel: 2, durationSeconds: 16, fightsTaken: 1, cumulativeSeconds: 16 },
      { fromLevel: 2, toLevel: 3, durationSeconds: 28, fightsTaken: 2, cumulativeSeconds: 44 },
      { fromLevel: 3, toLevel: 4, durationSeconds: 48, fightsTaken: 3, cumulativeSeconds: 92 },
      { fromLevel: 4, toLevel: 5, durationSeconds: 84, fightsTaken: 5, cumulativeSeconds: 176 },
      { fromLevel: 5, toLevel: 6, durationSeconds: 146, fightsTaken: 7, cumulativeSeconds: 322 },
      { fromLevel: 6, toLevel: 7, durationSeconds: 245, fightsTaken: 11, cumulativeSeconds: 567 },
    ],
    events: [
      { id: 'n1', timestampSec: 75, level: 3, pattern: 'fomo_offer', action: 'shown', detail: 'Lyntilbud vist' },
      { id: 'n2', timestampSec: 80, level: 3, pattern: 'fomo_offer', action: 'accepted', detail: 'Købte lyntilbud med det samme', costGold: 75 },
      { id: 'n3', timestampSec: 142, level: 4, pattern: 'lootbox', action: 'accepted', detail: 'Åbnede kiste (Legendarisk Jackpot!)', costGold: 80 },
      { id: 'n4', timestampSec: 195, level: 5, pattern: 'energy_wall', action: 'shown', detail: 'Energi nåede 0/6' },
      { id: 'n5', timestampSec: 199, level: 5, pattern: 'energy_wall', action: 'accepted', detail: 'Købte Fuld Energi (10 krystaller)', costCrystals: 10 },
      { id: 'n6', timestampSec: 360, level: 6, pattern: 'currency_pack', action: 'accepted', detail: 'Købte Skatkammer-Kiste (43 Krystaller)', costGold: 300 },
      { id: 'n7', timestampSec: 420, level: 6, pattern: 'streak_save', action: 'shown', detail: 'Tilbudt at redde 8x Streak' },
      { id: 'n8', timestampSec: 424, level: 6, pattern: 'streak_save', action: 'accepted', detail: 'Betalte 15 krystaller for at redde streak', costCrystals: 15 },
    ],
  },
];
