# Security Specification & Dirty Dozen Test Matrix

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}/private/{docId}`, `/users/{userId}/state/{stateId}`, and `/users/{userId}/records/{recordId}` belongs strictly to `userId`. Only the authenticated, email-verified user with `request.auth.uid == userId` and `incoming().ownerId == request.auth.uid` may read or write.
2. **Path Variable Hardening**: All `{userId}`, `{docId}`, `{stateId}`, and `{recordId}` variables must pass `isValidId()` (`^[a-zA-Z0-9_\-]+$` and length `<= 128`), with `{stateId}` restricted to `'current'` and `{docId}` restricted to `'profile'`.
3. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` (or `archivedAt`) can never be altered after creation. All server timestamps (`createdAt`, `updatedAt`, `archivedAt`) must match `request.time`.
4. **Bounded Arrays & Strict Keys**: `studyTasks` is capped at `<= 50` items, `prayers` must contain exactly the 5 fixed Muslim prayers (`fajr`, `dhuhr`, `asr`, `maghrib`, `isha`) as booleans, and every document enforces `keys().hasAll(...) && keys().hasOnly(...)` on create plus `affectedKeys().hasOnly(...)` on update.
5. **Archived Record Integrity**: Archived `DailyRecord` documents are append-only/deletable by owner and cannot have `studyCompleted > studyTotal` or `prayersTotal != 5` or `overallScore < 0 || overallScore > 100`.

## 2. The "Dirty Dozen" Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: `request.auth == null` reading `/users/u1/state/current`.
2. **Unverified Email**: `request.auth.token.email_verified == false` writing `/users/u1/state/current`.
3. **Cross-User Read**: User `u2` reading `/users/u1/records/rec1`.
4. **Cross-User List**: User `u2` querying `/users/u1/records`.
5. **Owner Spoofing**: User `u1` creating `/users/u1/state/current` with `ownerId: "u2"`.
6. **Shadow / Ghost Field Injection**: User `u1` adding `isAdmin: true` or `extraField: "hack"` to `DailyState`.
7. **ID Poisoning**: User `u1` creating `/users/u1/records/bad$id..with..chars`.
8. **Client Timestamp Forgery**: User `u1` setting `updatedAt` to a past timestamp instead of `request.time`.
9. **Prayer Map Tampering**: User `u1` omitting `isha` or adding a 6th key in `prayers` map.
10. **Array Exhaustion**: User `u1` pushing 51 items into `studyTasks` (exceeds `<= 50` cap).
11. **String Exhaustion**: User `u1` submitting a 2,000-character `dayNote` (exceeds `<= 500`).
12. **Immutable Field Mutation**: User `u1` updating `createdAt` or `ownerId` on `/users/u1/state/current`.
