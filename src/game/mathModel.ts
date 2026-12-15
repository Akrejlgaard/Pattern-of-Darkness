/**
 * Pure mathematical models powering Guldfælden's exponential progression,
 * lootbox expected value, dual-currency obfuscation, and dark pattern analytics.
 */

export const DEFAULT_XP_BASE = 30;
export const DEFAULT_XP_GROWTH = 1.65;
export const DEFAULT_TIME_BASE_SEC = 18;
export const DEFAULT_TIME_GROWTH = 1.58;

export interface LootboxEntry {
  id: string;
  name: string;
  rarity: 'Almindelig' | 'Sjælden' | 'Episk' | 'Legendarisk';
  probability: number; // 0..1, sum must equal 1
  goldValue: number;
  rewardType: 'gold' | 'potion' | 'atk_boost' | 'legendary_blade';
  rewardAmount: number;
  color: string;
}

export interface LootboxEvResult {
  expectedValue: number;
  cost: number;
  expectedLoss: number;
  houseEdgePercent: number;
}

export interface MonteCarloSummary {
  draws: number;
  totalSpent: number;
  totalValueWon: number;
  netProfit: number;
  averageReturn: number;
  rarityCounts: Record<LootboxEntry['rarity'], number>;
}

/**
 * Exponential XP needed to advance from `level` to `level + 1`.
 * Formula: round(base * growth^(level - 1))
 */
export function xpForNextLevel(
  level: number,
  baseXp: number = DEFAULT_XP_BASE,
  growthFactor: number = DEFAULT_XP_GROWTH
): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return Math.round(baseXp * Math.pow(growthFactor, safeLevel - 1));
}

/**
 * Linear XP reward per defeated mob (deliberately slower than exponential XP requirement).
 * Formula: 18 + 6 * level (bosses give 2.2x).
 */
export function xpRewardForEnemy(level: number, isBoss: boolean = false): number {
  const base = 18 + 6 * Math.max(1, Math.floor(level));
  return isBoss ? Math.round(base * 2.2) : base;
}

/**
 * Estimated number of standard mob fights required to complete a given level.
 */
export function estimatedFightsForLevel(
  level: number,
  baseXp: number = DEFAULT_XP_BASE,
  growthFactor: number = DEFAULT_XP_GROWTH
): number {
  const req = xpForNextLevel(level, baseXp, growthFactor);
  const perMob = xpRewardForEnemy(level, false);
  return Math.max(1, Math.ceil(req / perMob));
}

/**
 * Theoretical exponential time (in seconds) required to complete `level`.
 * Formula: T(L) = baseSeconds * growthFactor^(L - 1)
 */
export function exponentialTimeForLevel(
  level: number,
  baseSeconds: number = DEFAULT_TIME_BASE_SEC,
  growthFactor: number = DEFAULT_TIME_GROWTH
): number {
  const safeLevel = Math.max(1, level);
  return baseSeconds * Math.pow(growthFactor, safeLevel - 1);
}

/**
 * Linear baseline time (in seconds) for teaching contrast: T_lin(L) = baseSeconds * L
 */
export function linearTimeForLevel(
  level: number,
  baseSeconds: number = DEFAULT_TIME_BASE_SEC
): number {
  return baseSeconds * Math.max(1, level);
}

/**
 * Cumulative exponential time (seconds) to reach `targetLevel` from Level 1.
 * Geometric sum: sum_{k=1}^{targetLevel-1} baseSeconds * r^(k-1)
 */
export function cumulativeExponentialTime(
  targetLevel: number,
  baseSeconds: number = DEFAULT_TIME_BASE_SEC,
  growthFactor: number = DEFAULT_TIME_GROWTH
): number {
  const n = Math.max(0, Math.floor(targetLevel) - 1);
  if (n === 0) return 0;
  if (Math.abs(growthFactor - 1) < 1e-6) {
    return baseSeconds * n;
  }
  return baseSeconds * ((Math.pow(growthFactor, n) - 1) / (growthFactor - 1));
}

/**
 * Doubling constant in levels: T_2 = ln(2) / ln(growthFactor)
 */
export function doublingTimeLevels(growthFactor: number): number {
  if (growthFactor <= 1) return Infinity;
  return Math.log(2) / Math.log(growthFactor);
}

/**
 * Exponential cost scaling for permanent ability upgrades.
 */
export function upgradeCost(
  baseCost: number,
  currentRank: number,
  growthFactor: number = 1.55
): number {
  return Math.round(baseCost * Math.pow(growthFactor, Math.max(0, currentRank)));
}

/**
 * Exact Expected Value E[X] = sum(p_i * v_i) and House Edge for a lootbox.
 */
export function calculateLootboxExpectedValue(
  entries: LootboxEntry[],
  costGold: number
): LootboxEvResult {
  const expectedValue = entries.reduce(
    (sum, item) => sum + item.probability * item.goldValue,
    0
  );
  const expectedLoss = costGold - expectedValue;
  const houseEdgePercent = costGold > 0 ? (expectedLoss / costGold) * 100 : 0;
  return {
    expectedValue: Math.round(expectedValue * 10) / 10,
    cost: costGold,
    expectedLoss: Math.round(expectedLoss * 10) / 10,
    houseEdgePercent: Math.round(houseEdgePercent * 10) / 10,
  };
}

/**
 * Draws a single item from the weighted lootbox probability distribution.
 */
export function drawLootboxItem(
  entries: LootboxEntry[],
  randomValue: number = Math.random()
): LootboxEntry {
  let cumulative = 0;
  for (const entry of entries) {
    cumulative += entry.probability;
    if (randomValue < cumulative) {
      return entry;
    }
  }
  return entries[entries.length - 1];
}

/**
 * Monte Carlo lootbox simulation for demonstrating Law of Large Numbers in class.
 */
export function simulateLootboxDraws(
  entries: LootboxEntry[],
  draws: number,
  costGold: number,
  rng: () => number = Math.random
): MonteCarloSummary {
  const rarityCounts: Record<LootboxEntry['rarity'], number> = {
    Almindelig: 0,
    Sjælden: 0,
    Episk: 0,
    Legendarisk: 0,
  };
  let totalValueWon = 0;

  for (let i = 0; i < draws; i++) {
    const item = drawLootboxItem(entries, rng());
    rarityCounts[item.rarity] += 1;
    totalValueWon += item.goldValue;
  }

  const totalSpent = draws * costGold;
  return {
    draws,
    totalSpent,
    totalValueWon,
    netProfit: totalValueWon - totalSpent,
    averageReturn: draws > 0 ? Math.round((totalValueWon / draws) * 10) / 10 : 0,
    rarityCounts,
  };
}

/**
 * Dual-currency effective gold price per crystal to expose currency obfuscation.
 */
export function effectiveGoldPerCrystal(goldPrice: number, crystalsReceived: number): number {
  if (crystalsReceived <= 0) return Infinity;
  return Math.round((goldPrice / crystalsReceived) * 10) / 10;
}

/**
 * Formats seconds into readable Danish duration labels.
 */
export function formatDurationDa(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0 sek';
  if (seconds < 60) return `${Math.round(seconds)} sek`;
  if (seconds < 3600) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.round(seconds % 60);
    return secs > 0 ? `${mins}m ${secs}s` : `${mins} min`;
  }
  if (seconds < 86400) {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.round((seconds % 3600) / 60);
    return mins > 0 ? `${hours}t ${mins}m` : `${hours} timer`;
  }
  const days = seconds / 86400;
  return `${days.toFixed(1).replace('.', ',')} døgn`;
}
