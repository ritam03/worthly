import { create } from 'zustand';

/**
 * What the sync badge shows (SYNC_AND_SECURITY.md section 8):
 * ☁️ Synced · ⏳ Pending (N) · 🔄 Syncing · ⚠️ Needs attention (N) · ✈️ Offline (N pending).
 */
export type SyncBadge = 'synced' | 'pending' | 'syncing' | 'attention' | 'offline' | 'local-only';

export type SyncStatusState = {
  badge: SyncBadge;
  pending: number;
  needsAttention: number;
  lastSyncedAt: string | null;
  lastError: string | null;
  set: (patch: Partial<Omit<SyncStatusState, 'set'>>) => void;
};

export const useSyncStatus = create<SyncStatusState>((set) => ({
  badge: 'local-only',
  pending: 0,
  needsAttention: 0,
  lastSyncedAt: null,
  lastError: null,
  set: (patch) => set(patch),
}));
