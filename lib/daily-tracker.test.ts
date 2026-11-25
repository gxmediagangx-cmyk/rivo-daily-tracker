import test from 'node:test';
import assert from 'node:assert/strict';
import {
  archiveAndResetDay,
  computeDaySummary,
  computeTrendAnalysis,
  createInitialDailyState,
  LIMITS,
  sanitizeDailyState,
  type DailyRecord,
} from './daily-tracker';

test('createInitialDailyState starts clean with zero dummy items', () => {
  const state = createInitialDailyState(new Date('2026-11-24T12:00:00'));
  const summary = computeDaySummary(state);
  assert.equal(state.studyTasks.length, 0);
  assert.equal(summary.studyCompleted, 0);
  assert.equal(summary.studyTotal, 0);
  assert.equal(summary.prayersCompleted, 0);
  assert.equal(summary.habitsCompleted, 0);
  assert.equal(summary.overallScore, 0);
});

test('computeDaySummary calculates study, prayers, habits, and weighted overall score', () => {
  const state = createInitialDailyState(new Date('2026-11-24T12:00:00'));
  state.studyTasks = [
    { id: '1', title: 'Read Fiqh notes', completed: true },
    { id: '2', title: 'Solve 10 physics problems', completed: true },
    { id: '3', title: 'Review flashcards', completed: false },
  ];
  state.prayers = {
    fajr: true,
    dhuhr: true,
    asr: true,
    maghrib: true,
    isha: true,
  };
  state.physicalActivity = { completed: true, note: 'Running' };
  state.reviewVideo = { completed: true, note: 'Done' };

  const summary = computeDaySummary(state);
  assert.equal(summary.studyCompleted, 2);
  assert.equal(summary.studyTotal, 3);
  assert.equal(summary.studyPct, 67);
  assert.equal(summary.prayersCompleted, 5);
  assert.equal(summary.prayersTotal, 5);
  assert.equal(summary.habitsCompleted, 2);
  // 40 (prayers) + (2/3)*40 (26.67) + 10 (physical) + 10 (video) = 86.67 -> 87
  assert.equal(summary.overallScore, 87);
  assert.equal(summary.summaryText, '2/3 Study · 5/5 Prayers · 2/2 Activity & Video');
});

test('computeDaySummary handles zero study tasks cleanly without NaN', () => {
  const state = createInitialDailyState(new Date('2026-11-24T12:00:00'));
  state.prayers.fajr = true;
  state.prayers.dhuhr = true;
  state.prayers.asr = true;
  state.prayers.maghrib = true;
  state.prayers.isha = true;

  const summary = computeDaySummary(state);
  assert.equal(summary.studyTotal, 0);
  assert.equal(summary.studyPct, 0);
  assert.equal(summary.overallScore, 60);
});

test('archiveAndResetDay archives current scores and resets cleanly', () => {
  const state = createInitialDailyState(new Date('2026-11-24T22:00:00'));
  state.studyTasks = [
    { id: 's1', title: 'Completed topic', completed: true },
    { id: 's2', title: 'Unfinished topic', completed: false },
  ];
  state.prayers.fajr = true;
  state.physicalActivity = { completed: true, note: 'Pushups' };

  const { archivedRecord, nextDayState } = archiveAndResetDay(state, {
    carryOverUnfinishedStudy: false,
    now: new Date('2026-11-25T02:30:00'),
  });

  assert.equal(archivedRecord.studyCompleted, 1);
  assert.equal(archivedRecord.studyTotal, 2);
  assert.equal(archivedRecord.prayersCompleted, 1);
  assert.equal(archivedRecord.physicalDone, true);
  assert.equal(archivedRecord.videoDone, false);

  assert.equal(nextDayState.studyTasks.length, 0);
  assert.equal(nextDayState.prayers.fajr, false);
  assert.equal(nextDayState.physicalActivity.completed, false);
  assert.equal(nextDayState.reviewVideo.completed, false);
  assert.equal(nextDayState.dateKey, '2026-11-25');
});

test('archiveAndResetDay carries over unfinished study tasks when requested', () => {
  const state = createInitialDailyState(new Date('2026-11-24T22:00:00'));
  state.studyTasks = [
    { id: 's1', title: 'Finished', completed: true },
    { id: 's2', title: 'Still pending', completed: false },
  ];

  const { nextDayState } = archiveAndResetDay(state, {
    carryOverUnfinishedStudy: true,
    now: new Date('2026-11-25T01:00:00'),
  });

  assert.equal(nextDayState.studyTasks.length, 1);
  assert.equal(nextDayState.studyTasks[0].title, 'Still pending');
  assert.equal(nextDayState.studyTasks[0].completed, false);
});

test('sanitizeDailyState enforces blueprint volumetric limits', () => {
  const oversizedTasks = Array.from({ length: 65 }, (_, i) => ({
    id: `id-${i}`,
    title: 'A'.repeat(250),
    completed: false,
  }));
  const state = createInitialDailyState(new Date('2026-11-24T12:00:00'));
  state.studyTasks = oversizedTasks;
  state.dayNote = 'N'.repeat(700);
  state.physicalActivity.note = 'P'.repeat(300);

  const sanitized = sanitizeDailyState(state);
  assert.equal(sanitized.studyTasks.length, LIMITS.MAX_STUDY_TASKS);
  assert.equal(sanitized.studyTasks[0].title.length, LIMITS.MAX_TASK_TITLE_LEN);
  assert.equal(sanitized.dayNote.length, LIMITS.MAX_DAY_NOTE_LEN);
  assert.equal(sanitized.physicalActivity.note.length, LIMITS.MAX_NOTE_LEN);
});

test('computeTrendAnalysis detects upward curve and 5/5 prayer streak', () => {
  const base: Omit<DailyRecord, 'id' | 'dateKey' | 'dayLabel' | 'overallScore' | 'prayersCompleted' | 'archivedAtMs'> = {
    studyCompleted: 2,
    studyTotal: 3,
    prayersTotal: 5,
    physicalDone: true,
    videoDone: true,
    studyTasks: [],
    prayers: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
    physicalNote: '',
    videoNote: '',
    dayNote: '',
  };

  const records: DailyRecord[] = [
    { ...base, id: '1', dateKey: '2026-11-20', dayLabel: 'Nov 20', prayersCompleted: 4, overallScore: 60, archivedAtMs: 1 },
    { ...base, id: '2', dateKey: '2026-11-21', dayLabel: 'Nov 21', prayersCompleted: 5, overallScore: 70, archivedAtMs: 2 },
    { ...base, id: '3', dateKey: '2026-11-22', dayLabel: 'Nov 22', prayersCompleted: 5, overallScore: 85, archivedAtMs: 3 },
    { ...base, id: '4', dateKey: '2026-11-23', dayLabel: 'Nov 23', prayersCompleted: 5, overallScore: 95, archivedAtMs: 4 },
  ];

  const trend = computeTrendAnalysis(records);
  assert.equal(trend.totalDays, 4);
  assert.equal(trend.currentPrayerStreak, 3);
  assert.equal(trend.bestDay?.id, '4');
  assert.ok(trend.trendDelta > 0);
  assert.match(trend.trendLabel, /Upward curve/);
});
