'use client';

import React, { useMemo, useState } from 'react';
import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import {
  computeDaySummary,
  computeTrendAnalysis,
  type DailyRecord,
  type DailyState,
} from '@/lib/daily-tracker';

type MetricMode = 'overall' | 'study' | 'prayers' | 'habits';
type RangeMode = '7' | '14' | '30' | 'all';

interface ChartRecord extends DailyRecord {
  isLiveToday?: boolean;
}

interface ProgressChartProps {
  records: DailyRecord[];
  todayState?: DailyState;
  compact?: boolean;
  onOpenFullProgress?: () => void;
}

function getMetricValue(record: ChartRecord, mode: MetricMode): number {
  switch (mode) {
    case 'overall':
      return record.overallScore;
    case 'study':
      return record.studyTotal > 0
        ? Math.round((record.studyCompleted / record.studyTotal) * 100)
        : 0;
    case 'prayers':
      return Math.round((record.prayersCompleted / 5) * 100);
    case 'habits':
      return Math.round(
        (((record.physicalDone ? 1 : 0) + (record.videoDone ? 1 : 0)) / 2) * 100
      );
  }
}

function formatShortChip(record: ChartRecord, mode: MetricMode): string {
  switch (mode) {
    case 'overall':
      return `${record.overallScore}%`;
    case 'study':
      return `${record.studyCompleted}/${record.studyTotal}`;
    case 'prayers':
      return `${record.prayersCompleted}/5`;
    case 'habits':
      return `${(record.physicalDone ? 1 : 0) + (record.videoDone ? 1 : 0)}/2`;
  }
}

function formatMetricReadout(record: ChartRecord, mode: MetricMode): string {
  switch (mode) {
    case 'overall':
      return `${record.overallScore}% overall`;
    case 'study':
      return `${record.studyCompleted}/${record.studyTotal} studied (${getMetricValue(record, 'study')}%)`;
    case 'prayers':
      return `${record.prayersCompleted}/5 prayers`;
    case 'habits': {
      const done = (record.physicalDone ? 1 : 0) + (record.videoDone ? 1 : 0);
      return `${done}/2 activity & video`;
    }
  }
}

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${midX} ${p0.y.toFixed(1)}, ${midX} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

