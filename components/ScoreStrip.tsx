'use client';

import React from 'react';
import type { DaySummary } from '@/lib/daily-tracker';

interface ScoreStripProps {
  summary: DaySummary;
  prayerStreak: number;
}

export function ScoreStrip({ summary, prayerStreak }: ScoreStripProps) {
  const studySubtext =
    summary.studyTotal === 0
      ? 'Add tasks below to begin'
      : `${summary.studyPct}% of today's plan`;

  const prayersSubtext =
    summary.prayersCompleted === 5
      ? 'All five prayers complete'
      : `${5 - summary.prayersCompleted} remaining today`;

  const habitsParts: string[] = [];
  if (summary.physicalDone) habitsParts.push('Activity done');
  if (summary.videoDone) habitsParts.push('Video done');
  const habitsSubtext =
    habitsParts.length > 0 ? habitsParts.join(' · ') : 'None checked yet';

  return (
    <section
      aria-label="Daily progress summary"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl grid grid-cols-2 lg:grid-cols-4"
    >
      <div className="p-5 border-b border-r lg:border-b-0 border-slate-200 dark:border-slate-800">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Studying</p>
        <p
          data-testid="score-study"
          className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums"
        >
          {summary.studyCompleted}/{summary.studyTotal}
        </p>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{studySubtext}</p>
      </div>

      <div className="p-5 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Five Prayers</p>
        <p
          data-testid="score-prayers"
          className="mt-1.5 font-mono text-2xl font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums"
        >
          {summary.prayersCompleted}/5
        </p>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{prayersSubtext}</p>
      </div>

      <div className="p-5 border-r border-slate-200 dark:border-slate-800">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Activity &amp; Video</p>
        <p
          data-testid="score-habits"
          className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums"
        >
          {summary.habitsCompleted}/2
        </p>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 truncate" title={habitsSubtext}>
          {habitsSubtext}
        </p>
      </div>

      <div className="p-5">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Overall Score</p>
        <div className="mt-1.5 flex items-baseline gap-2.5">
          <p
            data-testid="score-overall"
            className="font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums"
          >
            {summary.overallScore}%
          </p>
          {prayerStreak > 0 && (
            <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium tabular-nums">
              {prayerStreak}d prayer streak
            </span>
          )}
        </div>
        <div className="mt-2 h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-emerald-700 dark:bg-emerald-500 transition-transform duration-200 origin-left"
            style={{ transform: `scaleX(${Math.max(0.02, summary.overallScore / 100)})` }}
          />
        </div>
      </div>
    </section>
  );
}
