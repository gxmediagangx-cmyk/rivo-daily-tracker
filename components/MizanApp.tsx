'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import { RotateCcw } from 'lucide-react';
import { auth, googleProvider, testConnection } from '@/lib/firebase';
import {
  archiveDayAtomic,
  deleteArchivedRecord,
  saveDailyState,
  subscribeToDailyState,
  subscribeToRecords,
  upsertUserProfile,
} from '@/lib/firestore-sync';
import {
  archiveAndResetDay,
  computeDaySummary,
  computeTrendAnalysis,
  createHydrationSafeState,
  createInitialDailyState,
  LIMITS,
  sanitizeNote,
  type DailyRecord,
  type DailyState,
  type PrayerKey,
} from '@/lib/daily-tracker';
import {
  clearLocalPhoneCopy,
  loadLocalRecords,
  loadLocalState,
  saveLocalRecords,
  saveLocalState,
} from '@/lib/local-storage';
import { ErrorBoundary } from './ErrorBoundary';
import { HabitsChecklist } from './HabitsChecklist';
import { HistoryTable } from './HistoryTable';
import { NewDayDialog } from './NewDayDialog';
import { PrayerChecklist } from './PrayerChecklist';
import { ProgressChart } from './ProgressChart';
import { OfflineIndicator, PWAInstallButton } from './PWAControls';
import { ScoreStrip } from './ScoreStrip';
import { StudyChecklist } from './StudyChecklist';
import { ThemeToggle } from './ThemeToggle';
import { TopNav, type ActiveTab } from './TopNav';

