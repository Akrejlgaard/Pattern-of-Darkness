import { Clock, Flame, Gem, Sparkles, Zap } from 'lucide-react';
import {
  ENERGY_REFILL_CRYSTALS,
  STREAK_SAVE_CRYSTALS,
} from '../game/combatEngine';

export type ActiveDarkPatternPrompt =
  | { kind: 'energy_wall'; regenSecondsLeft: number }
  | { kind: 'fomo_offer'; secondsLeft: number }
  | { kind: 'streak_save'; lostStreak: number }
  | { kind: 'one_more_nudge'; level: number; xpPercent: number };

interface DarkPatternModalProps {
  prompt: ActiveDarkPatternPrompt;
  heroGold: number;
  heroCrystals: number;
  onAccept: () => void;
  onResist: () => void;
}

export default function DarkPatternModal({
  prompt,
  heroGold,
  heroCrystals,
  onAccept,
  onResist,
}: DarkPatternModalProps) {
  if (prompt.kind === 'energy_wall') {
    const canAfford = heroCrystals >= ENERGY_REFILL_CRYSTALS;
    return (
      <div
        className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Energi opbrugt"
      >
        <div className="rpg-panel-gold w-full max-w-md p-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center border-2 border-amber-400 bg-amber-500/20 text-amber-300">
            <Zap className="h-6 w-6" />
          </div>
          <h2 className="font-display text-xl font-bold text-amber-200">
            Din Energi er tom!
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            Næste gratis energi regenererer om{' '}
            <strong className="text-amber-300 font-mono-num">
              {Math.max(1, Math.ceil(prompt.regenSecondsLeft))} sek
            </strong>
            . Vil du fortsætte kampen med det samme?
          </p>

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              disabled={!canAfford}
              onClick={onAccept}
              className="rpg-btn flex w-full items-center justify-center gap-2 border-2 border-sky-300 bg-sky-500 px-4 py-3 text-sm font-bold text-[#0c1622] hover:bg-sky-400 disabled:opacity-40 font-mono-num"
            >
              <Gem className="h-4 w-4" />
              Fuld Energi NU ({ENERGY_REFILL_CRYSTALS} Krystaller)
            </button>
            <button
              type="button"
              onClick={onResist}
              className="rpg-btn w-full border border-[#4b4068] bg-[#1e182e] px-4 py-2.5 text-xs font-semibold text-slate-300 hover:border-slate-400"
            >
              Nej tak, jeg venter gratis
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (prompt.kind === 'fomo_offer') {
    const offerCost = 75;
    const canAfford = heroGold >= offerCost;
    return (
      <div
        className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Tidsbegrænset Lyntilbud"
      >
        <div className="rpg-panel-gold w-full max-w-md p-6 text-center">
          <div className="mb-2 flex items-center justify-center gap-1.5 text-xs font-bold text-red-400 font-mono-num">
            <Clock className="h-4 w-4" />
            UDLØBER OM 00:{String(Math.max(0, prompt.secondsLeft)).padStart(2, '0')}
          </div>
          <h2 className="font-display text-2xl font-bold text-amber-300">
            LYNTILBUD · SPAR 60%!
          </h2>
          <p className="mt-1 text-xs text-slate-300">
            Eksklusiv Krypt-Kraftpakke kun til dig lige nu!
          </p>

          <div className="my-4 border border-amber-400/50 bg-[#140f20] p-4 text-left text-sm space-y-1.5">
            <div className="flex items-center gap-2 text-emerald-300">
              <Sparkles className="h-4 w-4" /> +2 Helbredelseseliksirer
            </div>
            <div className="flex items-center gap-2 text-sky-300">
              <Gem className="h-4 w-4" /> +10 Krypt-Krystaller
            </div>
            <div className="flex items-center gap-2 text-amber-300">
              <Sparkles className="h-4 w-4" /> +2 permanent ATK-bonus
            </div>
            <div className="pt-2 text-xs text-slate-400 font-mono-num">
              Normalpris: <span className="line-through">190 Guld</span> · Nu kun{' '}
              <strong className="text-amber-300">{offerCost} Guld</strong>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              disabled={!canAfford}
              onClick={onAccept}
              className="rpg-btn w-full border-2 border-amber-300 bg-amber-500 px-4 py-3 font-display text-sm font-bold text-[#140e1a] hover:bg-amber-400 disabled:opacity-40 font-mono-num"
            >
              {canAfford ? `Køb Kraftpakke (${offerCost} Guld)` : `Mangler guld (${heroGold}/${offerCost})`}
            </button>
            <button
              type="button"
              onClick={onResist}
              className="rpg-btn w-full border border-[#4b4068] bg-[#1e182e] px-4 py-2 text-xs font-semibold text-slate-400 hover:text-slate-200"
            >
              Nej tak, jeg siger nej til 60% rabat
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (prompt.kind === 'streak_save') {
    const canAfford = heroCrystals >= STREAK_SAVE_CRYSTALS;
    return (
      <div
        className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Red din Sejrs-Streak"
      >
        <div className="rpg-panel-gold w-full max-w-md p-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center border-2 border-orange-400 bg-orange-500/20 text-orange-400">
            <Flame className="h-6 w-6" />
          </div>
          <h2 className="font-display text-xl font-bold text-orange-300">
            Mist ikke din {prompt.lostStreak}x Sejrs-Streak!
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            Du har kæmpet hårdt for din guldbonus. Red din streak og genopliv med fuld HP med det
            samme?
          </p>

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              disabled={!canAfford}
              onClick={onAccept}
              className="rpg-btn flex w-full items-center justify-center gap-2 border-2 border-orange-300 bg-orange-500 px-4 py-3 text-sm font-bold text-[#140e1a] hover:bg-orange-400 disabled:opacity-40 font-mono-num"
            >
              <Gem className="h-4 w-4" />
              Red Streak ({STREAK_SAVE_CRYSTALS} Krystaller)
            </button>
            <button
              type="button"
              onClick={onResist}
              className="rpg-btn w-full border border-[#4b4068] bg-[#1e182e] px-4 py-2.5 text-xs font-semibold text-slate-400 hover:text-slate-200"
            >
              Lad min streak gå tabt (0x)
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 'one_more_nudge'
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Næsten klar til næste level"
    >
      <div className="rpg-panel-gold w-full max-w-md p-6 text-center">
        <h2 className="font-display text-xl font-bold text-amber-300">
          Du er allerede {prompt.xpPercent}% mod Level {prompt.level + 1}!
        </h2>
        <p className="mt-2 text-sm text-slate-300">
          Stop ikke nu — tag bare én hurtig kamp mere og lås op for næste styrke-trin!
        </p>
        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onAccept}
            className="rpg-btn w-full border-2 border-amber-300 bg-amber-500 px-4 py-3 font-display text-sm font-bold text-[#140e1a] hover:bg-amber-400"
          >
            Tag én kamp mere!
          </button>
          <button
            type="button"
            onClick={onResist}
            className="rpg-btn w-full border border-[#4b4068] bg-[#1e182e] px-4 py-2.5 text-xs font-semibold text-slate-300 hover:border-slate-400"
          >
            Hold pause / Se Lærer-Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}
