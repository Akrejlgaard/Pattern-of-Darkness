import { BarChart3, Play, Volume2, VolumeX } from 'lucide-react';

interface TitleScreenProps {
  studentName: string;
  onStudentNameChange: (name: string) => void;
  onStart: () => void;
  onOpenDashboard: () => void;
  muted: boolean;
  onToggleMute: () => void;
  hasSavedProgress: boolean;
  savedLevel: number;
}

export default function TitleScreen({
  studentName,
  onStudentNameChange,
  onStart,
  onOpenDashboard,
  muted,
  onToggleMute,
  hasSavedProgress,
  savedLevel,
}: TitleScreenProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-8">
      {/* Top-right sound toggle only — no website nav bar */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          tabIndex={-1}
          aria-label={muted ? 'Slå lyd til' : 'Slå lyd fra'}
          className="pointer-events-auto rpg-panel rpg-btn flex h-11 w-11 items-center justify-center text-amber-200 hover:border-amber-400 focus-visible:outline-2 focus-visible:outline-amber-400"
        >
          {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
      </div>

      {/* Upper-center calm negative space: Bespoke inline SVG Title Lockup + Start CTA */}
      <div className="mx-auto flex w-full max-w-lg flex-col items-center text-center -mt-14 sm:-mt-20">
        <svg
          viewBox="0 0 520 156"
          className="w-full max-w-[460px] drop-shadow-[0_10px_24px_rgba(0,0,0,0.85)]"
          role="img"
          aria-label="Guldfælden"
        >
          {/* Outer pixel crest frame */}
          <rect x="18" y="18" width="484" height="112" fill="#171225" stroke="#c99738" strokeWidth="4" />
          <rect x="26" y="26" width="468" height="96" fill="none" stroke="#5c4730" strokeWidth="2" />
          {/* Corner gold pixel rivets */}
          <rect x="14" y="14" width="12" height="12" fill="#f6c453" />
          <rect x="494" y="14" width="12" height="12" fill="#f6c453" />
          <rect x="14" y="122" width="12" height="12" fill="#f6c453" />
          <rect x="494" y="122" width="12" height="12" fill="#f6c453" />

          {/* Pixel crown emblem above title */}
          <path
            d="M236 22 L242 8 L252 16 L260 4 L268 16 L278 8 L284 22 Z"
            fill="#f59e0b"
            stroke="#120e1a"
            strokeWidth="2.5"
          />
          <rect x="256" y="12" width="8" height="6" fill="#fef08a" />

          {/* Main Game Title */}
          <text
            x="260"
            y="84"
            textAnchor="middle"
            fontFamily="'Chakra Petch', sans-serif"
            fontWeight="700"
            fontSize="52"
            letterSpacing="4"
            fill="#fde68a"
            stroke="#120e1a"
            strokeWidth="7"
            paintOrder="stroke fill"
          >
            GULDFÆLDEN
          </text>

          {/* Subtitle integrated into plaque */}
          <text
            x="260"
            y="110"
            textAnchor="middle"
            fontFamily="'JetBrains Mono', monospace"
            fontWeight="700"
            fontSize="13"
            letterSpacing="2.5"
            fill="#d4c4a8"
          >
            RETRO PIXEL RPG · KRYPTENS PRØVELSE
          </text>
        </svg>

        {/* Focused Start Card */}
        <div className="pointer-events-auto rpg-panel-gold mt-5 w-full max-w-md p-5 sm:p-6">
          <div className="mb-4 text-left">
            <label
              htmlFor="student-name-input"
              className="mb-1.5 block text-xs font-semibold tracking-wide text-amber-200/90"
            >
              Spillernavn / Elevnavn
            </label>
            <input
              id="student-name-input"
              type="text"
              value={studentName}
              onChange={(e) => onStudentNameChange(e.target.value)}
              placeholder="F.eks. Freja 7.B"
              maxLength={28}
              className="w-full border-2 border-[#3d3456] bg-[#0e0b16] px-3.5 py-2.5 text-sm font-medium text-amber-50 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="rpg-btn flex flex-1 items-center justify-center gap-2 border-2 border-amber-300 bg-amber-500 px-5 py-3 font-display text-base font-bold text-[#140e1a] hover:bg-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 whitespace-nowrap"
            >
              <Play className="h-4 w-4 fill-current" />
              {hasSavedProgress ? `Fortsæt (Lvl ${savedLevel})` : 'Start Spil'}
            </button>

            <button
              type="button"
              onClick={onOpenDashboard}
              className="rpg-btn flex items-center justify-center gap-2 border-2 border-[#4d426b] bg-[#211b33] px-4 py-3 text-sm font-semibold text-slate-100 hover:border-amber-400/70 hover:bg-[#2a2240] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 whitespace-nowrap"
            >
              <BarChart3 className="h-4 w-4 text-amber-300" />
              Lærer-Dashboard
            </button>
          </div>
        </div>
      </div>

      {/* Bottom safe margin: Single flat borderless inline control hint */}
      <div className="text-center text-xs font-medium tracking-wide text-slate-300/85 font-mono-num">
        Enter Start · 1–4 Kamphandlinger · B Butik · M Lyd · P Pause
      </div>
    </div>
  );
}
