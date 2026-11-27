import NetInfo from '@react-native-community/netinfo';
import { AppState } from 'react-native';

import { onLocalWrite } from '@/db/changes';
import { db } from '@/db/client';
import { hasCompletedInitialSync } from '@/db/repositories/syncState';
import { getSupabase } from '@/lib/supabase';
import { useSyncStatus, type SyncBadge } from '@/store/syncStatus';
import { SyncEngine, type SyncCounts } from '@/sync/engine';
import { startSyncScheduler, type SchedulerState, type SyncScheduler } from '@/sync/scheduler';
import { SupabaseRemote } from '@/sync/supabaseRemote';

let engine: SyncEngine | null = null;
let scheduler: SyncScheduler | null = null;
let online = true;

function badgeFor(state: SchedulerState, counts: SyncCounts): SyncBadge {
  if (state.phase === 'syncing') return 'syncing';
  if (state.phase === 'offline') return 'offline';
  if (!state.outcome.ok && state.outcome.reason === 'signed-out') return 'local-only';
  if (counts.needsAttention > 0) return 'attention';
  return counts.pending > 0 ? 'pending' : 'synced';
}

/**
 * Starts background sync once for the app's lifetime. Without Supabase config (no `.env`)
 * the app stays local-only and everything still works offline.
 */
export function startSyncService(): void {
  if (scheduler) return;
  const supabase = getSupabase();
  if (!supabase) return;

  const syncEngine = new SyncEngine(db, new SupabaseRemote(supabase));
  engine = syncEngine;
  const status = useSyncStatus.getState();
  status.set({ initialSyncDone: hasCompletedInitialSync(db) });

  scheduler = startSyncScheduler({
    requestSync: () => syncEngine.requestSync(),
    subscribeOnline: (listener) =>
      NetInfo.addEventListener((state) => {
        online = state.isConnected !== false && state.isInternetReachable !== false;
        listener(online);
      }),
    subscribeForeground: (listener) => {
      const subscription = AppState.addEventListener('change', (next) => {
        if (next === 'active') listener();
      });
      return () => subscription.remove();
    },
    subscribeLocalWrites: (listener) =>
      onLocalWrite(() => {
        status.set({ pending: syncEngine.counts().pending });
        listener();
      }),
    onState: (state) => {
      const counts = syncEngine.counts();
      status.set({
        badge: badgeFor(state, counts),
        ...counts,
        initialSyncDone: hasCompletedInitialSync(db),
        ...(state.phase === 'idle' && state.outcome.ok
          ? { lastSyncedAt: state.at, lastError: null }
          : {}),
        ...(state.phase === 'idle' && !state.outcome.ok && state.outcome.reason === 'failed'
          ? { lastError: state.outcome.message }
          : {}),
      });
    },
  });
}

/** "Sync now" in Settings, pull-to-refresh, and right after sign-in. */
export function syncNow(): Promise<void> {
  return scheduler?.syncNow() ?? Promise.resolve();
}

/** Waits for a running sync to finish (sign-out must not race a download). */
export function whenSyncIdle(): Promise<void> {
  return engine?.whenIdle() ?? Promise.resolve();
}

/** Pending and rejected rows, for the sign-out warning (PRD D9). */
export function getSyncCounts(): SyncCounts {
  return engine?.counts() ?? { pending: 0, needsAttention: 0 };
}

export function isOnline(): boolean {
  return online;
}

/** After sign-out the local tables are empty again. */
export function resetSyncStatus(): void {
  useSyncStatus.getState().set({
    badge: 'local-only',
    pending: 0,
    needsAttention: 0,
    lastSyncedAt: null,
    lastError: null,
    initialSyncDone: false,
  });
}