function MizanWorkspace() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('today');
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [stateExistsInCloud, setStateExistsInCloud] = useState(false);

  const [dailyState, setDailyState] = useState<DailyState>(() => createHydrationSafeState());
  const [records, setRecords] = useState<DailyRecord[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const [newDayOpen, setNewDayOpen] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const noteDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stateExistsRef = useRef(false);

  useEffect(() => {
    stateExistsRef.current = stateExistsInCloud;
  }, [stateExistsInCloud]);

  if (fatalError) {
    throw fatalError;
  }

  // Register Service Worker, test Firestore connection, and hydrate local storage on mount
  useEffect(() => {
    testConnection();
    let removeSwListener: (() => void) | undefined;
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      const hadController = Boolean(navigator.serviceWorker.controller);
      const onControllerChange = () => {
        if (!hadController) return;
        try {
          if (!window.sessionStorage.getItem('mizan_sw_upgraded_v2')) {
            window.sessionStorage.setItem('mizan_sw_upgraded_v2', '1');
            window.location.reload();
          }
        } catch {
          window.location.reload();
        }
      };
      navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
      removeSwListener = () =>
        navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);

      navigator.serviceWorker
        .register('/sw.js', { updateViaCache: 'none' })
        .then((reg) => reg.update().catch(() => undefined))
        .catch(() => {
          // Ignore service worker registration errors in restricted previews
        });
    }
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      setDailyState(loadLocalState());
      setRecords(loadLocalRecords());
      setHydrated(true);
    });
    return () => {
      cancelled = true;
      if (removeSwListener) removeSwListener();
    };
  }, []);

  // Firebase Auth listener + redirect completion
  useEffect(() => {
    getRedirectResult(auth).catch((err) => {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        setSyncError(
          `Firebase blocked sign-in because "${host}" is not in Authorized Domains. Add it in Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else if (code && code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setSyncError(`Sign-in could not be completed (${code}). Your local offline tracker remains active.`);
      }
    });

    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
      if (!nextUser) {
        setStateExistsInCloud(false);
        setDailyState(loadLocalState());
        setRecords(loadLocalRecords());
      }
    });
    return () => unsub();
  }, []);

  // Firestore real-time listeners when authenticated
  useEffect(() => {
    if (!user) return;

    upsertUserProfile(user).catch((err) => {
      setSyncError(err instanceof Error ? err.message : 'Could not update profile.');
    });

    const unsubState = subscribeToDailyState(
      user.uid,
      (cloudState, exists) => {
        setStateExistsInCloud(exists);
        if (exists && cloudState) {
          setDailyState(cloudState);
        } else if (!exists) {
          const initial = createInitialDailyState();
          setDailyState(initial);
          saveDailyState(user.uid, initial, false).catch((err) => {
            setFatalError(err instanceof Error ? err : new Error(String(err)));
          });
        }
      },
      (err) => setFatalError(err)
    );

    const unsubRecords = subscribeToRecords(
      user.uid,
      (cloudRecords) => {
        setRecords(cloudRecords);
      },
      (err) => setFatalError(err)
    );

    return () => {
      unsubState();
      unsubRecords();
    };
  }, [user]);

  const showToast = useCallback((msg: string) => {
    setFeedbackMessage(msg);
  }, []);

  useEffect(() => {
    if (!feedbackMessage) return;
    const timer = setTimeout(() => setFeedbackMessage(null), 5000);
    return () => clearTimeout(timer);
  }, [feedbackMessage]);

  const persistState = useCallback(
    (nextState: DailyState, debounceCloud = false) => {
      setDailyState(nextState);
      if (!user) {
        saveLocalState(nextState);
        return;
      }

      if (noteDebounceRef.current) {
        clearTimeout(noteDebounceRef.current);
      }

      if (debounceCloud) {
        noteDebounceRef.current = setTimeout(() => {
          saveDailyState(user.uid, nextState, stateExistsRef.current).catch((err) => {
            setSyncError(err instanceof Error ? err.message : 'Failed to sync changes.');
          });
        }, 450);
      } else {
        saveDailyState(user.uid, nextState, stateExistsRef.current).catch((err) => {
          setSyncError(err instanceof Error ? err.message : 'Failed to sync changes.');
        });
      }
    },
    [user]
  );

  // Study handlers
  const handleAddTask = (title: string) => {
    const clean = title.trim().slice(0, LIMITS.MAX_TASK_TITLE_LEN);
    if (!clean) return;
    const newTask = {
      id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: clean,
      completed: false,
    };
    persistState({
      ...dailyState,
      studyTasks: [...dailyState.studyTasks, newTask].slice(0, LIMITS.MAX_STUDY_TASKS),
    });
  };

  const handleToggleTask = (id: string) => {
    persistState({
      ...dailyState,
      studyTasks: dailyState.studyTasks.map((t) =>
        t.id === id ? { ...t, completed: !t.completed } : t
      ),
    });
  };

  const handleUpdateTaskTitle = (id: string, title: string) => {
    const clean = title.trim().slice(0, LIMITS.MAX_TASK_TITLE_LEN);
    if (!clean) return;
    persistState({
      ...dailyState,
      studyTasks: dailyState.studyTasks.map((t) =>
        t.id === id ? { ...t, title: clean } : t
      ),
    });
  };

  const handleDeleteTask = (id: string) => {
    persistState({
      ...dailyState,
      studyTasks: dailyState.studyTasks.filter((t) => t.id !== id),
    });
  };

  // Prayer handler
  const handleTogglePrayer = (key: PrayerKey) => {
    persistState({
      ...dailyState,
      prayers: {
        ...dailyState.prayers,
        [key]: !dailyState.prayers[key],
      },
    });
  };

  // Physical activity & review video handlers
  const handleTogglePhysical = () => {
    persistState({
      ...dailyState,
      physicalActivity: {
        ...dailyState.physicalActivity,
        completed: !dailyState.physicalActivity.completed,
      },
    });
  };

  const handleChangePhysicalNote = (note: string) => {
    persistState(
      {
        ...dailyState,
        physicalActivity: {
          ...dailyState.physicalActivity,
          note: sanitizeNote(note, LIMITS.MAX_NOTE_LEN),
        },
      },
      true
    );
  };

  const handleToggleVideo = () => {
    persistState({
      ...dailyState,
      reviewVideo: {
        ...dailyState.reviewVideo,
        completed: !dailyState.reviewVideo.completed,
      },
    });
  };

  const handleChangeVideoNote = (note: string) => {
    persistState(
      {
        ...dailyState,
        reviewVideo: {
          ...dailyState.reviewVideo,
          note: sanitizeNote(note, LIMITS.MAX_NOTE_LEN),
        },
      },
      true
    );
  };

  const handleChangeDayNote = (note: string) => {
    persistState(
      {
        ...dailyState,
        dayNote: sanitizeNote(note, LIMITS.MAX_DAY_NOTE_LEN),
      },
      true
    );
  };

  // Manual New Day archive & reset
  const handleConfirmNewDay = async ({
    overrideDayLabel,
    carryOverUnfinishedStudy,
  }: {
    overrideDayLabel: string;
    carryOverUnfinishedStudy: boolean;
  }) => {
    const { archivedRecord, nextDayState } = archiveAndResetDay(dailyState, {
      overrideDayLabel,
      carryOverUnfinishedStudy,
    });

    if (user) {
      await archiveDayAtomic(
        user.uid,
        archivedRecord,
        nextDayState,
        stateExistsRef.current
      );
      clearLocalPhoneCopy();
      setDailyState(nextDayState);
    } else {
      const nextRecords = [...records, archivedRecord];
      setRecords(nextRecords);
      saveLocalRecords(nextRecords);
      setDailyState(nextDayState);
      saveLocalState(nextDayState);
    }

    setNewDayOpen(false);
    showToast(
      `Saved "${archivedRecord.dayLabel}" (${archivedRecord.overallScore}%) to your progress curve.`
    );
  };

  const handleDeleteRecord = async (recordId: string) => {
    if (user) {
      await deleteArchivedRecord(user.uid, recordId);
    } else {
      const next = records.filter((r) => r.id !== recordId);
      setRecords(next);
      saveLocalRecords(next);
    }
  };

  const handleSignIn = async () => {
    setSyncError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          const redirectCode = (redirectErr as { code?: string })?.code;
          setSyncError(
            `Sign-in could not be completed (${redirectCode ?? 'redirect failed'}). Your local offline tracker remains active.`
          );
          return;
        }
      }
      if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        setSyncError(
          `Firebase blocked sign-in because "${host}" is not in Authorized Domains. Add it in Firebase Console → Authentication → Settings → Authorized domains.`
        );
        return;
      }
      setSyncError(
        `Sign-in could not be completed${code ? ` (${code})` : ''}. Your local offline tracker remains active.`
      );
    }
  };

  const handleSignOut = async () => {
    setSyncError(null);
    await signOut(auth);
  };

  const summary = useMemo(() => computeDaySummary(dailyState), [dailyState]);
  const trend = useMemo(() => computeTrendAnalysis(records), [records]);

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#090D16] transition-colors">
      <TopNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        user={user}
        authLoading={authLoading}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Workspace Header Strip */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {activeTab === 'today'
                ? dailyState.dayLabel
                : activeTab === 'progress'
                ? 'Progress & Trends'
                : 'Daily History'}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              {activeTab === 'today' ? (
                <>
                  Manual daily cycle ·{' '}
                  {user
                    ? `Saved on Firebase (${user.email}) · Local phone copy cleared on New Day`
                    : 'Temporary phone storage · Use Sign in to Sync to save on Firebase instead'}
                </>
              ) : activeTab === 'progress' ? (
                'Track your upward curve across study blocks, five prayers, physical activity, and daily review videos.'
              ) : (
                'Review past scores, expand completed study items, or export your records to CSV.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <ThemeToggle />
            <PWAInstallButton />
            {activeTab === 'today' && (
              <button
                type="button"
                onClick={() => setNewDayOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 dark:focus-visible:outline-emerald-500"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Start New Day</span>
              </button>
            )}
          </div>
        </div>

        {/* Status Feedback / Sync Notices */}
        {feedbackMessage && (
          <div
            role="status"
            className="bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 px-4 py-3 rounded-lg text-sm flex items-center justify-between gap-4"
          >
            <span>{feedbackMessage}</span>
            <button
              type="button"
              onClick={() => setFeedbackMessage(null)}
              className="text-xs font-medium text-emerald-800 dark:text-emerald-300 hover:underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {syncError && (
          <div
            role="alert"
            className="bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 px-4 py-3 rounded-lg text-sm flex items-center justify-between gap-4"
          >
            <span>{syncError}</span>
            <button
              type="button"
              onClick={() => setSyncError(null)}
              className="text-xs font-medium text-amber-900 dark:text-amber-300 hover:underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {!hydrated ? (
          <div className="space-y-6" aria-label="Loading workspace">
            <div className="h-28 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl animate-pulse" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 h-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl animate-pulse" />
              <div className="lg:col-span-5 h-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl animate-pulse" />
            </div>
          </div>
        ) : activeTab === 'today' ? (
          <>
            <ScoreStrip summary={summary} prayerStreak={trend.currentPrayerStreak} />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 space-y-6">
                <StudyChecklist
                  tasks={dailyState.studyTasks}
                  onAddTask={handleAddTask}
                  onToggleTask={handleToggleTask}
                  onUpdateTaskTitle={handleUpdateTaskTitle}
                  onDeleteTask={handleDeleteTask}
                />
                <HabitsChecklist
                  physicalActivity={dailyState.physicalActivity}
                  reviewVideo={dailyState.reviewVideo}
                  dayNote={dailyState.dayNote}
                  onTogglePhysical={handleTogglePhysical}
                  onChangePhysicalNote={handleChangePhysicalNote}
                  onToggleVideo={handleToggleVideo}
                  onChangeVideoNote={handleChangeVideoNote}
                  onChangeDayNote={handleChangeDayNote}
                />
              </div>

              <div className="lg:col-span-5 space-y-6">
                <PrayerChecklist
                  prayers={dailyState.prayers}
                  onTogglePrayer={handleTogglePrayer}
                />
                <ProgressChart
                  records={records}
                  todayState={dailyState}
                  compact
                  onOpenFullProgress={() => setActiveTab('progress')}
                />
              </div>
            </div>
          </>
        ) : activeTab === 'progress' ? (
          <div className="space-y-6">
            <section
              aria-label="Long-term averages"
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl grid grid-cols-2 lg:grid-cols-4"
            >
              <div className="p-5 border-b border-r lg:border-b-0 border-slate-200 dark:border-slate-800">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Days Recorded</p>
                <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {trend.totalDays}
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">Archived daily cycles</p>
              </div>
              <div className="p-5 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Average Score</p>
                <p className="mt-1.5 font-mono text-2xl font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {trend.averageScore}%
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{trend.trendLabel}</p>
              </div>
              <div className="p-5 border-r border-slate-200 dark:border-slate-800">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Prayers Average</p>
                <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {trend.averagePrayers}/5
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {trend.currentPrayerStreak}d consecutive 5/5 streak
                </p>
              </div>
              <div className="p-5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Study Completion</p>
                <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {trend.averageStudyRate}%
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">Planned blocks completed</p>
              </div>
            </section>

            <ProgressChart records={records} todayState={dailyState} />

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-sm text-slate-600 dark:text-slate-400">
              <h3 className="font-display font-semibold text-slate-900 dark:text-slate-100">
                How your daily score is calculated
              </h3>
              <p className="mt-1.5 leading-relaxed">
                When you plan study tasks, your score weights <strong>40% Five Prayers</strong>,{' '}
                <strong>40% Study Plan</strong>, <strong>10% Physical Activity</strong>, and{' '}
                <strong>10% Daily Review Video</strong>. If no study tasks are added on a rest day,
                prayers count for 60% and activity &amp; review video count for 20% each.
              </p>
            </div>
          </div>
        ) : (
          <HistoryTable records={records} onDeleteRecord={handleDeleteRecord} />
        )}
      </main>

      <NewDayDialog
        open={newDayOpen}
        currentState={dailyState}
        summary={summary}
        onClose={() => setNewDayOpen(false)}
        onConfirm={handleConfirmNewDay}
      />

      <OfflineIndicator />
    </div>
  );
}

export function MizanApp() {
  return (
    <ErrorBoundary>
      <MizanWorkspace />
    </ErrorBoundary>
  );
}
