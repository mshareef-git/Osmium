import { exercisesCatalog } from '../data/exercises';
import { asanas, holdCount, holdSide } from '../yoga/asanas';
import {
  createSessionStore, sortNewestFirst, MAX_SAVED_SESSIONS,
  type KeyValueStore, type SessionRecord, type SessionStore, type SessionHistoryLoadResult,
} from './session-store';

// Removable fixture for July 23–November 23, 2026 (India time).
// No seed record is written to the user's real history key.
const seedKey = 'noven.dummy-history.2026-11.v1';
const prefix = 'dummy-2026-11-';

function makeHistory(): SessionRecord[] {
  let state = 20261161;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const start = Date.parse('2026-07-23T07:00:00+05:30');
  const days = 123; // Elapsed days; include both endpoints.
  const records: SessionRecord[] = [];
  const movements = ['seated-knee-extension', 'seated-arm-raise', 'sit-to-stand', 'supported-squat', 'wall-push-ups'];
  for (let day = 0; day <= days; day++) {
    const progress = day / days;
    const rhythm = Math.sin(day / 5.2) + Math.cos(day / 11);
    if (day !== 0 && day !== days && random() > .43 + .19 * progress + .07 * rhythm) continue;
    const count = random() < .35 + .22 * progress ? 2 : 1;
    for (let slot = 0; slot < count; slot++) {
      const minutes = day === days ? slot * 35 + random() * 15 : slot * 290 + random() * 110;
      const completedAt = new Date(start + day * 86400000 + Math.floor(minutes) * 60000).toISOString();
      const base = { id: prefix + day + '-' + slot, completedAt, reps: 0, paceRpm: null,
        rangeMinDeg: null, rangeMaxDeg: null, consistencyPct: null };
      const choice = slot === 0 && (day === 0 || day === days) ? 0 : random();
      if (choice < .66) {
        const i = Math.floor(random() * movements.length);
        const exercise = exercisesCatalog.find(e => e.id === movements[i])!;
        const reps = Math.round(11 + progress * 11 + rhythm + random() * 5 - i / 2);
        const durationSeconds = Math.round(reps * (6.8 - progress + random() * 1.4) + 15);
        records.push({ ...base, activityKind: 'exercise', exerciseId: exercise.id, exerciseName: exercise.name,
          reps, durationSeconds, paceRpm: 60 * reps / durationSeconds,
          rangeMinDeg: Math.round([94, 26, 91, 109, 105][i] - progress * 4 + random() * 5),
          rangeMaxDeg: Math.round([151, 103, 162, 161, 154][i] + progress * 6 + random() * 6),
          consistencyPct: Math.round(59 + progress * 21 + rhythm * 2 + random() * 8) });
      } else if (choice < .82) {
        const pose = asanas[Math.floor(random() * asanas.length)];
        const holds = Array.from({ length: holdCount(pose) }, (_, i) => ({
          side: holdSide(pose, i), autoMs: pose.targetSeconds * 1000, manualMs: 0,
        }));
        const durationSeconds = 10 + holds.length * (pose.targetSeconds + 2) + (holds.length - 1) * 15 + Math.floor(random() * 18);
        records.push({ ...base, activityKind: 'yoga', exerciseId: pose.id, exerciseName: pose.name, durationSeconds,
          stepsCompleted: holds.length, yoga: { status: 'completed', holds, elapsedMs: durationSeconds * 1000,
            targetSeconds: pose.targetSeconds, interruptions: 0 } });
      } else if (choice < .92) {
        const longer = random() < .25 + progress * .4;
        records.push({ ...base, activityKind: 'meditation', exerciseId: longer ? 'five-minute-breathing' : 'one-minute-calm',
          exerciseName: longer ? 'Five Minute Breathing' : 'One Minute of Calm', stepsCompleted: longer ? 5 : 3,
          durationSeconds: longer ? 300 : 60 });
      } else {
        records.push({ ...base, activityKind: 'wellness', exerciseId: 'posture-reset', exerciseName: 'Posture Reset',
          durationSeconds: 90, stepsCompleted: 5 });
      }
    }
  }
  return records;
}

export function withDummyHistory(real: SessionStore, storage: KeyValueStore, options: NonNullable<Parameters<typeof createSessionStore>[1]>): SessionStore {
  const lock = options.withWriteLock ?? (task => task());
  const dummy = createSessionStore({
    getItem: () => storage.getItem(seedKey),
    setItem: (_, value) => storage.setItem(seedKey, value),
    removeItem: () => storage.setItem(seedKey, '[]'), // Respect an explicit clear on restart.
  }, options);
  let initialized: Promise<void> | undefined;
  let pending = Promise.resolve();
  function mutateSeed<T>(operation: () => Promise<T>) {
    const result = pending.then(operation);
    pending = result.then(() => {}, () => {});
    return result;
  }
  function ready() {
    initialized ??= lock(async () => {
      if (await storage.getItem(seedKey) === null) await storage.setItem(seedKey, JSON.stringify(makeHistory()));
    }).catch(error => { initialized = undefined; throw error; });
    return initialized;
  }
  async function combined(): Promise<SessionHistoryLoadResult> {
    const result = await real.getSessionsResult();
    if (result.status !== 'loaded') return result;
    let seed: SessionHistoryLoadResult;
    try {
      await ready();
      seed = await dummy.getSessionsResult();
    } catch {
      seed = { status: 'error', issue: { kind: 'storage', partial: false } };
    }
    const ids = new Set(result.records.map(r => r.id));
    const room = Math.max(0, MAX_SAVED_SESSIONS - result.records.length);
    const extra = seed.status === 'error' ? [] : seed.records.filter(r => !ids.has(r.id)).slice(0, room);
    const records = sortNewestFirst([...result.records, ...extra]);
    if (seed.status === 'loaded') return { status: 'loaded', records };
    return records.length ? { status: 'partial', records, issue: { ...seed.issue, partial: true } }
      : { status: 'error', issue: { ...seed.issue, partial: false } };
  }
  return {
    saveSession(record) {
      if (!record.id.startsWith(prefix)) return real.saveSession(record);
      return mutateSeed(async () => {
        if (await real.getSessionById(record.id)) return real.saveSession(record);
        await ready();
        return dummy.saveSession(record);
      });
    },
    getSessionsResult: combined,
    async getSessions() { const r = await combined(); return r.status === 'error' ? [] : r.records; },
    async getSessionById(id) {
      if (!id.startsWith(prefix)) return real.getSessionById(id);
      const result = await combined();
      return result.status === 'error' ? null : result.records.find(r => r.id === id) ?? null;
    },
    deleteSession(id) {
      if (!id.startsWith(prefix)) return real.deleteSession(id);
      return mutateSeed(async () => {
        await ready();
        const removed = await dummy.deleteSession(id);
        return await real.deleteSession(id) || removed;
      });
    },
    async clearSessions() {
      // Finish any in-flight seed write first. A fresh or unreadable seed
      // can be cleared directly, even when initialization would fail.
      await Promise.all([real.clearSessions(), mutateSeed(async () => {
        const clearing = Promise.resolve(initialized).catch(() => {}).then(() => dummy.clearSessions());
        initialized = clearing;
        try { await clearing; } finally { initialized = undefined; }
      })]);
    },
  };
}
