export type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface PrayerDefinition {
  key: PrayerKey;
  name: string;
  arabic: string;
  subtitle: string;
}

export const PRAYER_LIST: readonly PrayerDefinition[] = [
  { key: 'fajr', name: 'Fajr', arabic: 'الفجر', subtitle: 'Dawn prayer' },
  { key: 'dhuhr', name: 'Dhuhr', arabic: 'الظهر', subtitle: 'Midday prayer' },
  { key: 'asr', name: 'Asr', arabic: 'العصر', subtitle: 'Afternoon prayer' },
  { key: 'maghrib', name: 'Maghrib', arabic: 'المغرب', subtitle: 'Sunset prayer' },
  { key: 'isha', name: 'Isha', arabic: 'العشاء', subtitle: 'Night prayer' },
] as const;

export type PrayersMap = Record<PrayerKey, boolean>;

export interface StudyTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface HabitEntry {
  completed: boolean;
  note: string;
}

export interface DailyState {
  dayLabel: string;
  dateKey: string;
  studyTasks: StudyTask[];
  prayers: PrayersMap;
  physicalActivity: HabitEntry;
  reviewVideo: HabitEntry;
  dayNote: string;
}

export interface DailyRecord {
  id: string;
  dayLabel: string;
  dateKey: string;
  studyCompleted: number;
  studyTotal: number;
  prayersCompleted: number;
  prayersTotal: number;
  physicalDone: boolean;
  videoDone: boolean;
  overallScore: number;
  studyTasks: StudyTask[];
  prayers: PrayersMap;
  physicalNote: string;
  videoNote: string;
  dayNote: string;
  archivedAtMs: number;
}

export interface DaySummary {
  studyCompleted: number;
  studyTotal: number;
  studyPct: number;
  prayersCompleted: number;
  prayersTotal: number;
  prayersPct: number;
  habitsCompleted: number;
  habitsTotal: number;
  physicalDone: boolean;
  videoDone: boolean;
  overallScore: number;
  summaryText: string;
}

export interface TrendAnalysis {
  totalDays: number;
  averageScore: number;
  averagePrayers: number;
  averageStudyRate: number;
  currentPrayerStreak: number;
  bestDay: DailyRecord | null;
  trendDelta: number;
  trendLabel: string;
}

// Blueprint-synchronized volumetric limits
export const LIMITS = {
  MAX_STUDY_TASKS: 50,
  MAX_TASK_ID_LEN: 64,
  MAX_TASK_TITLE_LEN: 200,
  MAX_NOTE_LEN: 200,
  MAX_DAY_NOTE_LEN: 500,
  MAX_DAY_LABEL_LEN: 64,
  DATE_KEY_REGEX: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  RECORD_ID_REGEX: /^[a-zA-Z0-9_\-]+$/,
} as const;

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatHumanDayLabel(date: Date = new Date()): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function createEmptyPrayers(): PrayersMap {
  return {
    fajr: false,
    dhuhr: false,
    asr: false,
    maghrib: false,
    isha: false,
  };
}

export function createInitialDailyState(now: Date = new Date()): DailyState {
  return {
    dayLabel: formatHumanDayLabel(now),
    dateKey: getLocalDateKey(now),
    studyTasks: [],
    prayers: createEmptyPrayers(),
    physicalActivity: { completed: false, note: '' },
    reviewVideo: { completed: false, note: '' },
    dayNote: '',
  };
}

export function createHydrationSafeState(): DailyState {
  return {
    dayLabel: 'Today',
    dateKey: '1970-01-01',
    studyTasks: [],
    prayers: createEmptyPrayers(),
    physicalActivity: { completed: false, note: '' },
    reviewVideo: { completed: false, note: '' },
    dayNote: '',
  };
}