export function ProgressChart({
  records,
  todayState,
  compact = false,
  onOpenFullProgress,
}: ProgressChartProps) {
  const [metric, setMetric] = useState<MetricMode>('overall');
  const [range, setRange] = useState<RangeMode>(compact ? '7' : '14');
  const [includeLiveToday, setIncludeLiveToday] = useState(true);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const liveTodayRecord: ChartRecord | null = useMemo(() => {
    if (!todayState || !includeLiveToday) return null;
    const summary = computeDaySummary(todayState);
    const hasAnyActivity =
      summary.studyTotal > 0 ||
      summary.prayersCompleted > 0 ||
      summary.habitsCompleted > 0;
    if (!hasAnyActivity && records.length === 0) {
      return null;
    }
    return {
      id: '__live_today__',
      dayLabel: `${todayState.dayLabel} (Live)`,
      dateKey: todayState.dateKey,
      studyCompleted: summary.studyCompleted,
      studyTotal: summary.studyTotal,
      prayersCompleted: summary.prayersCompleted,
      prayersTotal: 5,
      physicalDone: summary.physicalDone,
      videoDone: summary.videoDone,
      overallScore: summary.overallScore,
      studyTasks: todayState.studyTasks,
      prayers: todayState.prayers,
      physicalNote: todayState.physicalActivity.note,
      videoNote: todayState.reviewVideo.note,
      dayNote: todayState.dayNote,
      archivedAtMs: 0,
      isLiveToday: true,
    };
  }, [todayState, includeLiveToday, records.length]);

  const orderedRecords = useMemo(() => {
    const sorted: ChartRecord[] = [...records].sort((a, b) => {
      if (a.dateKey !== b.dateKey) return a.dateKey.localeCompare(b.dateKey);
      return a.archivedAtMs - b.archivedAtMs;
    });
    const sliced = range === 'all' ? sorted : sorted.slice(-Number(range));
    if (liveTodayRecord) {
      return [...sliced, liveTodayRecord];
    }
    return sliced;
  }, [records, range, liveTodayRecord]);

  const archivedTrend = useMemo(() => computeTrendAnalysis(records), [records]);

  const width = compact ? 520 : 960;
  const height = compact ? 225 : 275;
  const padLeft = 44;
  const padRight = 28;
  const padTop = 30;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const points = useMemo(() => {
    const n = orderedRecords.length;
    return orderedRecords.map((rec, idx) => {
      const val = getMetricValue(rec, metric);
      const x = n === 1 ? padLeft + plotW / 2 : padLeft + (idx / (n - 1)) * plotW;
      const y = padTop + plotH - (Math.max(0, Math.min(100, val)) / 100) * plotH;
      return { x, y, val, rec };
    });
  }, [orderedRecords, metric, plotW, plotH]);

  // Separate solid archived path and dashed live-today tail segment
  const archivedPoints = useMemo(
    () => points.filter((p) => !p.rec.isLiveToday),
    [points]
  );
  const livePoint = useMemo(
    () => points.find((p) => p.rec.isLiveToday) ?? null,
    [points]
  );

  const solidLinePath = useMemo(() => buildSmoothPath(archivedPoints), [archivedPoints]);
  const fullAreaPath = useMemo(() => {
    if (points.length < 2) return '';
    const base = padTop + plotH;
    const allCurve = buildSmoothPath(points);
    return `${allCurve} L ${points[points.length - 1].x.toFixed(1)} ${base} L ${points[0].x.toFixed(1)} ${base} Z`;
  }, [points, plotH]);

  const liveTailPath = useMemo(() => {
    if (!livePoint || archivedPoints.length === 0) return '';
    return buildSmoothPath([archivedPoints[archivedPoints.length - 1], livePoint]);
  }, [archivedPoints, livePoint]);

  const inspectedPoint =
    activeIndex !== null && points[activeIndex]
      ? points[activeIndex]
      : points.length > 0
      ? points[points.length - 1]
      : null;

  const yTicks = useMemo(() => {
    if (metric === 'prayers') {
      return [0, 1, 2, 3, 4, 5].map((v) => ({
        pct: (v / 5) * 100,
        label: `${v}/5`,
      }));
    }
    if (metric === 'habits') {
      return [0, 1, 2].map((v) => ({
        pct: (v / 2) * 100,
        label: `${v}/2`,
      }));
    }
    return [0, 25, 50, 75, 100].map((v) => ({
      pct: v,
      label: `${v}%`,
    }));
  }, [metric]);

  const goalPct = metric === 'prayers' || metric === 'habits' ? 100 : 80;
  const goalY = padTop + plotH - (goalPct / 100) * plotH;

  const metricTabs: { id: MetricMode; label: string }[] = [
    { id: 'overall', label: 'Overall' },
    { id: 'study', label: 'Study' },
    { id: 'prayers', label: 'Prayers' },
    { id: 'habits', label: 'Activity & Video' },
  ];

  const rangeTabs: { id: RangeMode; label: string }[] = [
    { id: '7', label: '7D' },
    { id: '14', label: '14D' },
    { id: '30', label: '30D' },
    { id: 'all', label: 'All' },
  ];

  return (
    <section
      aria-labelledby="progress-chart-heading"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2
            id="progress-chart-heading"
            className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            Progress Curve
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            {archivedTrend.trendDelta > 0 ? (
              <TrendingUp className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            ) : archivedTrend.trendDelta < 0 ? (
              <TrendingDown className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
            ) : (
              <Minus className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" aria-hidden="true" />
            )}
            <span>
              {records.length === 0 && liveTodayRecord
                ? 'Live progress for today — save your day to start a multi-day curve'
                : archivedTrend.trendLabel}
            </span>
            {archivedTrend.bestDay && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  Best: {archivedTrend.bestDay.dayLabel} ({archivedTrend.bestDay.overallScore}%)
                </span>
              </>
            )}
          </div>
        </div>

        {onOpenFullProgress && (
          <button
            type="button"
            onClick={onOpenFullProgress}
            className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
          >
            Full analytics &rarr;
          </button>
        )}
      </div>

      {/* Interactive Filter Controls */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Chart metric filter"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg"
        >
          {metricTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setMetric(t.id)}
              aria-pressed={metric === t.id}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                metric === t.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {todayState && (
            <button
              type="button"
              onClick={() => setIncludeLiveToday((prev) => !prev)}
              aria-pressed={includeLiveToday}
              className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                includeLiveToday
                  ? 'border-emerald-700/40 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400'
              }`}
            >
              {includeLiveToday ? 'Today: Included' : 'Today: Hidden'}
            </button>
          )}

          {!compact && (
            <div
              role="group"
              aria-label="Date range filter"
              className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg"
            >
              {rangeTabs.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRange(r.id)}
                  aria-pressed={range === r.id}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    range === r.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {orderedRecords.length === 0 ? (
        <div className="mt-6 py-10 border border-dashed border-slate-200 dark:border-slate-700 rounded-lg text-center px-4">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No real data recorded yet
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Check off a study task or prayer to see today&apos;s live progress, and press Start New Day when your day finishes to build your curve.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-4 w-full overflow-hidden">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              role="img"
              aria-label={`Progress curve showing ${metric} across ${orderedRecords.length} ${
                orderedRecords.length === 1 ? 'day' : 'days'
              }`}
              className="w-full h-auto block select-none"
            >
              <defs>
                <linearGradient id="mizanCurveFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10B981" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#10B981" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Y-Axis gridlines */}
              {yTicks.map((tick) => {
                const y = padTop + plotH - (tick.pct / 100) * plotH;
                return (
                  <g key={tick.label}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={width - padRight}
                      y2={y}
                      className="stroke-slate-200 dark:stroke-slate-800"
                      strokeDasharray={tick.pct === 0 ? undefined : '3 3'}
                      strokeWidth="1"
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
                    >
                      {tick.label}
                    </text>
                  </g>
                );
              })}

              {/* Target Benchmark Line (80% for Overall/Study) */}
              {(metric === 'overall' || metric === 'study') && (
                <g>
                  <line
                    x1={padLeft}
                    y1={goalY}
                    x2={width - padRight}
                    y2={goalY}
                    stroke="#059669"
                    strokeOpacity="0.35"
                    strokeDasharray="5 4"
                    strokeWidth="1"
                  />
                  <text
                    x={width - padRight}
                    y={goalY - 5}
                    textAnchor="end"
                    className="fill-emerald-700/70 dark:fill-emerald-400/70 text-[9px] font-mono"
                  >
                    80% target
                  </text>
                </g>
              )}

              {/* Area fill */}
              {fullAreaPath && <path d={fullAreaPath} fill="url(#mizanCurveFill)" />}

              {/* Solid archived line */}
              {archivedPoints.length >= 2 && (
                <path
                  d={solidLinePath}
                  fill="none"
                  className="stroke-emerald-700 dark:stroke-emerald-400"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              )}

              {/* Dashed live-today tail */}
              {liveTailPath && (
                <path
                  d={liveTailPath}
                  fill="none"
                  className="stroke-emerald-600 dark:stroke-emerald-400"
                  strokeWidth="2"
                  strokeDasharray="5 4"
                  strokeLinecap="round"
                />
              )}

              {/* Data Nodes & X-Axis Labels */}
              {points.map((pt, idx) => {
                const isSelected =
                  inspectedPoint && inspectedPoint.rec.id === pt.rec.id;
                const showLabel =
                  points.length <= 8 ||
                  idx === 0 ||
                  idx === points.length - 1 ||
                  idx % Math.ceil(points.length / 6) === 0;
                const xLabel = pt.rec.isLiveToday ? 'Today' : pt.rec.dateKey.slice(5);
                const chipText = formatShortChip(pt.rec, metric);
                const chipWidth = Math.max(36, chipText.length * 7 + 12);
                const chipX = Math.min(
                  Math.max(pt.x - chipWidth / 2, padLeft),
                  width - padRight - chipWidth
                );
                const chipY = Math.max(4, pt.y - 26);

                return (
                  <g key={pt.rec.id}>
                    {isSelected && (
                      <line
                        x1={pt.x}
                        y1={padTop}
                        x2={pt.x}
                        y2={padTop + plotH}
                        stroke="#10B981"
                        strokeOpacity="0.3"
                        strokeWidth="1"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 5.5 : 4}
                      className={
                        isSelected
                          ? 'fill-emerald-700 dark:fill-emerald-400 stroke-emerald-700 dark:stroke-emerald-400 cursor-pointer'
                          : 'fill-white dark:fill-slate-900 stroke-emerald-700 dark:stroke-emerald-400 cursor-pointer'
                      }
                      strokeDasharray={pt.rec.isLiveToday && !isSelected ? '2 2' : undefined}
                      strokeWidth="2.2"
                      tabIndex={0}
                      role="button"
                      aria-label={`${pt.rec.dayLabel}: ${formatMetricReadout(pt.rec, metric)}`}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onFocus={() => setActiveIndex(idx)}
                      onClick={() => setActiveIndex(idx)}
                    />
                    {isSelected && (
                      <g className="pointer-events-none">
                        <rect
                          x={chipX}
                          y={chipY}
                          width={chipWidth}
                          height={18}
                          rx={4}
                          className="fill-slate-900 dark:fill-slate-100"
                        />
                        <text
                          x={chipX + chipWidth / 2}
                          y={chipY + 12.5}
                          textAnchor="middle"
                          className="fill-white dark:fill-slate-900 text-[10px] font-mono font-semibold"
                        >
                          {chipText}
                        </text>
                      </g>
                    )}
                    {showLabel && (
                      <text
                        x={pt.x}
                        y={height - 10}
                        textAnchor="middle"
                        className={`text-[10px] font-mono ${
                          pt.rec.isLiveToday
                            ? 'fill-emerald-700 dark:fill-emerald-400 font-semibold'
                            : 'fill-slate-500 dark:fill-slate-400'
                        }`}
                      >
                        {xLabel}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Active Point Detail Bar */}
          {inspectedPoint && (
            <div
              data-testid="chart-inspector"
              className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  {inspectedPoint.rec.dayLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-emerald-700 dark:text-emerald-400 font-semibold tabular-nums">
                  {formatMetricReadout(inspectedPoint.rec, metric)}
                </span>
              </div>
              <div className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                {inspectedPoint.rec.studyCompleted}/{inspectedPoint.rec.studyTotal} Study ·{' '}
                {inspectedPoint.rec.prayersCompleted}/5 Prayers ·{' '}
                {inspectedPoint.rec.physicalDone ? 'Activity ✓' : 'Activity —'} ·{' '}
                {inspectedPoint.rec.videoDone ? 'Video ✓' : 'Video —'}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
