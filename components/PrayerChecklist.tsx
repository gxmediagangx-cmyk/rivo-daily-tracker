'use client';

import React from 'react';
import { PRAYER_LIST, type PrayerKey, type PrayersMap } from '@/lib/daily-tracker';

interface PrayerChecklistProps {
  prayers: PrayersMap;
  onTogglePrayer: (key: PrayerKey) => void;
}

export function PrayerChecklist({ prayers, onTogglePrayer }: PrayerChecklistProps) {
  const completedCount = PRAYER_LIST.reduce(
    (acc, p) => (prayers[p.key] ? acc + 1 : acc),
    0
  );

  return (
    <section
      aria-labelledby="prayers-heading"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6"
    >
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <h2 id="prayers-heading" className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Five Daily Prayers
          </h2>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            Fixed Muslim Salah checklist — top priority every day.
          </p>
        </div>
        <span
          className={`font-mono text-sm font-semibold tabular-nums shrink-0 ${
            completedCount === 5
              ? 'text-emerald-700 dark:text-emerald-400'
              : 'text-slate-700 dark:text-slate-300'
          }`}
        >
          {completedCount}/5 prayed
        </span>
      </div>

      <ul className="mt-5 divide-y divide-slate-100 dark:divide-slate-800" aria-label="Five daily prayers">
        {PRAYER_LIST.map((prayer) => {
          const checked = Boolean(prayers[prayer.key]);
          return (
            <li key={prayer.key}>
              <label
                className={`flex items-center justify-between gap-4 py-3.5 px-3 -mx-3 rounded-lg cursor-pointer transition-colors ${
                  checked
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/40'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onTogglePrayer(prayer.key)}
                    aria-label={`${prayer.name} prayer`}
                    className="w-5 h-5 rounded border-slate-300 dark:border-slate-600 text-emerald-700 accent-emerald-700 dark:accent-emerald-500 focus:ring-emerald-700 cursor-pointer shrink-0"
                  />
                  <div className="min-w-0">
                    <span
                      className={`block text-sm font-medium ${
                        checked
                          ? 'text-emerald-900 dark:text-emerald-200'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {prayer.name}
                    </span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400">
                      {prayer.subtitle}
                    </span>
                  </div>
                </div>
                <span
                  lang="ar"
                  dir="rtl"
                  className={`text-base font-medium shrink-0 ${
                    checked
                      ? 'text-emerald-800 dark:text-emerald-300'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {prayer.arabic}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
