import { BarChart3, Play, RotateCcw, ShoppingBag, Trophy, Skull } from 'lucide-react';
import { formatDurationDa } from '../game/mathModel';

interface StatusModalProps {
  kind: 'paused' | 'victory' | 'defeat';
  level: number;
  battlesWon: number;
  bossesDefeated: number;
  playSeconds: number;
  bossName?: string;
  onResume?: () => void;
  onContinue?: () => void;
  onRestart: () => void;
  onOpenShop?: () => void;
  onOpenDashboard: () => void;
  onReturnTitle: () => void;
}

export default function StatusModal({
  kind,
  level,
  battlesWon,
  bossesDefeated,
  playSeconds,
  bossName,
  onResume,
  onContinue,
  onRestart,
  onOpenShop,
  onOpenDashboard,
  onReturnTitle,
}: StatusModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={
        kind === 'paused'
          ? 'Spil på pause'
          : kind === 'victory'
          ? 'Boss besejret'
          : 'Nederlag'
      }
    >
      <div className="rpg-panel-gold w-full max-w-md p-6 text-center">
        {kind === 'victory' && (
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center border-2 border-amber-300 bg-amber-500/20 text-amber-300">
            <Trophy className="h-6 w-6" />
          </div>
        )}
        {kind === 'defeat' && (
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center border-2 border-rose-400 bg-rose-500/20 text-rose-400">
            <Skull className="h-6 w-6" />
          </div>
        )}

        <h2 className="font-display text-2xl font-bold text-amber-200">
          {kind === 'paused'
            ? 'Spil på pause'
            : kind === 'victory'
            ? `${bossName ?? 'Zone-Boss'} besejret!`
            : 'Du faldt i krypten'}
        </h2>
        <p className="mt-1 text-xs text-slate-300">
          {kind === 'paused'
            ? 'Tiden er sat på pause. Du kan fortsætte eller inspicere matematikken bag spillet.'
            : kind === 'victory'
            ? 'Stærkt kæmpet! Kryptens næste lag venter med stærkere monstre.'
            : 'Du beholder dit level og dit udstyr — genopstå med fuld HP og prøv igen.'}
        </p>

        {/* 3 Tabular Metrics */}
        <div className="my-5 grid grid-cols-3 gap-2 border border-[#3d3456] bg-[#120e1c] p-3 font-mono-num">
          <div>
            <div className="text-[10px] text-slate-400">LEVEL</div>
            <div className="text-lg font-bold text-amber-300">{level}</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">SEJRE</div>
            <div className="text-lg font-bold text-emerald-300">
              {battlesWon} ({bossesDefeated}B)
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">TID</div>
            <div className="text-lg font-bold text-sky-300">
              {formatDurationDa(playSeconds)}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {kind === 'paused' && onResume && (
            <button
              type="button"
              onClick={onResume}
              className="rpg-btn flex w-full items-center justify-center gap-2 border-2 border-amber-300 bg-amber-500 px-4 py-2.5 font-display text-sm font-bold text-[#140e1a] hover:bg-amber-400"
            >
              <Play className="h-4 w-4 fill-current" />
              Genoptag Spil
            </button>
          )}

          {kind === 'victory' && onContinue && (
            <button
              type="button"
              data-start="true"
              onClick={onContinue}
              className="rpg-btn flex w-full items-center justify-center gap-2 border-2 border-amber-300 bg-amber-500 px-4 py-2.5 font-display text-sm font-bold text-[#140e1a] hover:bg-amber-400"
            >
              <Play className="h-4 w-4 fill-current" />
              Fortsæt til næste kamp
            </button>
          )}

          {kind === 'defeat' && onContinue && (
            <button
              type="button"
              data-start="true"
              onClick={onContinue}
              className="rpg-btn flex w-full items-center justify-center gap-2 border-2 border-amber-300 bg-amber-500 px-4 py-2.5 font-display text-sm font-bold text-[#140e1a] hover:bg-amber-400"
            >
              <RotateCcw className="h-4 w-4" />
              Genopstå &amp; Prøv Igen
            </button>
          )}

          {onOpenShop && (
            <button
              type="button"
              onClick={onOpenShop}
              className="rpg-btn flex w-full items-center justify-center gap-2 border border-[#524673] bg-[#211b33] px-4 py-2 text-xs font-bold text-amber-200 hover:border-amber-400"
            >
              <ShoppingBag className="h-4 w-4" />
              Åbn Butik
            </button>
          )}

          <button
            type="button"
            onClick={onOpenDashboard}
            className="rpg-btn flex w-full items-center justify-center gap-2 border border-sky-500/60 bg-[#142030] px-4 py-2 text-xs font-bold text-sky-200 hover:border-sky-400"
          >
            <BarChart3 className="h-4 w-4" />
            Åbn Lærer-Dashboard
          </button>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onRestart}
              className="rpg-btn flex-1 border border-[#443963] bg-[#191426] px-3 py-2 text-xs font-semibold text-slate-300 hover:border-slate-400"
            >
              Nulstil Spil
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="rpg-btn flex-1 border border-[#443963] bg-[#191426] px-3 py-2 text-xs font-semibold text-slate-300 hover:border-slate-400"
            >
              Til Titelskærm
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