export function sanitizeText(value: string, maxLength: number): string {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

export function sanitizeNote(value: string, maxLength: number): string {
  return String(value ?? '').slice(0, maxLength);
}

export function sanitizeStudyTasks(tasks: StudyTask[]): StudyTask[] {
  return tasks
    .slice(0, LIMITS.MAX_STUDY_TASKS)
    .map((task, idx) => {
      const cleanTitle = sanitizeText(task.title, LIMITS.MAX_TASK_TITLE_LEN);
      const cleanId =
        String(task.id || `task-${idx}`)
          .replace(/[^a-zA-Z0-9_\-]/g, '')
          .slice(0, LIMITS.MAX_TASK_ID_LEN) || `task-${idx}`;
      return {
        id: cleanId,
        title: cleanTitle || 'Untitled study item',
        completed: Boolean(task.completed),
      };
    });
}

export function sanitizeDailyState(state: DailyState, fallbackDate: Date = new Date()): DailyState {
  const dateKey = LIMITS.DATE_KEY_REGEX.test(state.dateKey)
    ? state.dateKey
    : getLocalDateKey(fallbackDate);
  const dayLabel = sanitizeText(state.dayLabel, LIMITS.MAX_DAY_LABEL_LEN) || formatHumanDayLabel(fallbackDate);

  return {
    dayLabel,
    dateKey,
    studyTasks: sanitizeStudyTasks(Array.isArray(state.studyTasks) ? state.studyTasks : []),
    prayers: {
      fajr: Boolean(state.prayers?.fajr),
      dhuhr: Boolean(state.prayers?.dhuhr),
      asr: Boolean(state.prayers?.asr),
      maghrib: Boolean(state.prayers?.maghrib),
      isha: Boolean(state.prayers?.isha),
    },
    physicalActivity: {
      completed: Boolean(state.physicalActivity?.completed),
      note: sanitizeNote(state.physicalActivity?.note ?? '', LIMITS.MAX_NOTE_LEN),
    },
    reviewVideo: {
      completed: Boolean(state.reviewVideo?.completed),
      note: sanitizeNote(state.reviewVideo?.note ?? '', LIMITS.MAX_NOTE_LEN),
    },
    dayNote: sanitizeNote(state.dayNote ?? '', LIMITS.MAX_DAY_NOTE_LEN),
  };
}

export function computeDaySummary(state: DailyState): DaySummary {
  const studyTotal = state.studyTasks.length;
  const studyCompleted = state.studyTasks.filter((t) => t.completed).length;
  const studyPct = studyTotal > 0 ? Math.round((studyCompleted / studyTotal) * 100) : 0;

  const prayersTotal = 5;
  const prayersCompleted = PRAYER_LIST.reduce(
    (acc, p) => (state.prayers[p.key] ? acc + 1 : acc),
    0
  );
  const prayersPct = Math.round((prayersCompleted / prayersTotal) * 100);

  const physicalDone = Boolean(state.physicalActivity.completed);
  const videoDone = Boolean(state.reviewVideo.completed);
  const habitsCompleted = (physicalDone ? 1 : 0) + (videoDone ? 1 : 0);
  const habitsTotal = 2;

  // Transparent weighted daily score:
  // With study tasks: 40% Prayers + 40% Study + 10% Physical + 10% Review Video
  // Without study tasks yet: 60% Prayers + 20% Physical + 20% Review Video
  let overallScore: number;
  if (studyTotal > 0) {
    const weighted =
      (prayersCompleted / prayersTotal) * 40 +
      (studyCompleted / studyTotal) * 40 +
      (physicalDone ? 10 : 0) +
      (videoDone ? 10 : 0);
    overallScore = Math.round(weighted);
  } else {
    const weighted =
      (prayersCompleted / prayersTotal) * 60 +
      (physicalDone ? 20 : 0) +
      (videoDone ? 20 : 0);
    overallScore = Math.round(weighted);
  }

  const summaryText = `${studyCompleted}/${studyTotal} Study · ${prayersCompleted}/5 Prayers · ${habitsCompleted}/2 Activity & Video`;

  return {
    studyCompleted,
    studyTotal,
    studyPct,
    prayersCompleted,
    prayersTotal,
    prayersPct,
    habitsCompleted,
    habitsTotal,
    physicalDone,
    videoDone,
    overallScore,
    summaryText,
  };
}

export interface ArchiveOptions {
  recordId?: string;
  overrideDayLabel?: string;
  carryOverUnfinishedStudy?: boolean;
  now?: Date;
}

export function archiveAndResetDay(
  currentState: DailyState,
  options: ArchiveOptions = {}
): { archivedRecord: DailyRecord; nextDayState: DailyState } {
  const now = options.now ?? new Date();
  const cleanState = sanitizeDailyState(currentState, now);
  const summary = computeDaySummary(cleanState);

  const dayLabel = options.overrideDayLabel
    ? sanitizeText(options.overrideDayLabel, LIMITS.MAX_DAY_LABEL_LEN) || cleanState.dayLabel
    : cleanState.dayLabel;

  const rawId = options.recordId ?? `rec_${cleanState.dateKey}_${now.getTime()}`;
  const safeId = rawId.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128) || `rec_${now.getTime()}`;

  const archivedRecord: DailyRecord = {
    id: safeId,
    dayLabel,
    dateKey: cleanState.dateKey,
    studyCompleted: summary.studyCompleted,
    studyTotal: summary.studyTotal,
    prayersCompleted: summary.prayersCompleted,
    prayersTotal: 5,
    physicalDone: summary.physicalDone,
    videoDone: summary.videoDone,
    overallScore: summary.overallScore,
    studyTasks: cleanState.studyTasks,
    prayers: { ...cleanState.prayers },
    physicalNote: cleanState.physicalActivity.note.trim(),
    videoNote: cleanState.reviewVideo.note.trim(),
    dayNote: cleanState.dayNote.trim(),
    archivedAtMs: now.getTime(),
  };

  const carriedTasks: StudyTask[] = options.carryOverUnfinishedStudy
    ? cleanState.studyTasks
        .filter((t) => !t.completed)
        .map((t, idx) => ({
          id: `carry_${now.getTime()}_${idx}`,
          title: t.title,
          completed: false,
        }))
    : [];

  const nextDayState: DailyState = {
    dayLabel: formatHumanDayLabel(now),
    dateKey: getLocalDateKey(now),
    studyTasks: carriedTasks,
    prayers: createEmptyPrayers(),
    physicalActivity: { completed: false, note: '' },
    reviewVideo: { completed: false, note: '' },
    dayNote: '',
  };

  return { archivedRecord, nextDayState };
}

