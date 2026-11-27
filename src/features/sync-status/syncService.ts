import NetInfo from '@react-native-community/netinfo';
import { AppState } from 'react-native';

import { onLocalWrite } from '@/db/changes';
import { db } from '@/db/client';
import { getSupabase } from '@/lib/supabase';
import { useSyncStatus, type SyncBadge } from '@/store/syncStatus';
import { SyncEngine } from '@/sync/engine';
import { startSyncScheduler, type SchedulerState, type SyncScheduler } from '@/sync/scheduler';
import { SupabaseRemote } from '@/sync/supabaseRemote';

let scheduler: SyncScheduler | null = null;

/**
 * Starts background sync once for the app's lifetime. Without Supabase config (no `.env`)
 * the app stays local-only and everything still works offline.
 */
export function startSyncService(): void {
  if (scheduler) return;
  const supabase = getSupabase();
  if (!supabase) return;

  const engine = new SyncEngine(db, new SupabaseRemote(supabase));
  const status = useSyncStatus.getState();

  const report = (state: SchedulerState) => {
    const { pending, needsAttention } = engine.counts();
    let badge: SyncBadge;
    if (state.phase === 'syncing') badge = 'syncing';
    else if (state.phase === 'offline') badge = 'offline';
    else if (!state.outcome.ok && state.outcome.reason === 'signed-out') badge = 'local-only';
    else if (needsAttention > 0) badge = 'attention';
    else badge = pending > 0 ? 'pending' : 'synced';

    status.set({
      badge,
      pending,
      needsAttention,
      ...(state.phase === 'idle' && state.outcome.ok
        ? { lastSyncedAt: state.at, lastError: null }
        : {}),
      ...(state.phase === 'idle' && !state.outcome.ok && state.outcome.reason === 'failed'
        ? { lastError: state.outcome.message }
        : {}),
    });
  };

  scheduler = startSyncScheduler({
    requestSync: () => engine.requestSync(),
    subscribeOnline: (listener) =>
      NetInfo.addEventListener((state) =>
        listener(state.isConnected !== false && state.isInternetReachable !== false),
      ),
    subscribeForeground: (listener) => {
      const subscription = AppState.addEventListener('change', (next) => {
        if (next === 'active') listener();
      });
      return () => subscription.remove();
    },
    subscribeLocalWrites: (listener) =>
      onLocalWrite(() => {
        const counts = engine.counts();
        useSyncStatus.getState().set({ pending: counts.pending });
        listener();
      }),
    onState: report,
  });
}

/** "Sync now" in Settings and pull-to-refresh. */
export function syncNow(): Promise<void> {
  return scheduler?.syncNow() ?? Promise.resolve();
}
