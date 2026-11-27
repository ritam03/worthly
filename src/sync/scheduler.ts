import type { SyncOutcome } from './engine';

/**
 * Decides WHEN to sync (SYNC_AND_SECURITY.md section 3):
 * app start, app back in the foreground, internet back, ~3 s after a local write (debounced),
 * and "Sync now". Failed runs retry with backoff (5 s, 30 s, 2 min, 10 min), then wait for the
 * next trigger. Platform events are injected, so this file has no React Native imports and is
 * unit-testable.
 */
export type SchedulerDeps = {
  requestSync: () => Promise<SyncOutcome>;
  /** Calls back with true/false when connectivity changes. Returns an unsubscribe function. */
  subscribeOnline: (listener: (online: boolean) => void) => () => void;
  /** Calls back when the app returns to the foreground. */
  subscribeForeground: (listener: () => void) => () => void;
  /** Calls back after every local database write. */
  subscribeLocalWrites: (listener: () => void) => () => void;
  /** Reports what happened, for the sync badge. */
  onState: (state: SchedulerState) => void;
};

export type SchedulerState =
  { phase: 'syncing' } | { phase: 'offline' } | { phase: 'idle'; outcome: SyncOutcome; at: string };

export const WRITE_DEBOUNCE_MS = 3000;
export const BACKOFF_MS = [5_000, 30_000, 120_000, 600_000];

export type SyncScheduler = { syncNow: () => Promise<void>; stop: () => void };

export function startSyncScheduler(deps: SchedulerDeps): SyncScheduler {
  let online = true;
  let stopped = false;
  let debounce: ReturnType<typeof setTimeout> | undefined;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let failures = 0;

  const clearTimers = () => {
    clearTimeout(debounce);
    clearTimeout(retry);
  };

  async function run(): Promise<void> {
    if (stopped) return;
    clearTimers();
    if (!online) {
      deps.onState({ phase: 'offline' });
      return;
    }
    deps.onState({ phase: 'syncing' });
    const outcome = await deps.requestSync();
    if (stopped) return;
    deps.onState({ phase: 'idle', outcome, at: new Date().toISOString() });

    if (!outcome.ok && outcome.reason === 'failed') {
      const delay = BACKOFF_MS[failures];
      failures++;
      if (delay !== undefined) retry = setTimeout(() => void run(), delay);
    } else {
      failures = 0;
    }
  }

  const unsubscribers = [
    deps.subscribeOnline((isOnline) => {
      const cameBack = isOnline && !online;
      online = isOnline;
      if (cameBack) {
        failures = 0;
        void run();
      } else if (!isOnline) {
        deps.onState({ phase: 'offline' });
      }
    }),
    deps.subscribeForeground(() => void run()),
    deps.subscribeLocalWrites(() => {
      clearTimeout(debounce);
      debounce = setTimeout(() => void run(), WRITE_DEBOUNCE_MS);
    }),
  ];

  void run(); // app start

  return {
    syncNow: () => {
      failures = 0;
      return run();
    },
    stop: () => {
      stopped = true;
      clearTimers();
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    },
  };
}
