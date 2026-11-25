'use client';

import {
  createInitialDailyState,
  sanitizeDailyState,
  type DailyRecord,
  type DailyState,
} from './daily-tracker';

const STORAGE_STATE_KEY = 'mizan_daily_state_v2';
const STORAGE_RECORDS_KEY = 'mizan_daily_records_v2';

export function loadLocalState(): DailyState {
  if (typeof window === 'undefined') {
    return createInitialDailyState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_STATE_KEY);
    if (!raw) {
      return createInitialDailyState();
    }
    const parsed = JSON.parse(raw) as DailyState;
    return sanitizeDailyState(parsed);
  } catch {
    return createInitialDailyState();
  }
}

export function saveLocalState(state: DailyState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_STATE_KEY, JSON.stringify(sanitizeDailyState(state)));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadLocalRecords(): DailyRecord[] {
  if (typeof window === 'undefined') {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_RECORDS_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as (DailyRecord & { isSample?: boolean })[]).filter((r) => !r.isSample);
  } catch {
    return [];
  }
}

export function saveLocalRecords(records: DailyRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_RECORDS_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearLocalPhoneCopy(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_STATE_KEY);
    window.localStorage.removeItem(STORAGE_RECORDS_KEY);
  } catch {
    // Ignore storage errors gracefully
  }
}

