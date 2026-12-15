import { useEffect, useState } from 'react';
import {
  BarChart3,
  Pause,
  ShoppingBag,
  Shield,
  Sparkles,
  Sword,
  Volume2,
  VolumeX,
  FlaskConical,
  AlertTriangle,
  Flame,
  Zap,
  Coins,
  Gem,
} from 'lucide-react';
import {
  ENERGY_REGEN_SECONDS,
  getHeroStats,
  type ActiveEnemy,
  type CombatActionType,
  type HeroState,
} from '../game/combatEngine';
import { estimatedFightsForLevel } from '../game/mathModel';

interface GameHudProps {
  hero: HeroState;
  enemy: ActiveEnemy;
  turnLocked: boolean;
  battleLog: string[];
  muted: boolean;
  hasFomoOffer: boolean;
  fomoSecondsLeft: number;
  onAction: (action: CombatActionType) => void;
  onOpenShop: () => void;
  onOpenFomo: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onOpenDashboard: () => void;
}

export default function GameHud({
  hero,
  enemy,
  turnLocked,
  battleLog,
  muted,
  hasFomoOffer,
  fomoSecondsLeft,
  onAction,
  onOpenShop,
  onOpenFomo,
  onToggleMute,
  onPause,
  onOpenDashboard,
}: GameHudProps) {
  const stats = getHeroStats(hero);
  const heroHpPct = Math.max(0, Math.min(100, Math.round((hero.hp / stats.maxHp) * 100)));
  const heroMpPct = Math.max(0, Math.min(100, Math.round((hero.mp / hero.maxMp) * 100)));
  const xpPct = Math.max(0, Math.min(100, Math.round((hero.xp / hero.xpToNext) * 100)));
  const enemyHpPct = Math.max(0, Math.min(100, Math.round((enemy.hp / enemy.maxHp) * 100)));

  // Trailing damage ghost bars
  const [heroGhostHp, setHeroGhostHp] = useState(heroHpPct);
  const [enemyGhostHp, setEnemyGhostHp] = useState(enemyHpPct);

  useEffect(() => {
    const t = window.setTimeout(() => setHeroGhostHp(heroHpPct), 260);
    return () => window.clearTimeout(t);
  }, [heroHpPct]);

  useEffect(() => {
    const t = window.setTimeout(() => setEnemyGhostHp(enemyHpPct), 260);
    return () => window.clearTimeout(t);
  }, [enemyHpPct]);

  const fightsLeftHint = Math.max(
    1,
    estimatedFightsForLevel(hero.level) - hero.fightsOnCurrentLevel
  );
  const fightsUntilBoss = 4 - ((hero.battlesWon % 4) + 1);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
      {/* Low HP peripheral warning vignette */}
      {heroHpPct <= 25 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 border-[6px] border-red-600/45"
        />
      )}

      {/* TOP PERIMETER CLUSTER: Hero Stats (Left) + Utility Icons (Right) */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        {/* Hero Status Panel */}
        <div className="pointer-events-auto rpg-panel flex flex-col gap-2 px-3.5 py-2.5 sm:min-w-[360px]">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-baseline gap-2">
              <span className="font-display text-lg font-bold text-amber-300 font-mono-num">
                LVL {hero.level}
              </span>
              <span className="text-xs text-slate-400 font-mono-num">
                ATK {stats.atk} · DEF {stats.def}
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs font-bold font-mono-num">
              <span className="flex items-center gap-1 text-amber-300" title="Guld">
                <Coins className="h-3.5 w-3.5" />
                {Math.round(hero.gold)}
              </span>
              <span className="flex items-center gap-1 text-sky-300" title="Krystaller">
                <Gem className="h-3.5 w-3.5" />
                {Math.round(hero.crystals)}
              </span>
              {hero.streak > 0 && (
                <span className="flex items-center gap-1 text-orange-400" title="Sejrs-Streak">
                  <Flame className="h-3.5 w-3.5" />
                  {hero.streak}x
                </span>
              )}
            </div>
          </div>

          {/* HP & MP Bars */}
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 sm:gap-2.5">
            <div>
              <div className="mb-0.5 flex justify-between text-[11px] font-bold font-mono-num">
                <span className="text-emerald-300">HP</span>
                <span className="text-slate-200">
                  {Math.round(hero.hp)}/{Math.round(stats.maxHp)}
                </span>
              </div>
              <div className="relative h-2.5 w-full overflow-hidden border border-[#3d3456] bg-[#0b0912]">
                <div
                  className="absolute inset-y-0 left-0 bg-amber-400/70 transition-all duration-300"
                  style={{ width: `${Math.max(heroHpPct, heroGhostHp)}%` }}
                />
                <div
                  className={`absolute inset-y-0 left-0 transition-all duration-150 ${
                    heroHpPct <= 25 ? 'bg-red-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${heroHpPct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="mb-0.5 flex justify-between text-[11px] font-bold font-mono-num">
                <span className="text-sky-300">MP</span>
                <span className="text-slate-200">
                  {Math.round(hero.mp)}/{Math.round(hero.maxMp)}
                </span>
              </div>
              <div className="relative h-2.5 w-full overflow-hidden border border-[#3d3456] bg-[#0b0912]">
                <div
                  className="absolute inset-y-0 left-0 bg-sky-500 transition-all duration-150"
                  style={{ width: `${heroMpPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* XP Bar + Energy Pips */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div className="flex-1 min-w-[140px]">
              <div className="mb-0.5 flex justify-between text-[10px] font-semibold text-slate-300 font-mono-num">
                <span>XP ({xpPct}%)</span>
                <span>
                  {Math.round(hero.xp)}/{Math.round(hero.xpToNext)}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden border border-[#3d3456] bg-[#0b0912]">
                <div
                  className="h-full bg-amber-400 transition-all duration-200"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
            </div>

            {/* Discrete Energy Pips (Dark Pattern #1: Stamina Wall) */}
            <div
              className="flex items-center gap-1 text-[11px] font-bold font-mono-num"
              title="Energi til nye kampe"
            >
              <Zap className="h-3.5 w-3.5 text-amber-400" />
              <div className="flex items-center gap-0.5" aria-label={`Energi ${hero.energy} af ${hero.maxEnergy}`}>
                {Array.from({ length: hero.maxEnergy }).map((_, i) => (
                  <span
                    key={i}
                    className={`block h-2.5 w-2 border ${
                      i < hero.energy
                        ? 'border-amber-200 bg-amber-400'
                        : 'border-[#4a3f66] bg-[#100d1a]'
                    }`}
                  />
                ))}
              </div>
              {hero.energy < hero.maxEnergy && (
                <span className="ml-1 text-[10px] text-slate-400">
                  +{Math.max(1, Math.min(ENERGY_REGEN_SECONDS, Math.ceil(hero.energyRegenTimerSec)))}s
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Enemy Target Card (Right-Center Perimeter) */}
        <div className="pointer-events-auto rpg-panel flex min-w-[240px] flex-col gap-1.5 px-3.5 py-2.5">
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-display text-base font-bold text-slate-100">
                  {enemy.name}
                </span>
                {enemy.isBoss && (
                  <span className="text-[11px] font-bold tracking-wide text-amber-400 font-mono-num">
                    · BOSS
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-400">
                {enemy.title} · Lvl {enemy.level}
              </div>
            </div>
            <span className="text-xs font-bold text-rose-300 font-mono-num">
              {Math.round(enemy.hp)}/{Math.round(enemy.maxHp)} HP
            </span>
          </div>

          <div className="relative h-2.5 w-full overflow-hidden border border-[#3d3456] bg-[#0b0912]">
            <div
              className="absolute inset-y-0 left-0 bg-amber-300/75 transition-all duration-300"
              style={{ width: `${Math.max(enemyHpPct, enemyGhostHp)}%` }}
            />
            <div
              className={`absolute inset-y-0 left-0 transition-all duration-150 ${
                enemy.isBoss ? 'bg-amber-500' : 'bg-rose-500'
              }`}
              style={{ width: `${enemyHpPct}%` }}
            />
          </div>

          {/* Explicit Enemy Intent Telegraph */}
          <div
            className={`flex items-center gap-1.5 text-xs font-semibold ${
              enemy.intent.type === 'heavy'
                ? 'text-red-400'
                : enemy.intent.type === 'charging'
                ? 'text-amber-300'
                : 'text-slate-300'
            }`}
          >
            {(enemy.intent.type === 'heavy' || enemy.intent.type === 'charging') && (
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>Næste træk: {enemy.intent.label}</span>
          </div>
        </div>

        {/* Top-Right Compact Utility Controls */}
        <div className="pointer-events-auto flex items-center gap-2">
          {hasFomoOffer && fomoSecondsLeft > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenFomo();
              }}
              tabIndex={-1}
              className="rpg-btn flex h-10 items-center gap-1.5 border-2 border-amber-400 bg-amber-600/90 px-3 text-xs font-bold text-[#140e1a] hover:bg-amber-500 whitespace-nowrap font-mono-num"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Lyntilbud 00:{String(fomoSecondsLeft).padStart(2, '0')}
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenShop();
            }}
            tabIndex={-1}
            aria-label="Åbn Butik [B]"
            className="rpg-panel rpg-btn flex h-10 items-center gap-1.5 px-3 text-xs font-bold text-amber-200 hover:border-amber-400 whitespace-nowrap"
          >
            <ShoppingBag className="h-4 w-4 text-amber-300" />
            <span>Butik [B]</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenDashboard();
            }}
            tabIndex={-1}
            aria-label="Åbn Lærer-Dashboard"
            className="rpg-panel rpg-btn flex h-10 items-center gap-1.5 px-3 text-xs font-bold text-sky-200 hover:border-sky-400 whitespace-nowrap"
          >
            <BarChart3 className="h-4 w-4 text-sky-300" />
            <span className="hidden md:inline">Lærer-Dashboard</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            tabIndex={-1}
            aria-label={muted ? 'Slå lyd til [M]' : 'Slå lyd fra [M]'}
            className="rpg-panel rpg-btn flex h-10 w-10 items-center justify-center text-slate-200 hover:border-amber-400"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            tabIndex={-1}
            aria-label="Pause [P]"
            className="rpg-panel rpg-btn flex h-10 w-10 items-center justify-center text-slate-200 hover:border-amber-400"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* BOTTOM PERIMETER DOCK: Turn-Based RPG Commands + Battle Log */}
      <div className="pointer-events-auto mx-auto w-full max-w-4xl">
        <div className="rpg-panel p-3 sm:p-4">
          {/* Concise Battle Log + Subtle Progress Nudge */}
          <div className="mb-3 flex flex-col justify-between gap-1 border-b border-[#322a47] pb-2.5 sm:flex-row sm:items-center">
            <div className="text-xs sm:text-sm font-medium text-amber-100 leading-snug">
              {battleLog[battleLog.length - 1] ?? 'Din tur! Vælg en kamphandling.'}
            </div>
            <div className="text-[11px] text-slate-400 font-mono-num whitespace-nowrap">
              {enemy.isBoss
                ? 'Bosskamp i gang'
                : fightsUntilBoss === 0
                ? 'Næste kamp: Zone-Boss'
                : `~${fightsLeftHint} ${fightsLeftHint === 1 ? 'kamp' : 'kampe'} til Lvl ${hero.level + 1} · Boss om ${fightsUntilBoss}`}
            </div>
          </div>

          {/* 4 Primary Turn-Based Combat Controls */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <button
              type="button"
              disabled={turnLocked}
              onClick={() => onAction('attack')}
              className="rpg-btn flex min-h-[56px] flex-col items-start justify-center border-2 border-amber-400/80 bg-[#2a1f16] px-3.5 py-2 text-left hover:bg-[#3a2a1d] disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-amber-300"
            >
              <span className="flex items-center gap-1.5 font-display text-sm font-bold text-amber-200 whitespace-nowrap">
                <Sword className="h-4 w-4 text-amber-400" />
                [1] Angrib
              </span>
              <span className="text-[11px] text-slate-300 font-mono-num">
                ~{stats.atk} skade · +4 MP
              </span>
            </button>

            <button
              type="button"
              disabled={turnLocked || hero.mp < 10}
              onClick={() => onAction('power')}
              className="rpg-btn flex min-h-[56px] flex-col items-start justify-center border-2 border-orange-500/75 bg-[#291716] px-3.5 py-2 text-left hover:bg-[#3a1f1d] disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-orange-300"
            >
              <span className="flex items-center gap-1.5 font-display text-sm font-bold text-orange-200 whitespace-nowrap">
                <Sparkles className="h-4 w-4 text-orange-400" />
                [2] Kraftslag
              </span>
              <span className="text-[11px] text-slate-300 font-mono-num">
                1.85x skade · 10 MP
              </span>
            </button>

            <button
              type="button"
              disabled={turnLocked}
              onClick={() => onAction('defend')}
              className="rpg-btn flex min-h-[56px] flex-col items-start justify-center border-2 border-sky-500/75 bg-[#13202e] px-3.5 py-2 text-left hover:bg-[#1a2c40] disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-sky-300"
            >
              <span className="flex items-center gap-1.5 font-display text-sm font-bold text-sky-200 whitespace-nowrap">
                <Shield className="h-4 w-4 text-sky-400" />
                [3] Forsvar
              </span>
              <span className="text-[11px] text-slate-300 font-mono-num">
                -55% skade · +10 MP
              </span>
            </button>

            <button
              type="button"
              disabled={turnLocked || hero.potions <= 0 || hero.hp >= stats.maxHp}
              onClick={() => onAction('potion')}
              className="rpg-btn flex min-h-[56px] flex-col items-start justify-center border-2 border-emerald-500/75 bg-[#132920] px-3.5 py-2 text-left hover:bg-[#1a3a2d] disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-emerald-300"
            >
              <span className="flex items-center gap-1.5 font-display text-sm font-bold text-emerald-200 whitespace-nowrap">
                <FlaskConical className="h-4 w-4 text-emerald-400" />
                [4] Eliksir ({hero.potions})
              </span>
              <span className="text-[11px] text-slate-300 font-mono-num">
                +48% HP øjeblikkeligt
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
