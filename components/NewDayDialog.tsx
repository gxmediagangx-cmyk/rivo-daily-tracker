'use client';

import React, { useState } from 'react';
import { LIMITS, type DailyState, type DaySummary } from '@/lib/daily-tracker';

interface NewDayDialogProps {
  open: boolean;
  currentState: DailyState;
  summary: DaySummary;
  onClose: () => void;
  onConfirm: (options: {
    overrideDayLabel: string;
    carryOverUnfinishedStudy: boolean;
  }) => Promise<void> | void;
}

function NewDayDialogContent({
  currentState,
  summary,
  onClose,
  onConfirm,
}: Omit<NewDayDialogProps, 'open'>) {
  const [dayLabel, setDayLabel] = useState(currentState.dayLabel);
  const [carryOver, setCarryOver] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const unfinishedCount = currentState.studyTasks.filter((t) => !t.completed).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onConfirm({
        overrideDayLabel: dayLabel.trim() || currentState.dayLabel,
        carryOverUnfinishedStudy: carryOver,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-day-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
    >
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-xl">
        <h2 id="new-day-title" className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          Save Today &amp; Start New Day
        </h2>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          Your day never resets automatically. Confirm below to archive this record onto your progress graph and reset all checklists.
        </p>

        <div className="mt-4 p-4 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Record to be saved</p>
          <p className="mt-1 font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {summary.summaryText}
          </p>
          <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400 font-medium tabular-nums">
            Overall score: {summary.overallScore}%
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="archive-day-label"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Day label
            </label>
            <input
              id="archive-day-label"
              type="text"
              value={dayLabel}
              onChange={(e) => setDayLabel(e.target.value)}
              maxLength={LIMITS.MAX_DAY_LABEL_LEN}
              className="mt-1.5 w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 dark:focus:border-emerald-500"
            />
          </div>

          {unfinishedCount > 0 && (
            <label className="flex items-start gap-3 cursor-pointer py-1">
              <input
                type="checkbox"
                checked={carryOver}
                onChange={(e) => setCarryOver(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-emerald-700 accent-emerald-700 dark:accent-emerald-500"
              />
              <span className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                Carry over {unfinishedCount} unfinished study{' '}
                {unfinishedCount === 1 ? 'task' : 'tasks'} into the new day
              </span>
            </label>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 rounded-lg transition-colors"
            >
              {submitting ? 'Saving...' : 'Save & Start New Day'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function NewDayDialog({ open, ...props }: NewDayDialogProps) {
  if (!open) return null;
  return <NewDayDialogContent key={props.currentState.dayLabel} {...props} />;
}
