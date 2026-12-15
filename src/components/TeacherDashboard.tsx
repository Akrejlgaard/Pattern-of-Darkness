import { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Dice5,
  Download,
  FileSpreadsheet,
  Globe,
  ShieldAlert,
  TrendingUp,
  Upload,
} from 'lucide-react';
import {
  CRYSTAL_PACKS,
  DARK_PATTERN_LABELS,
  LOOTBOX_COST_GOLD,
  LOOTBOX_ENTRIES,
  type StudentSessionRecord,
} from '../game/gameData';
import {
  calculateLootboxExpectedValue,
  cumulativeExponentialTime,
  DEFAULT_TIME_BASE_SEC,
  DEFAULT_TIME_GROWTH,
  doublingTimeLevels,
  effectiveGoldPerCrystal,
  exponentialTimeForLevel,
  formatDurationDa,
  linearTimeForLevel,
  simulateLootboxDraws,
  type MonteCarloSummary,
} from '../game/mathModel';
import {
  aggregatePatternStats,
  getAllDashboardSessions,
  parseImportedSessionsJson,
  sessionsToCsv,
} from '../game/telemetry';

interface TeacherDashboardProps {
  activeSession: StudentSessionRecord;
  importedSessions: StudentSessionRecord[];
  onImportSessions: (sessions: StudentSessionRecord[]) => void;
  onClose: () => void;
}

type DashboardTab = 'math' | 'patterns' | 'probability' | 'guide';

