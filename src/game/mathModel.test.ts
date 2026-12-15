import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateLootboxExpectedValue,
  cumulativeExponentialTime,
  doublingTimeLevels,
  effectiveGoldPerCrystal,
  exponentialTimeForLevel,
  linearTimeForLevel,
  simulateLootboxDraws,
  upgradeCost,
  xpForNextLevel,
  xpRewardForEnemy,
} from './mathModel';
import { LOOTBOX_COST_GOLD, LOOTBOX_ENTRIES } from './gameData';
import {
  createInitialHero,
  resolveEnemyTurn,
  resolvePlayerAction,
  spawnEnemy,
} from './combatEngine';
import { aggregatePatternStats, parseImportedSessionsJson, sessionsToCsv } from './telemetry';
import { DEMO_CLASS_SESSIONS } from './gameData';

test('exponential XP grows strictly faster than linear mob XP reward', () => {
  const lvl1Xp = xpForNextLevel(1);
  const lvl5Xp = xpForNextLevel(5);
  const lvl10Xp = xpForNextLevel(10);

  assert.equal(lvl1Xp, 30);
  assert.ok(lvl5Xp > lvl1Xp * 5, 'Level 5 XP should grow exponentially');
  assert.ok(lvl10Xp > 2000, 'Level 10 XP should exceed 2000');

  const fightsLvl1 = xpForNextLevel(1) / xpRewardForEnemy(1);
  const fightsLvl10 = xpForNextLevel(10) / xpRewardForEnemy(10);
  assert.ok(fightsLvl10 > fightsLvl1 * 15, 'Required fights per level must escalate sharply');
});

test('exponential time curve and doubling time math are accurate', () => {
  const t1 = exponentialTimeForLevel(1, 20, 2);
  const t2 = exponentialTimeForLevel(2, 20, 2);
  const t4 = exponentialTimeForLevel(4, 20, 2);
  assert.equal(t1, 20);
  assert.equal(t2, 40);
  assert.equal(t4, 160);

  // Sum of 20 + 40 + 80 = 140 to reach level 4
  assert.equal(cumulativeExponentialTime(4, 20, 2), 140);
  // Doubling time when growth factor is 2 is exactly 1.0 level
  assert.ok(Math.abs(doublingTimeLevels(2) - 1) < 1e-9);
  // Linear baseline at level 4 is 80
  assert.equal(linearTimeForLevel(4, 20), 80);
});

test('lootbox probabilities sum to 1 and expected value reveals house edge', () => {
  const probSum = LOOTBOX_ENTRIES.reduce((acc, e) => acc + e.probability, 0);
  assert.ok(Math.abs(probSum - 1) < 1e-9, 'Lootbox probabilities must sum to 1');

  const ev = calculateLootboxExpectedValue(LOOTBOX_ENTRIES, LOOTBOX_COST_GOLD);
  assert.ok(ev.expectedValue < LOOTBOX_COST_GOLD, 'Expected value must be lower than cost');
  assert.ok(ev.houseEdgePercent > 20 && ev.houseEdgePercent < 35, 'House edge should be ~27%');

  // Deterministic seeded Monte Carlo check
  let seed = 42;
  const pseudoRng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const sim = simulateLootboxDraws(LOOTBOX_ENTRIES, 500, LOOTBOX_COST_GOLD, pseudoRng);
  assert.equal(sim.draws, 500);
  assert.equal(sim.totalSpent, 500 * LOOTBOX_COST_GOLD);
  assert.ok(sim.netProfit < 0, 'Over 500 draws, house edge should produce negative net profit');
});

test('upgrade cost and dual currency unit price calculate cleanly', () => {
  assert.equal(upgradeCost(35, 0, 1.6), 35);
  assert.equal(upgradeCost(35, 1, 1.6), 56);
  assert.equal(effectiveGoldPerCrystal(60, 7), 8.6);
});

test('turn-based combat defeats enemy, awards XP/gold, and triggers level up', () => {
  let hero = createInitialHero();
  let enemy = spawnEnemy(hero.level, hero.battlesWon);
  assert.equal(enemy.isBoss, false);

  // Simulate attacks until enemy falls
  let safety = 0;
  let defeated = false;
  while (!defeated && safety < 20) {
    const res = resolvePlayerAction(hero, enemy, 'attack', () => 0.5);
    hero = res.hero;
    enemy = res.enemy;
    defeated = res.enemyDefeated;
    if (!defeated) {
      const enemyRes = resolveEnemyTurn(hero, enemy);
      hero = enemyRes.hero;
      enemy = enemyRes.enemy;
    }
    safety++;
  }

  assert.equal(defeated, true, 'Hero should defeat level 1 slime');
  assert.equal(hero.battlesWon, 1);
  assert.ok(hero.gold > 40, 'Hero should earn gold');
});

test('defending halves incoming damage and parries heavy attacks', () => {
  const hero = createInitialHero();
  const enemy = spawnEnemy(1, 0);
  enemy.intent = { type: 'heavy', damage: 24, label: 'Tungt slag (24)!' };

  const undefended = resolveEnemyTurn({ ...hero, defending: false }, enemy);
  const defended = resolveEnemyTurn({ ...hero, defending: true }, enemy);

  assert.equal(defended.parried, true);
  assert.ok(defended.damageTaken < undefended.damageTaken);
});

test('boss spawns on every 4th fight', () => {
  const regular = spawnEnemy(2, 2);
  const boss = spawnEnemy(2, 3);
  assert.equal(regular.isBoss, false);
  assert.equal(boss.isBoss, true);
});

test('already-defeated boss (0 HP) cannot be attacked or farmed again', () => {
  const hero = createInitialHero();
  const boss = spawnEnemy(2, 3);
  boss.hp = 0;

  const res = resolvePlayerAction(hero, boss, 'attack', () => 0.5);
  assert.equal(res.enemyDefeated, false);
  assert.equal(res.damageDealt, 0);
  assert.equal(res.goldEarned, 0);
  assert.equal(res.xpEarned, 0);
  assert.equal(res.hero.gold, hero.gold);
  assert.equal(res.hero.battlesWon, hero.battlesWon);
});

test('telemetry aggregation and JSON/CSV export-import round-trip cleanly', () => {
  const stats = aggregatePatternStats(DEMO_CLASS_SESSIONS);
  const fomo = stats.find((s) => s.pattern === 'fomo_offer');
  assert.ok(fomo && fomo.shown >= 4 && fomo.accepted === 2 && fomo.resisted === 2);

  const csv = sessionsToCsv(DEMO_CLASS_SESSIONS);
  assert.ok(csv.includes('Emma (7.A)'));
  assert.ok(csv.includes('Noah (7.A)'));

  const serialized = JSON.stringify(DEMO_CLASS_SESSIONS[0]);
  const parsed = parseImportedSessionsJson(serialized);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].studentName, 'Emma (7.A)');
});
