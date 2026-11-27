import type { SyncOutcome } from './engine';
import { isDataRejection } from './supabaseRemote';
import {
  BACKOFF_MS,
  startSyncScheduler,
  WRITE_DEBOUNCE_MS,
  type SchedulerState,
} from './scheduler';

const OK: SyncOutcome = { ok: true, pushed: 0, pulled: 0, ownerChanged: false };
const FAIL: SyncOutcome = { ok: false, reason: 'failed', message: 'Network request failed' };

function setup(outcomes: SyncOutcome[] = []) {
  const listeners = {
    online: (_: boolean) => {},
    foreground: () => {},
    write: () => {},
  };
  const states: SchedulerState[] = [];
  const requestSync = jest.fn(async () => outcomes.shift() ?? OK);
  const scheduler = startSyncScheduler({
    requestSync,
    subscribeOnline: (l) => ((listeners.online = l), () => {}),
    subscribeForeground: (l) => ((listeners.foreground = l), () => {}),
    subscribeLocalWrites: (l) => ((listeners.write = l), () => {}),
    onState: (s) => states.push(s),
  });
  return { scheduler, requestSync, listeners, states };
}

/** Lets pending promise callbacks run. */
const flush = () => new Promise((resolve) => jest.requireActual('timers').setImmediate(resolve));

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('sync scheduler', () => {
  it('syncs on app start, on foreground and on Sync now', async () => {
    const { scheduler, requestSync, listeners } = setup();
    await flush();
    expect(requestSync).toHaveBeenCalledTimes(1);

    listeners.foreground();
    await flush();
    await scheduler.syncNow();
    expect(requestSync).toHaveBeenCalledTimes(3);
    scheduler.stop();
  });

  it('debounces local writes into one sync about 3 seconds after the last one', async () => {
    const { scheduler, requestSync, listeners } = setup();
    await flush();
    requestSync.mockClear();

    listeners.write();
    jest.advanceTimersByTime(2000);
    listeners.write();
    listeners.write();
    jest.advanceTimersByTime(WRITE_DEBOUNCE_MS - 1);
    expect(requestSync).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    await flush();
    expect(requestSync).toHaveBeenCalledTimes(1);
    scheduler.stop();
  });

  it('stays quiet offline and syncs as soon as the internet is back', async () => {
    const { scheduler, requestSync, listeners, states } = setup();
    await flush();
    requestSync.mockClear();

    listeners.online(false);
    listeners.foreground();
    await flush();
    expect(requestSync).not.toHaveBeenCalled();
    expect(states.at(-1)).toEqual({ phase: 'offline' });

    listeners.online(true);
    await flush();
    expect(requestSync).toHaveBeenCalledTimes(1);
    scheduler.stop();
  });

  it('retries failures with backoff, then waits for the next trigger', async () => {
    const { scheduler, requestSync, listeners } = setup([FAIL, FAIL, FAIL, FAIL, FAIL]);
    await flush();
    expect(requestSync).toHaveBeenCalledTimes(1);

    for (const [i, delay] of BACKOFF_MS.entries()) {
      jest.advanceTimersByTime(delay - 1);
      await flush();
      expect(requestSync).toHaveBeenCalledTimes(i + 1);
      jest.advanceTimersByTime(1);
      await flush();
      expect(requestSync).toHaveBeenCalledTimes(i + 2);
    }
    jest.advanceTimersByTime(60 * 60 * 1000);
    await flush();
    expect(requestSync).toHaveBeenCalledTimes(5); // gave up until a trigger

    listeners.foreground();
    await flush();
    expect(requestSync).toHaveBeenCalledTimes(6);
    scheduler.stop();
  });

  it('does nothing after stop', async () => {
    const { scheduler, requestSync, listeners } = setup();
    await flush();
    scheduler.stop();
    listeners.write();
    jest.advanceTimersByTime(WRITE_DEBOUNCE_MS);
    listeners.foreground();
    await flush();
    expect(requestSync).toHaveBeenCalledTimes(1);
  });
});

describe('isDataRejection', () => {
  it('treats check, foreign-key, data and RLS errors as permanent, others as temporary', () => {
    expect(isDataRejection({ code: '23514' })).toBe(true); // check violation
    expect(isDataRejection({ code: '23503' })).toBe(true); // foreign key
    expect(isDataRejection({ code: '22001' })).toBe(true); // value too long
    expect(isDataRejection({ code: '42501' })).toBe(true); // RLS
    expect(isDataRejection({ code: 'PGRST301' })).toBe(false); // expired JWT
    expect(isDataRejection({ code: '' })).toBe(false); // network
  });
});
