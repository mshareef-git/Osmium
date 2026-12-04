import { withDummyHistory } from '../src/exercise/dummy-history';
import { createSessionStore, MAX_SAVED_SESSIONS, SESSION_HISTORY_KEY, type KeyValueStore } from '../src/exercise/session-store';
import { check, suite } from './harness';

export function run() {
  suite('dummy history: isolation, retention and reset', async () => {
    const values = new Map<string, string>();
    let failSeedRead = false;
    const storage: KeyValueStore = {
      async getItem(key) {
        if (failSeedRead && key !== SESSION_HISTORY_KEY) throw new Error('read failed');
        return values.get(key) ?? null;
      },
      async setItem(key, value) { values.set(key, value); },
      async removeItem(key) { values.delete(key); },
    };
    const open = () => withDummyHistory(createSessionStore(storage), storage, {});
    const store = open();
    const [sample, other] = await store.getSessions();
    await store.saveSession(sample);
    check('re-saving a sample leaves real storage untouched', !values.has(SESSION_HISTORY_KEY));
    await store.deleteSession(sample.id);
    check('deleted sample stays deleted after restart', await open().getSessionById(sample.id) === null);

    const real = Array.from({length: MAX_SAVED_SESSIONS}, (_, i) => ({...other, id: 'real-' + i}));
    values.set(SESSION_HISTORY_KEY, JSON.stringify(real));
    check('direct lookup respects the same capacity as the list', await open().getSessionById(other.id) === null);
    failSeedRead = true;
    const result = await open().getSessionsResult();
    check('failed seed read preserves real records and signals incomplete history',
      result.status === 'partial' && result.records.length === real.length);
    await open().clearSessions();
    failSeedRead = false;
    check('clear succeeds even when seed reads fail and survives restart', (await open().getSessions()).length === 0);
    const concurrent = open();
    await Promise.all([concurrent.saveSession(other), concurrent.clearSessions()]);
    check('a pending sample save cannot undo a later clear', (await open().getSessions()).length === 0);
  });
}
