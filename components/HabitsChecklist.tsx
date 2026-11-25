'use client';

import React from 'react';
import { LIMITS, type HabitEntry } from '@/lib/daily-tracker';

interface HabitsChecklistProps {
  physicalActivity: HabitEntry;
  reviewVideo: HabitEntry;
  dayNote: string;
  onTogglePhysical: () => void;
  onChangePhysicalNote: (note: string) => void;
  onToggleVideo: () => void;
  onChangeVideoNote: (note: string) => void;
  onChangeDayNote: (note: string) => void;
}

export function HabitsChecklist({
  physicalActivity,
  reviewVideo,
  dayNote,
  onTogglePhysical,
  onChangePhysicalNote,
  onToggleVideo,
  onChangeVideoNote,
  onChangeDayNote,
}: HabitsChecklistProps) {
  return (
    <section
      aria-labelledby="habits-heading"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6"
    >
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <h2 id="habits-heading" className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Physical Activity &amp; Daily Review Video
          </h2>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            Check off your movement and end-of-day video reflection.
          </p>
        </div>
        <span className="font-mono text-sm font-medium text-slate-700 dark:text-slate-300 tabular-nums shrink-0">
          {(physicalActivity.completed ? 1 : 0) + (reviewVideo.completed ? 1 : 0)}/2 done
        </span>
      </div>

      <div className="mt-5 space-y-5">
        {/* Physical Activity */}
        <div className="pb-5 border-b border-slate-100 dark:border-slate-800">
          <label className="flex items-start gap-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={physicalActivity.completed}
              onChange={onTogglePhysical}
              aria-label="Did physical activity today"
              className="mt-0.5 w-5 h-5 rounded border-slate-300 dark:border-slate-600 text-emerald-700 accent-emerald-700 dark:accent-emerald-500 focus:ring-emerald-700 cursor-pointer shrink-0"
            />
            <div className="flex-1 min-w-0">
              <span className="block text-sm font-medium text-slate-900 dark:text-slate-100">
                Physical activity today
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                Did you exercise, walk, stretch, or train today?
              </span>
            </div>
          </label>
          <div className="mt-3 pl-8">
            <label htmlFor="physical-note" className="sr-only">
              Physical activity note
            </label>
            <input
              id="physical-note"
              type="text"
              value={physicalActivity.note}
              onChange={(e) => onChangePhysicalNote(e.target.value)}
              maxLength={LIMITS.MAX_NOTE_LEN}
              placeholder="Optional note (e.g., 30 min run, gym session)"
              className="w-full px-3 py-2 text-xs sm:text-sm text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 dark:focus:border-emerald-500"
            />
          </div>
        </div>

        {/* Review Video */}
        <div className="pb-5 border-b border-slate-100 dark:border-slate-800">
          <label className="flex items-start gap-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={reviewVideo.completed}
              onChange={onToggleVideo}
              aria-label="Recorded daily review video"
              className="mt-0.5 w-5 h-5 rounded border-slate-300 dark:border-slate-600 text-emerald-700 accent-emerald-700 dark:accent-emerald-500 focus:ring-emerald-700 cursor-pointer shrink-0"
            />
            <div className="flex-1 min-w-0">
              <span className="block text-sm font-medium text-slate-900 dark:text-slate-100">
                Daily review video
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                Did you record or review your end-of-day reflection video?
              </span>
            </div>
          </label>
          <div className="mt-3 pl-8">
            <label htmlFor="video-note" className="sr-only">
              Daily review video note
            </label>
            <input
              id="video-note"
              type="text"
              value={reviewVideo.note}
              onChange={(e) => onChangeVideoNote(e.target.value)}
              maxLength={LIMITS.MAX_NOTE_LEN}
              placeholder="Optional note (e.g., 3-min recap on camera)"
              className="w-full px-3 py-2 text-xs sm:text-sm text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 dark:focus:border-emerald-500"
            />
          </div>
        </div>

        {/* Daily Reflection Note */}
        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="daily-reflection-note"
              className="block text-sm font-medium text-slate-900 dark:text-slate-100"
            >
              End-of-day note
            </label>
            <span className="font-mono text-xs text-slate-400 dark:text-slate-500 tabular-nums">
              {dayNote.length}/{LIMITS.MAX_DAY_NOTE_LEN}
            </span>
          </div>
          <textarea
            id="daily-reflection-note"
            rows={2}
            value={dayNote}
            onChange={(e) => onChangeDayNote(e.target.value)}
            maxLength={LIMITS.MAX_DAY_NOTE_LEN}
            placeholder="Capture a quick win or reminder for tomorrow before resetting..."
            className="mt-2 w-full px-3 py-2 text-sm text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 dark:focus:border-emerald-500 resize-y"
          />
        </div>
      </div>
    </section>
  );
}