export function computeTrendAnalysis(records: DailyRecord[]): TrendAnalysis {
  if (records.length === 0) {
    return {
      totalDays: 0,
      averageScore: 0,
      averagePrayers: 0,
      averageStudyRate: 0,
      currentPrayerStreak: 0,
      bestDay: null,
      trendDelta: 0,
      trendLabel: 'Archive your first day to start the curve',
    };
  }

  const ordered = [...records].sort((a, b) => {
    if (a.dateKey !== b.dateKey) return a.dateKey.localeCompare(b.dateKey);
    return a.archivedAtMs - b.archivedAtMs;
  });

  const totalDays = ordered.length;
  const averageScore = Math.round(
    ordered.reduce((sum, r) => sum + r.overallScore, 0) / totalDays
  );
  const averagePrayers = Number(
    (ordered.reduce((sum, r) => sum + r.prayersCompleted, 0) / totalDays).toFixed(1)
  );

  const daysWithStudy = ordered.filter((r) => r.studyTotal > 0);
  const averageStudyRate =
    daysWithStudy.length > 0
      ? Math.round(
          (daysWithStudy.reduce((sum, r) => sum + r.studyCompleted / r.studyTotal, 0) /
            daysWithStudy.length) *
            100
        )
      : 0;

  // Consecutive days from most recent with 5/5 prayers
  let currentPrayerStreak = 0;
  for (let i = ordered.length - 1; i >= 0; i--) {
    if (ordered[i].prayersCompleted === 5) {
      currentPrayerStreak++;
    } else {
      break;
    }
  }

  const bestDay = ordered.reduce((best, r) =>
    r.overallScore >= best.overallScore ? r : best
  );

  // Compare recent window vs earlier window to motivate upward curve
  let trendDelta = 0;
  if (ordered.length >= 2) {
    const split = Math.max(1, Math.floor(ordered.length / 2));
    const earlier = ordered.slice(0, ordered.length - split);
    const recent = ordered.slice(ordered.length - split);
    const earlierAvg = earlier.reduce((s, r) => s + r.overallScore, 0) / earlier.length;
    const recentAvg = recent.reduce((s, r) => s + r.overallScore, 0) / recent.length;
    trendDelta = Math.round(recentAvg - earlierAvg);
  }

  let trendLabel = 'Steady pace';
  if (ordered.length === 1) {
    trendLabel = 'Baseline recorded';
  } else if (trendDelta >= 5) {
    trendLabel = `Upward curve (+${trendDelta}% vs earlier)`;
  } else if (trendDelta > 0) {
    trendLabel = `Climbing (+${trendDelta}%)`;
  } else if (trendDelta <= -5) {
    trendLabel = `Dip of ${Math.abs(trendDelta)}% — time to bounce back`;
  } else if (trendDelta < 0) {
    trendLabel = `Slight dip (${trendDelta}%)`;
  }

  return {
    totalDays,
    averageScore,
    averagePrayers,
    averageStudyRate,
    currentPrayerStreak,
    bestDay,
    trendDelta,
    trendLabel,
  };
}