export default function TeacherDashboard({
  activeSession,
  importedSessions,
  onImportSessions,
  onClose,
}: TeacherDashboardProps) {
  const [tab, setTab] = useState<DashboardTab>('math');
  const [includeDemo, setIncludeDemo] = useState(true);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('all');
  const [importFeedback, setImportFeedback] = useState<string>('');

  // Interactive exponential math model sliders
  const [growthFactor, setGrowthFactor] = useState<number>(DEFAULT_TIME_GROWTH);
  const [baseSeconds, setBaseSeconds] = useState<number>(DEFAULT_TIME_BASE_SEC);
  const [maxChartLevel, setMaxChartLevel] = useState<number>(10);

  // Monte Carlo simulator state
  const [monteCarlo, setMonteCarlo] = useState<MonteCarloSummary>(() =>
    simulateLootboxDraws(LOOTBOX_ENTRIES, 100, LOOTBOX_COST_GOLD)
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const allSessions = useMemo(
    () => getAllDashboardSessions(activeSession, importedSessions, includeDemo),
    [activeSession, importedSessions, includeDemo]
  );

  const scopedSessions = useMemo(() => {
    if (selectedStudentId === 'all') return allSessions;
    const match = allSessions.find((s) => s.id === selectedStudentId);
    return match ? [match] : allSessions;
  }, [allSessions, selectedStudentId]);

  const patternStats = useMemo(
    () => aggregatePatternStats(scopedSessions),
    [scopedSessions]
  );

  const lootboxEv = useMemo(
    () => calculateLootboxExpectedValue(LOOTBOX_ENTRIES, LOOTBOX_COST_GOLD),
    []
  );

  // Aggregate KPI metrics
  const kpis = useMemo(() => {
    const count = Math.max(1, scopedSessions.length);
    const avgPlaySec =
      scopedSessions.reduce((sum, s) => sum + s.totalPlaySeconds, 0) / count;
    const avgLevel =
      scopedSessions.reduce((sum, s) => sum + s.currentLevel, 0) / count;

    let totalAccepted = 0;
    let totalResisted = 0;
    let totalLootSpent = 0;
    let totalLootWon = 0;

    for (const s of scopedSessions) {
      totalLootSpent += s.lootboxGoldSpent;
      totalLootWon += s.lootboxValueWon;
      for (const e of s.events) {
        if (e.action === 'accepted') totalAccepted += 1;
        else if (e.action === 'resisted') totalResisted += 1;
      }
    }

    const decisionTotal = totalAccepted + totalResisted;
    const acceptRate =
      decisionTotal > 0 ? Math.round((totalAccepted / decisionTotal) * 100) : 0;

    return {
      studentCount: scopedSessions.length,
      avgPlaySec,
      avgLevel: avgLevel.toFixed(1).replace('.', ','),
      acceptRate,
      totalAccepted,
      decisionTotal,
      lootNet: totalLootWon - totalLootSpent,
      totalLootSpent,
    };
  }, [scopedSessions]);

  // Measured student timing points for chart overlay
  const measuredPoints = useMemo(() => {
    const pts: Array<{ level: number; seconds: number; studentName: string; isActive: boolean }> = [];
    for (const s of scopedSessions) {
      for (const t of s.levelTimings) {
        if (t.fromLevel <= maxChartLevel) {
          pts.push({
            level: t.fromLevel,
            seconds: t.durationSeconds,
            studentName: s.studentName,
            isActive: s.id === activeSession.id,
          });
        }
      }
    }
    return pts;
  }, [scopedSessions, maxChartLevel, activeSession.id]);

  // SVG Coordinate Chart Calculations
  const chartGeom = useMemo(() => {
    const svgW = 680;
    const svgH = 340;
    const padL = 62;
    const padR = 24;
    const padT = 24;
    const padB = 46;
    const plotW = svgW - padL - padR;
    const plotH = svgH - padT - padB;

    const levels = Array.from({ length: maxChartLevel }, (_, i) => i + 1);
    const expValues = levels.map((lvl) =>
      exponentialTimeForLevel(lvl, baseSeconds, growthFactor)
    );
    const linValues = levels.map((lvl) => linearTimeForLevel(lvl, baseSeconds));
    const maxMeasured = measuredPoints.reduce((m, p) => Math.max(m, p.seconds), 0);
    const maxY = Math.max(expValues[expValues.length - 1] ?? 60, maxMeasured, 60) * 1.08;

    const toX = (lvl: number) =>
      padL + ((lvl - 1) / Math.max(1, maxChartLevel - 1)) * plotW;
    const toY = (sec: number) => padT + plotH - (sec / maxY) * plotH;

    const expPath = levels
      .map((lvl, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(lvl).toFixed(1)} ${toY(expValues[idx]).toFixed(1)}`)
      .join(' ');
    const linPath = levels
      .map((lvl, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(lvl).toFixed(1)} ${toY(linValues[idx]).toFixed(1)}`)
      .join(' ');

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((frac) => ({
      value: maxY * frac,
      y: padT + plotH * (1 - frac),
    }));

    return { svgW, svgH, padL, padR, padT, padB, plotW, plotH, levels, expPath, linPath, toX, toY, yTicks };
  }, [maxChartLevel, baseSeconds, growthFactor, measuredPoints]);

  const doubling = doublingTimeLevels(growthFactor);

  // Chronological decision feed across scoped students
  const decisionLog = useMemo(() => {
    const items: Array<{
      id: string;
      studentName: string;
      timestampSec: number;
      level: number;
      pattern: StudentSessionRecord['events'][number]['pattern'];
      action: StudentSessionRecord['events'][number]['action'];
      detail: string;
      costText: string;
    }> = [];

    for (const s of scopedSessions) {
      for (const ev of s.events) {
        if (ev.action === 'shown') continue;
        const costParts: string[] = [];
        if (ev.costGold) costParts.push(`${ev.costGold} Guld`);
        if (ev.costCrystals) costParts.push(`${ev.costCrystals} Krystaller`);
        items.push({
          id: `${s.id}-${ev.id}`,
          studentName: s.studentName,
          timestampSec: ev.timestampSec,
          level: ev.level,
          pattern: ev.pattern,
          action: ev.action,
          detail: ev.detail,
          costText: costParts.join(' · ') || '—',
        });
      }
    }

    return items.sort((a, b) => b.timestampSec - a.timestampSec);
  }, [scopedSessions]);

  const triggerDownload = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    triggerDownload(
      JSON.stringify(scopedSessions, null, 2),
      `guldfaelden-elevdata-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json'
    );
  };

  const handleExportCsv = () => {
    triggerDownload(
      sessionsToCsv(scopedSessions),
      `guldfaelden-klasse-${new Date().toISOString().slice(0, 10)}.csv`,
      'text/csv;charset=utf-8'
    );
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseImportedSessionsJson(text);
      if (parsed.length === 0) {
        setImportFeedback('Ingen gyldige elevsessioner fundet i filen.');
      } else {
        onImportSessions(parsed);
        setImportFeedback(`Importerede ${parsed.length} elevsession(er) fra ${file.name}.`);
      }
    } catch {
      setImportFeedback('Kunne ikke læse JSON-filen. Kontroller filformatet.');
    }
    e.target.value = '';
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      {/* Clean Workspace Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
            >
              <ArrowLeft className="h-4 w-4" />
              Tilbage til Spillet
            </button>
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900">
                Guldfælden · Lærer-Dashboard
              </h1>
              <p className="text-xs text-slate-500">
                Matematisk analyse af eksponentiel spilletid, sandsynlighed og dark patterns
              </p>
            </div>
          </div>

          {/* Controls: Student filter + Import/Export */}
          <div className="flex flex-wrap items-center gap-2.5">
            <label htmlFor="student-scope" className="sr-only">
              Vælg elevvisning
            </label>
            <select
              id="student-scope"
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
            >
              <option value="all">Hele klassen ({allSessions.length} elever)</option>
              {allSessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.studentName} {s.id === activeSession.id ? '(Aktiv)' : ''}
                </option>
              ))}
            </select>

            <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={includeDemo}
                onChange={(e) => {
                  setIncludeDemo(e.target.checked);
                  setSelectedStudentId('all');
                }}
                className="accent-sky-600"
              />
              Demoklasse (4 elever)
            </label>

            <button
              type="button"
              onClick={handleExportCsv}
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
              CSV
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 text-sky-600" />
              Eksportér JSON
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              Importér Elev-JSON
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-5 py-6">
        {importFeedback && (
          <div className="flex items-center justify-between rounded-lg border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-medium text-sky-900">
            <span>{importFeedback}</span>
            <button
              type="button"
              onClick={() => setImportFeedback('')}
              className="font-semibold text-sky-700 hover:underline"
            >
              Luk
            </button>
          </div>
        )}

        {/* 4-Column KPI Row */}
        <section
          aria-label="Nøgletal"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs font-medium text-slate-500">Gns. spilletid</div>
            <div className="mt-1 font-display text-2xl font-bold text-slate-900 font-mono-num">
              {formatDurationDa(kpis.avgPlaySec)}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Baseret på {kpis.studentCount} {kpis.studentCount === 1 ? 'elev' : 'elever'}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs font-medium text-slate-500">Gns. level nået</div>
            <div className="mt-1 font-display text-2xl font-bold text-slate-900 font-mono-num">
              Level {kpis.avgLevel}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Aktiv elev: Level {activeSession.currentLevel} ({activeSession.battlesWon} sejre)
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs font-medium text-slate-500">Dark Pattern-bidrate</div>
            <div className="mt-1 font-display text-2xl font-bold text-amber-700 font-mono-num">
              {kpis.acceptRate}%
            </div>
            <div className="mt-1 text-xs text-slate-500 font-mono-num">
              {kpis.totalAccepted} accepteret ud af {kpis.decisionTotal} valg
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs font-medium text-slate-500">Samlet Lootbox-balance</div>
            <div
              className={`mt-1 font-display text-2xl font-bold font-mono-num ${
                kpis.lootNet < 0 ? 'text-rose-700' : 'text-emerald-700'
              }`}
            >
              {kpis.lootNet >= 0 ? `+${kpis.lootNet}` : kpis.lootNet} Guld
            </div>
            <div className="mt-1 text-xs text-slate-500 font-mono-num">
              Omsat: {kpis.totalLootSpent} Guld · Teoretisk tab:{' '}
              {lootboxEv.houseEdgePercent.toFixed(1).replace('.', ',')}%
            </div>
          </div>
        </section>

        {/* Segmented Dashboard Tabs */}
        <nav aria-label="Dashboard-faner" className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-slate-100 p-1.5">
          {[
            { id: 'math' as const, label: 'Eksponentiel Vækst', icon: TrendingUp },
            { id: 'patterns' as const, label: 'Dark Patterns & Valg', icon: ShieldAlert },
            { id: 'probability' as const, label: 'Sandsynlighed & Lootbox', icon: Dice5 },
            { id: 'guide' as const, label: 'Undervisning & GitHub Pages', icon: BookOpen },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 text-sky-600" />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* TAB 1: EXPONENTIAL GROWTH SANDBOX */}
        {tab === 'math' && (
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left 65% Interactive SVG Coordinate Graph */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-8">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Tid brugt pr. level: Eksponentiel vs. Lineær vækst
                  </h2>
                  <p className="text-xs text-slate-500">
                    Elevernes målte level-tider (prikker) plottet mod den matematiske kurve
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <span className="inline-block h-0.5 w-4 bg-rose-600" /> Eksponentiel T(L)
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-sky-600" /> Lineær
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-500 border border-slate-900" /> Elevdata
                  </span>
                </div>
              </div>

              <div className="w-full overflow-x-auto">
                <svg
                  viewBox={`0 0 ${chartGeom.svgW} ${chartGeom.svgH}`}
                  className="h-auto w-full min-w-[500px]"
                  role="img"
                  aria-label="Graf over eksponentiel tid pr level sammenlignet med lineær vækst og elevdata"
                >
                  {/* Grid lines & Y-axis labels */}
                  {chartGeom.yTicks.map((tick, idx) => (
                    <g key={idx}>
                      <line
                        x1={chartGeom.padL}
                        x2={chartGeom.svgW - chartGeom.padR}
                        y1={tick.y}
                        y2={tick.y}
                        stroke="#e2e8f0"
                        strokeWidth="1"
                      />
                      <text
                        x={chartGeom.padL - 8}
                        y={tick.y + 4}
                        textAnchor="end"
                        fontSize="11"
                        fontFamily="'JetBrains Mono', monospace"
                        fill="#64748b"
                      >
                        {formatDurationDa(tick.value)}
                      </text>
                    </g>
                  ))}

                  {/* X-axis ticks */}
                  {chartGeom.levels.map((lvl) => (
                    <g key={lvl}>
                      <line
                        x1={chartGeom.toX(lvl)}
                        x2={chartGeom.toX(lvl)}
                        y1={chartGeom.padT}
                        y2={chartGeom.svgH - chartGeom.padB}
                        stroke="#f1f5f9"
                        strokeWidth="1"
                      />
                      <text
                        x={chartGeom.toX(lvl)}
                        y={chartGeom.svgH - chartGeom.padB + 18}
                        textAnchor="middle"
                        fontSize="11"
                        fontFamily="'JetBrains Mono', monospace"
                        fill="#475569"
                      >
                        L{lvl}
                      </text>
                    </g>
                  ))}

                  {/* Axes */}
                  <line
                    x1={chartGeom.padL}
                    x2={chartGeom.svgW - chartGeom.padR}
                    y1={chartGeom.svgH - chartGeom.padB}
                    y2={chartGeom.svgH - chartGeom.padB}
                    stroke="#94a3b8"
                    strokeWidth="1.5"
                  />
                  <line
                    x1={chartGeom.padL}
                    x2={chartGeom.padL}
                    y1={chartGeom.padT}
                    y2={chartGeom.svgH - chartGeom.padB}
                    stroke="#94a3b8"
                    strokeWidth="1.5"
                  />

                  {/* Linear baseline curve */}
                  <path
                    d={chartGeom.linPath}
                    fill="none"
                    stroke="#0284c7"
                    strokeWidth="2.2"
                    strokeDasharray="6 5"
                  />

                  {/* Exponential growth curve */}
                  <path
                    d={chartGeom.expPath}
                    fill="none"
                    stroke="#dc2626"
                    strokeWidth="3"
                  />

                  {/* Plotted Student Data Points */}
                  {measuredPoints.map((pt, idx) => (
                    <circle
                      key={idx}
                      cx={chartGeom.toX(pt.level)}
                      cy={chartGeom.toY(pt.seconds)}
                      r={pt.isActive ? 6 : 4.5}
                      fill={pt.isActive ? '#059669' : '#f59e0b'}
                      stroke="#0f172a"
                      strokeWidth="1.5"
                    >
                      <title>
                        {pt.studentName}: Level {pt.level} → {pt.level + 1} tog {formatDurationDa(pt.seconds)}
                      </title>
                    </circle>
                  ))}

                  {/* Axis label */}
                  <text
                    x={chartGeom.padL + chartGeom.plotW / 2}
                    y={chartGeom.svgH - 6}
                    textAnchor="middle"
                    fontSize="11"
                    fill="#475569"
                  >
                    Spillerens Level (L)
                  </text>
                </svg>
              </div>
            </div>

            {/* Right 35% Control & Formula Deck */}
            <div className="space-y-4 lg:col-span-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                <h3 className="font-display text-base font-bold text-slate-900">
                  Interaktiv Formel-Regulator
                </h3>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 font-mono-num text-sm">
                  <div className="text-xs text-slate-500">Tid pr. level:</div>
                  <div className="mt-1 font-bold text-rose-700">
                    T(L) = {baseSeconds} · {growthFactor.toFixed(2).replace('.', ',')}^(L − 1)
                  </div>
                  <div className="mt-2 text-xs text-slate-600">
                    Fordoblingstid T₂ ={' '}
                    <strong className="text-slate-900">
                      {doubling.toFixed(2).replace('.', ',')} levels
                    </strong>
                  </div>
                </div>

                {/* Slider 1: Growth Factor */}
                <div>
                  <div className="mb-1 flex justify-between text-xs font-semibold text-slate-700 font-mono-num">
                    <label htmlFor="slider-growth">Vækstfaktor (r)</label>
                    <span className="text-rose-700">
                      {growthFactor.toFixed(2).replace('.', ',')} (+
                      {Math.round((growthFactor - 1) * 100)}%/lvl)
                    </span>
                  </div>
                  <input
                    id="slider-growth"
                    type="range"
                    min="1.15"
                    max="2.10"
                    step="0.01"
                    value={growthFactor}
                    onChange={(e) => setGrowthFactor(parseFloat(e.target.value))}
                    className="w-full accent-rose-600"
                  />
                </div>

                {/* Slider 2: Base time */}
                <div>
                  <div className="mb-1 flex justify-between text-xs font-semibold text-slate-700 font-mono-num">
                    <label htmlFor="slider-base">Starttid Level 1 (t₀)</label>
                    <span>{baseSeconds} sek</span>
                  </div>
                  <input
                    id="slider-base"
                    type="range"
                    min="10"
                    max="45"
                    step="1"
                    value={baseSeconds}
                    onChange={(e) => setBaseSeconds(parseInt(e.target.value, 10))}
                    className="w-full accent-sky-600"
                  />
                </div>

                {/* Slider 3: Max Level displayed */}
                <div>
                  <div className="mb-1 flex justify-between text-xs font-semibold text-slate-700 font-mono-num">
                    <label htmlFor="slider-level">Grafens maks-level</label>
                    <span>Level {maxChartLevel}</span>
                  </div>
                  <input
                    id="slider-level"
                    type="range"
                    min="6"
                    max="14"
                    step="1"
                    value={maxChartLevel}
                    onChange={(e) => setMaxChartLevel(parseInt(e.target.value, 10))}
                    className="w-full accent-slate-800"
                  />
                </div>
              </div>

              {/* Cumulative Time Projections */}
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="mb-3 font-display text-base font-bold text-slate-900">
                  Samlet spilletid til høje levels
                </h3>
                <div className="space-y-2 text-xs font-mono-num">
                  {[5, 10, 15, 20].map((targetLvl) => {
                    const totalSec = cumulativeExponentialTime(
                      targetLvl,
                      baseSeconds,
                      growthFactor
                    );
                    const linSec = (targetLvl - 1) * baseSeconds * (targetLvl / 2);
                    return (
                      <div
                        key={targetLvl}
                        className="flex items-center justify-between border-b border-slate-100 py-1.5"
                      >
                        <span className="font-semibold text-slate-700">
                          Level 1 → {targetLvl}
                        </span>
                        <div className="text-right">
                          <span className="font-bold text-rose-700">
                            {formatDurationDa(totalSec)}
                          </span>
                          <span className="ml-2 text-slate-400">
                            (lin: {formatDurationDa(linSec)})
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* TAB 2: DARK PATTERNS & PLAYER DECISIONS */}
        {tab === 'patterns' && (
          <section className="space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Dark Patterns i spillet — hvor ofte bider eleverne på?
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Sammenligning mellem eksponering, accepterede køb/fristelser og aktive afvisninger.
              </p>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 pr-4 font-semibold">Dark Pattern</th>
                      <th className="py-2.5 pr-4 font-semibold">Matematisk mekanisme</th>
                      <th className="py-2.5 px-3 text-right font-semibold">Vist</th>
                      <th className="py-2.5 px-3 text-right font-semibold">Accepteret</th>
                      <th className="py-2.5 px-3 text-right font-semibold">Modstået</th>
                      <th className="py-2.5 pl-3 text-right font-semibold">Bidrate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {patternStats.map((row) => {
                      const meta = DARK_PATTERN_LABELS[row.pattern];
                      return (
                        <tr key={row.pattern}>
                          <td className="py-3 pr-4">
                            <div className="font-semibold text-slate-900">{meta.name}</div>
                            <div className="text-[11px] text-slate-500">{meta.description}</div>
                          </td>
                          <td className="py-3 pr-4 text-slate-700">{meta.mathConcept}</td>
                          <td className="py-3 px-3 text-right font-mono-num text-slate-700">
                            {row.shown}
                          </td>
                          <td className="py-3 px-3 text-right font-mono-num font-semibold text-rose-700">
                            {row.accepted}
                          </td>
                          <td className="py-3 px-3 text-right font-mono-num font-semibold text-emerald-700">
                            {row.resisted}
                          </td>
                          <td className="py-3 pl-3 text-right font-mono-num font-bold text-slate-900">
                            {row.acceptRate}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Chronological Decision Log */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="font-display text-base font-bold text-slate-900">
                Tidslinje over elevers valg ({decisionLog.length} registrerede handlinger)
              </h3>
              {decisionLog.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500">
                  Ingen dark pattern-valg registreret endnu for denne elev. Spil videre og prøv
                  butikken eller skattekisten!
                </p>
              ) : (
                <div className="mt-3 max-h-80 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 pr-3 font-semibold">Tid</th>
                        <th className="py-2 pr-3 font-semibold">Elev</th>
                        <th className="py-2 pr-3 font-semibold">Lvl</th>
                        <th className="py-2 pr-3 font-semibold">Mønster</th>
                        <th className="py-2 pr-3 font-semibold">Valg</th>
                        <th className="py-2 pr-3 font-semibold">Beskrivelse</th>
                        <th className="py-2 text-right font-semibold">Pris</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {decisionLog.map((item) => (
                        <tr key={item.id}>
                          <td className="py-2 pr-3 font-mono-num text-slate-500">
                            {formatDurationDa(item.timestampSec)}
                          </td>
                          <td className="py-2 pr-3 font-medium text-slate-800">
                            {item.studentName}
                          </td>
                          <td className="py-2 pr-3 font-mono-num text-slate-600">
                            L{item.level}
                          </td>
                          <td className="py-2 pr-3 text-slate-700">
                            {DARK_PATTERN_LABELS[item.pattern].name}
                          </td>
                          <td className="py-2 pr-3 font-semibold">
                            {item.action === 'accepted' ? (
                              <span className="text-rose-700">▲ Accepteret</span>
                            ) : (
                              <span className="text-emerald-700">● Modstået</span>
                            )}
                          </td>
                          <td className="py-2 pr-3 text-slate-600">{item.detail}</td>
                          <td className="py-2 text-right font-mono-num text-slate-700">
                            {item.costText}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {/* TAB 3: PROBABILITY, EXPECTED VALUE & DUAL CURRENCY */}
        {tab === 'probability' && (
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Lootbox Expected Value Breakdown */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7 space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Mystisk Skattekiste: Forventningsværdi E[X]
                </h2>
                <p className="text-xs text-slate-500">
                  Viser hvorfor spilleren matematisk set taber over tid — trods "3% Jackpot"!
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs font-mono-num">
                <div className="font-semibold text-slate-700">
                  E[X] = Σ (pᵢ · vᵢ) ={' '}
                  {LOOTBOX_ENTRIES.map(
                    (e) => `(${e.probability.toFixed(2).replace('.', ',')} · ${e.goldValue})`
                  ).join(' + ')}
                </div>
                <div className="mt-2 flex flex-wrap gap-6 text-sm font-bold">
                  <span className="text-slate-900">Pris: {lootboxEv.cost} Guld</span>
                  <span className="text-sky-700">
                    Forventet værdi E[X]: {lootboxEv.expectedValue.toFixed(1).replace('.', ',')} Guld
                  </span>
                  <span className="text-rose-700">
                    Husets fordel: {lootboxEv.houseEdgePercent.toFixed(1).replace('.', ',')}%
                  </span>
                </div>
              </div>

              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 font-semibold">Udfald</th>
                    <th className="py-2 text-right font-semibold">Sandsynlighed pᵢ</th>
                    <th className="py-2 text-right font-semibold">Værdi vᵢ</th>
                    <th className="py-2 text-right font-semibold">Bidrag (pᵢ · vᵢ)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono-num">
                  {LOOTBOX_ENTRIES.map((e) => (
                    <tr key={e.id}>
                      <td className="py-2.5 font-sans font-medium text-slate-800">
                        {e.rarity} · {e.name}
                      </td>
                      <td className="py-2.5 text-right text-slate-700">
                        {Math.round(e.probability * 100)}%
                      </td>
                      <td className="py-2.5 text-right text-slate-700">{e.goldValue} G</td>
                      <td className="py-2.5 text-right font-semibold text-slate-900">
                        {(e.probability * e.goldValue).toFixed(2).replace('.', ',')} G
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Dual-Currency Obfuscation Table */}
              <div className="pt-2 border-t border-slate-200">
                <h3 className="font-display text-base font-bold text-slate-900">
                  Dobbelt Valuta-Sløring (Krystalpakker)
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Pakkerne sælger 7, 19 og 43 krystaller, mens varer koster 10, 12 eller 15
                  krystaller — designet så der altid er ubrugte rester tilbage (Currency Breakage).
                </p>
                <table className="mt-3 w-full text-left text-xs font-mono-num">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 font-sans font-semibold">Pakke</th>
                      <th className="py-2 text-right font-semibold">Krystaller</th>
                      <th className="py-2 text-right font-semibold">Pris (Guld)</th>
                      <th className="py-2 text-right font-semibold">Guld pr. krystal</th>
                      <th className="py-2 text-right font-semibold">Rest efter 10-køb</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {CRYSTAL_PACKS.map((p) => (
                      <tr key={p.id}>
                        <td className="py-2 font-sans font-medium text-slate-800">{p.label}</td>
                        <td className="py-2 text-right">{p.crystals}</td>
                        <td className="py-2 text-right">{p.goldCost} G</td>
                        <td className="py-2 text-right font-semibold text-sky-700">
                          {effectiveGoldPerCrystal(p.goldCost, p.crystals).toFixed(1).replace('.', ',')} G
                        </td>
                        <td className="py-2 text-right text-amber-700">
                          {p.crystals % 10} til rest
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Interactive Monte Carlo Lab */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5 space-y-4">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Live Simulation: Store Tals Lov
                </h3>
                <p className="text-xs text-slate-500">
                  Lad klassen se hvordan tilfældighed nærmer sig den teoretiske forventningsværdi
                  (58,4 Guld), jo flere kister man åbner.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {[10, 100, 1000].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() =>
                      setMonteCarlo(simulateLootboxDraws(LOOTBOX_ENTRIES, n, LOOTBOX_COST_GOLD))
                    }
                    className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-sky-500 hover:bg-sky-50 font-mono-num"
                  >
                    Simulér {n} kister
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono-num">
                <div>
                  <div className="text-[11px] text-slate-500">Antal åbninger</div>
                  <div className="text-lg font-bold text-slate-900">{monteCarlo.draws}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Gns. gevinst / kiste</div>
                  <div className="text-lg font-bold text-sky-700">
                    {monteCarlo.averageReturn.toFixed(1).replace('.', ',')} G
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Samlet betalt</div>
                  <div className="text-base font-bold text-slate-800">
                    {monteCarlo.totalSpent} G
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Netto resultat</div>
                  <div
                    className={`text-base font-bold ${
                      monteCarlo.netProfit < 0 ? 'text-rose-700' : 'text-emerald-700'
                    }`}
                  >
                    {monteCarlo.netProfit >= 0
                      ? `+${monteCarlo.netProfit}`
                      : monteCarlo.netProfit}{' '}
                    G
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-xs font-mono-num">
                <div className="font-sans font-semibold text-slate-700">
                  Fordeling i simulationen:
                </div>
                {(['Almindelig', 'Sjælden', 'Episk', 'Legendarisk'] as const).map((rarity) => {
                  const count = monteCarlo.rarityCounts[rarity];
                  const pct = Math.round((count / Math.max(1, monteCarlo.draws)) * 1000) / 10;
                  return (
                    <div key={rarity} className="space-y-1">
                      <div className="flex justify-between">
                        <span className="font-sans text-slate-700">{rarity}</span>
                        <span className="text-slate-900">
                          {count} ({pct.toFixed(1).replace('.', ',')}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded bg-slate-100">
                        <div
                          className="h-full bg-sky-600"
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* TAB 4: CLASSROOM GUIDE, STUDENT TABLE & GITHUB PAGES */}
        {tab === 'guide' && (
          <section className="space-y-6">
            {/* Student Comparison Table */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Elevoversigt (Sammenligning i klassen)
              </h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-4 font-semibold">Elev</th>
                      <th className="py-2 px-3 text-right font-semibold">Spilletid</th>
                      <th className="py-2 px-3 text-right font-semibold">Level</th>
                      <th className="py-2 px-3 text-right font-semibold">Kampe (V/T)</th>
                      <th className="py-2 px-3 text-right font-semibold">Krystaller brugt</th>
                      <th className="py-2 px-3 text-right font-semibold">Lootboxes</th>
                      <th className="py-2 pl-3 text-right font-semibold">Bidrate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono-num">
                    {allSessions.map((s) => {
                      const acc = s.events.filter((e) => e.action === 'accepted').length;
                      const res = s.events.filter((e) => e.action === 'resisted').length;
                      const rate = acc + res > 0 ? Math.round((acc / (acc + res)) * 100) : 0;
                      return (
                        <tr key={s.id}>
                          <td className="py-2.5 pr-4 font-sans font-semibold text-slate-900">
                            {s.studentName}
                            {s.id === activeSession.id && (
                              <span className="ml-2 text-xs font-normal text-emerald-700">
                                · Aktiv session
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            {formatDurationDa(s.totalPlaySeconds)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold">L{s.currentLevel}</td>
                          <td className="py-2.5 px-3 text-right">
                            {s.battlesWon}/{s.battlesLost}
                          </td>
                          <td className="py-2.5 px-3 text-right">{s.crystalsSpent}</td>
                          <td className="py-2.5 px-3 text-right">{s.lootboxesOpened}</td>
                          <td className="py-2.5 pl-3 text-right font-bold text-amber-700">
                            {rate}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Classroom Math Prompts */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                <h3 className="font-display text-base font-bold text-slate-900">
                  Samtalespørgsmål til matematiktimen (6.–9. klasse)
                </h3>
                <ol className="list-decimal space-y-2.5 pl-5 text-xs leading-relaxed text-slate-700">
                  <li>
                    <strong>Eksponentiel vs. lineær vækst:</strong> Hvorfor gik Level 1 → 3 på under
                    et minut, mens Level 10 → 11 tager over 40 minutter? Beregn fordoblingskonstanten{' '}
                    <span className="font-mono-num">T₂ = ln(2) / ln(1,58)</span>.
                  </li>
                  <li>
                    <strong>Forventningsværdi i lootboxes:</strong> En Mystisk Skattekiste koster 80
                    Guld. Beregn forventningsværdien ud fra procenterne i butikken — hvem vinder i
                    længden: spilleren eller spildesignerens bank?
                  </li>
                  <li>
                    <strong>Valuta-sløring &amp; enhedspris:</strong> Hvad koster én krystal i hver
                    pakke, og hvorfor sælges pakker i tal som 7, 19 og 43 frem for 10, 20 og 40?
                  </li>
                  <li>
                    <strong>Psykologi + matematik:</strong> Hvornår følte I jer mest fristet til at
                    bruge krystaller (tom energi, nedtælling eller tab af streak)?
                  </li>
                </ol>
              </div>

              {/* GitHub Pages Deployment Guide */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
                  <Globe className="h-4 w-4 text-sky-600" />
                  Kør spillet gratis på GitHub Pages
                </h3>
                <p className="text-xs leading-relaxed text-slate-600">
                  Hele spillet (pixel-grafik, 8-bit Web Audio-lyd og lærer-dashboard) kører 100% i
                  browseren uden server eller database og bruger relative stier (
                  <code className="rounded bg-slate-100 px-1 py-0.5 font-mono-num">base: './'</code>
                  ).
                </p>
                <ol className="list-decimal space-y-2 pl-5 text-xs leading-relaxed text-slate-700">
                  <li>
                    Synkronisér projektet til dit GitHub-repository (workflow-filen{' '}
                    <code className="rounded bg-slate-100 px-1 py-0.5 font-mono-num">
                      .github/workflows/deploy-pages.yml
                    </code>{' '}
                    følger med automatisk).
                  </li>
                  <li>
                    Gå til <strong>Settings → Pages</strong> i dit GitHub-repository og vælg{' '}
                    <strong>Source: GitHub Actions</strong> — så bygger og udgiver GitHub spillet
                    automatisk ved hver synkronisering.
                  </li>
                  <li>
                    <strong>Indsamling af klassedata:</strong> Efter 10 minutters spil trykker hver
                    elev på <em>Lærer-Dashboard → Eksportér JSON</em> og afleverer filen (f.eks. i
                    Aula/Teams). Du kan derefter importere alle elevers JSON-filer her på skærmen!
                  </li>
                </ol>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
