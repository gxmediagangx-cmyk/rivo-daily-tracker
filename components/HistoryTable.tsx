'use client';

import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Download, Search, Trash2 } from 'lucide-react';
import { PRAYER_LIST, type DailyRecord } from '@/lib/daily-tracker';

interface HistoryTableProps {
  records: DailyRecord[];
  onDeleteRecord: (id: string) => void;
}

export function HistoryTable({ records, onDeleteRecord }: HistoryTableProps) {
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sorted = [...records].sort((a, b) => {
      if (a.dateKey !== b.dateKey) return b.dateKey.localeCompare(a.dateKey);
      return b.archivedAtMs - a.archivedAtMs;
    });
    if (!q) return sorted;
    return sorted.filter(
      (r) =>
        r.dayLabel.toLowerCase().includes(q) ||
        r.dateKey.includes(q) ||
        r.dayNote.toLowerCase().includes(q) ||
        r.physicalNote.toLowerCase().includes(q) ||
        r.videoNote.toLowerCase().includes(q)
    );
  }, [records, search]);

  const handleExportCsv = () => {
    const headers = [
      'Date',
      'Day Label',
      'Study Completed',
      'Study Total',
      'Prayers Completed',
      'Physical Activity',
      'Review Video',
      'Overall Score %',
      'Note',
    ];
    const rows = filtered.map((r) => [
      r.dateKey,
      `"${r.dayLabel.replace(/"/g, '""')}"`,
      r.studyCompleted,
      r.studyTotal,
      r.prayersCompleted,
      r.physicalDone ? 'Yes' : 'No',
      r.videoDone ? 'Yes' : 'No',
      r.overallScore,
      `"${r.dayNote.replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ruvo-daily-records.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      aria-labelledby="history-heading"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="history-heading" className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Saved Daily Records
          </h2>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            Every day saved when you pressed Start New Day.
          </p>
        </div>
        {records.length > 0 && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        )}
      </div>

      {/* Search Bar */}
      <div className="mt-4 relative">
        <Search
          className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <label htmlFor="history-search" className="sr-only">
          Search saved records
        </label>
        <input
          id="history-search"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by date or reflection note..."
          className="w-full pl-10 pr-4 py-2 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 dark:focus:border-emerald-500"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="mt-6 py-10 border border-dashed border-slate-200 dark:border-slate-700 rounded-lg text-center px-4">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {records.length === 0 ? 'No saved records yet' : 'No matching records'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {records.length === 0
              ? 'Complete your day and press Start New Day to archive your first real record.'
              : 'Try clearing your search filter.'}
          </p>
        </div>
      ) : (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-4">Day</th>
                <th className="py-2.5 px-3 text-right">Study</th>
                <th className="py-2.5 px-3 text-right">Prayers</th>
                <th className="py-2.5 px-3 text-center">Activity</th>
                <th className="py-2.5 px-3 text-center">Video</th>
                <th className="py-2.5 px-3 text-right">Score</th>
                <th className="py-2.5 pl-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {filtered.map((rec) => {
                const isExpanded = expandedId === rec.id;
                return (
                  <React.Fragment key={rec.id}>
                    <tr className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="py-3 pr-4">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {rec.dayLabel}
                        </div>
                        <div className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {rec.dateKey}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                        {rec.studyCompleted}/{rec.studyTotal}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-medium">
                        {rec.prayersCompleted}/5
                      </td>
                      <td className="py-3 px-3 text-center text-xs font-medium">
                        {rec.physicalDone ? (
                          <span className="text-emerald-700 dark:text-emerald-400">Done</span>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-500">Skipped</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center text-xs font-medium">
                        {rec.videoDone ? (
                          <span className="text-emerald-700 dark:text-emerald-400">Done</span>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-500">Skipped</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {rec.overallScore}%
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setExpandedId(isExpanded ? null : rec.id)}
                            aria-expanded={isExpanded}
                            aria-label={`Inspect details for ${rec.dayLabel}`}
                            className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md"
                          >
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteRecord(rec.id)}
                            aria-label={`Delete record for ${rec.dayLabel}`}
                            className="p-2 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-md"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="bg-slate-50/70 dark:bg-slate-800/40">
                        <td colSpan={7} className="px-4 py-4 text-xs text-slate-700 dark:text-slate-300 space-y-3">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <p className="font-semibold text-slate-900 dark:text-slate-100">Study Tasks</p>
                              {rec.studyTasks.length === 0 ? (
                                <p className="mt-1 text-slate-500 dark:text-slate-400">No study items logged.</p>
                              ) : (
                                <ul className="mt-1 space-y-1">
                                  {rec.studyTasks.map((t) => (
                                    <li
                                      key={t.id}
                                      className={
                                        t.completed
                                          ? 'text-slate-700 dark:text-slate-200'
                                          : 'text-slate-400 dark:text-slate-500'
                                      }
                                    >
                                      {t.completed ? '✓' : '○'} {t.title}
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                            <div>
                              <p className="font-semibold text-slate-900 dark:text-slate-100">Prayers &amp; Notes</p>
                              <p className="mt-1 text-slate-700 dark:text-slate-300">
                                {PRAYER_LIST.map(
                                  (p) => `${p.name} ${rec.prayers[p.key] ? '✓' : '—'}`
                                ).join(' · ')}
                              </p>
                              {rec.physicalNote && (
                                <p className="mt-1.5 text-slate-600 dark:text-slate-400">
                                  Activity: {rec.physicalNote}
                                </p>
                              )}
                              {rec.videoNote && (
                                <p className="mt-1 text-slate-600 dark:text-slate-400">
                                  Review video: {rec.videoNote}
                                </p>
                              )}
                              {rec.dayNote && (
                                <p className="mt-1 text-slate-600 dark:text-slate-400">
                                  Reflection: {rec.dayNote}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
