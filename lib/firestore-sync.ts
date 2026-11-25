'use client';

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  computeDaySummary,
  createInitialDailyState,
  LIMITS,
  sanitizeDailyState,
  sanitizeNote,
  sanitizeText,
  type DailyRecord,
  type DailyState,
} from './daily-tracker';

function serializeDailyStatePayload(uid: string, state: DailyState) {
  const clean = sanitizeDailyState(state);
  return {
    ownerId: uid,
    dayLabel: clean.dayLabel,
    dateKey: clean.dateKey,
    studyTasks: clean.studyTasks,
    prayers: clean.prayers,
    physicalActivity: clean.physicalActivity,
    reviewVideo: clean.reviewVideo,
    dayNote: clean.dayNote,
  };
}

export async function upsertUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}/private/profile`;
  const ref = doc(db, 'users', user.uid, 'private', 'profile');
  const displayName = sanitizeText(user.displayName ?? 'Ruvo User', 120) || 'Ruvo User';
  const email = sanitizeText(user.email ?? '', 200);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: user.uid,
        displayName,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName,
        email,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToDailyState(
  uid: string,
  onData: (state: DailyState | null, exists: boolean, fromCache: boolean) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/state/current`;
  const ref = doc(db, 'users', uid, 'state', 'current');

  return onSnapshot(
    ref,
    { includeMetadataChanges: true },
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null, false, snapshot.metadata.fromCache);
        return;
      }
      const raw = snapshot.data();
      const parsed = sanitizeDailyState({
        dayLabel: String(raw.dayLabel ?? ''),
        dateKey: String(raw.dateKey ?? ''),
        studyTasks: Array.isArray(raw.studyTasks) ? raw.studyTasks : [],
        prayers: raw.prayers ?? createInitialDailyState().prayers,
        physicalActivity: raw.physicalActivity ?? { completed: false, note: '' },
        reviewVideo: raw.reviewVideo ?? { completed: false, note: '' },
        dayNote: String(raw.dayNote ?? ''),
      });
      onData(parsed, true, snapshot.metadata.fromCache);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveDailyState(
  uid: string,
  state: DailyState,
  existsInCloud: boolean
): Promise<void> {
  const path = `users/${uid}/state/current`;
  const ref = doc(db, 'users', uid, 'state', 'current');
  const payload = serializeDailyStatePayload(uid, state);

  try {
    if (!existsInCloud) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        dayLabel: payload.dayLabel,
        dateKey: payload.dateKey,
        studyTasks: payload.studyTasks,
        prayers: payload.prayers,
        physicalActivity: payload.physicalActivity,
        reviewVideo: payload.reviewVideo,
        dayNote: payload.dayNote,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToRecords(
  uid: string,
  onData: (records: DailyRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/records`;
  const q = query(
    collection(db, 'users', uid, 'records'),
    where('ownerId', '==', uid),
    orderBy('dateKey', 'asc')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: DailyRecord[] = snapshot.docs.map((d) => {
        const raw = d.data();
        const ts = raw.archivedAt as Timestamp | undefined;
        const archivedAtMs =
          ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now();
        return {
          id: d.id,
          dayLabel: String(raw.dayLabel ?? ''),
          dateKey: String(raw.dateKey ?? ''),
          studyCompleted: Number(raw.studyCompleted ?? 0),
          studyTotal: Number(raw.studyTotal ?? 0),
          prayersCompleted: Number(raw.prayersCompleted ?? 0),
          prayersTotal: Number(raw.prayersTotal ?? 5),
          physicalDone: Boolean(raw.physicalDone),
          videoDone: Boolean(raw.videoDone),
          overallScore: Number(raw.overallScore ?? 0),
          studyTasks: Array.isArray(raw.studyTasks) ? raw.studyTasks : [],
          prayers: raw.prayers ?? createInitialDailyState().prayers,
          physicalNote: String(raw.physicalNote ?? ''),
          videoNote: String(raw.videoNote ?? ''),
          dayNote: String(raw.dayNote ?? ''),
          archivedAtMs,
        };
      });
      list.sort((a, b) => {
        if (a.dateKey !== b.dateKey) return a.dateKey.localeCompare(b.dateKey);
        return a.archivedAtMs - b.archivedAtMs;
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function archiveDayAtomic(
  uid: string,
  archivedRecord: DailyRecord,
  nextDayState: DailyState,
  stateExistsInCloud: boolean
): Promise<void> {
  const safeRecordId =
    archivedRecord.id.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128) ||
    `rec_${Date.now()}`;
  const recordPath = `users/${uid}/records/${safeRecordId}`;
  const stateRef = doc(db, 'users', uid, 'state', 'current');
  const recordRef = doc(db, 'users', uid, 'records', safeRecordId);

  const cleanArchiveState = sanitizeDailyState({
    dayLabel: archivedRecord.dayLabel,
    dateKey: archivedRecord.dateKey,
    studyTasks: archivedRecord.studyTasks,
    prayers: archivedRecord.prayers,
    physicalActivity: { completed: archivedRecord.physicalDone, note: archivedRecord.physicalNote },
    reviewVideo: { completed: archivedRecord.videoDone, note: archivedRecord.videoNote },
    dayNote: archivedRecord.dayNote,
  });
  const summary = computeDaySummary(cleanArchiveState);
  const nextPayload = serializeDailyStatePayload(uid, nextDayState);

  try {
    const batch = writeBatch(db);
    batch.set(recordRef, {
      ownerId: uid,
      dayLabel: cleanArchiveState.dayLabel,
      dateKey: cleanArchiveState.dateKey,
      studyCompleted: summary.studyCompleted,
      studyTotal: summary.studyTotal,
      prayersCompleted: summary.prayersCompleted,
      prayersTotal: 5,
      physicalDone: summary.physicalDone,
      videoDone: summary.videoDone,
      overallScore: summary.overallScore,
      studyTasks: cleanArchiveState.studyTasks,
      prayers: cleanArchiveState.prayers,
      physicalNote: sanitizeNote(cleanArchiveState.physicalActivity.note, LIMITS.MAX_NOTE_LEN),
      videoNote: sanitizeNote(cleanArchiveState.reviewVideo.note, LIMITS.MAX_NOTE_LEN),
      dayNote: sanitizeNote(cleanArchiveState.dayNote, LIMITS.MAX_DAY_NOTE_LEN),
      archivedAt: serverTimestamp(),
    });

    if (!stateExistsInCloud) {
      batch.set(stateRef, {
        ...nextPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(stateRef, {
        dayLabel: nextPayload.dayLabel,
        dateKey: nextPayload.dateKey,
        studyTasks: nextPayload.studyTasks,
        prayers: nextPayload.prayers,
        physicalActivity: nextPayload.physicalActivity,
        reviewVideo: nextPayload.reviewVideo,
        dayNote: nextPayload.dayNote,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, recordPath);
  }
}

export async function deleteArchivedRecord(uid: string, recordId: string): Promise<void> {
  const safeId = recordId.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128);
  const path = `users/${uid}/records/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'records', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
