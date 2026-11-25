'use client';

import React from 'react';
import Image from 'next/image';
import type { User } from 'firebase/auth';
import { Cloud, LogOut } from 'lucide-react';

export type ActiveTab = 'today' | 'progress' | 'history';

interface TopNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  user: User | null;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function TopNav({
  activeTab,
  onSelectTab,
  user,
  authLoading,
  onSignIn,
  onSignOut,
}: TopNavProps) {
  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'today', label: 'Today' },
    { id: 'progress', label: 'Progress' },
    { id: 'history', label: 'History' },
  ];

  return (
    <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-8">
        {/* Zone 1: Single-line brand mark + wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('today');
          }}
          className="inline-flex items-center gap-1.5 sm:gap-2.5 font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700 rounded"
        >
          <Image
            src="/assets/aistudio/image_f264af13.png"
            alt="Ruvo app icon"
            width={28}
            height={28}
            referrerPolicy="no-referrer"
            className="w-6 h-6 sm:w-7 sm:h-7 rounded-md sm:rounded-lg shrink-0"
          />
          <span>Ruvo</span>
        </a>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav aria-label="Primary navigation" className="flex items-center gap-2.5 sm:gap-6">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`py-2 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700 ${
                  isActive
                    ? 'border-emerald-700 dark:border-emerald-400 text-slate-900 dark:text-slate-100'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action (Sign in to Sync / Account) */}
        <div className="flex items-center shrink-0">
          {authLoading ? (
            <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
              Checking...
            </span>
          ) : user ? (
            <button
              type="button"
              onClick={onSignOut}
              aria-label={`Sign out ${user.email ?? 'account'}`}
              title={`Synced across devices as ${user.email ?? user.displayName ?? 'Google account'} — click to sign out`}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              <span className="max-w-[80px] sm:max-w-[180px] truncate">
                {user.displayName || user.email || 'Synced'}
              </span>
              <LogOut className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              title="Sign in with Google to save and sync your data across devices"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              <Cloud className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
              <span>Sign in to Sync</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
