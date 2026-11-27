import { create } from 'zustand';

/**
 * What the sync badge shows (SYNC_AND_SECURITY.md section 8):
 * ☁️ Synced · ⏳ Pending (N) · 🔄 Syncing · ⚠️ Needs attention (N) · ✈️ Offline (N pending).
 */
import type { SyncBadgeState as SyncBadge } from '@/domain/syncLabel';

export type { SyncBadge };

export type SyncStatusState = {
  badge: SyncBadge;
  pending: number;
  needsAttention: number;
  lastSyncedAt: string | null;
  lastError: string | null;
  /** This phone has finished its first full download (drives "Setting up your data"). */
  initialSyncDone: boolean;
  set: (patch: Partial<Omit<SyncStatusState, 'set'>>) => void;
};

export const useSyncStatus = create<SyncStatusState>((set) => ({
  badge: 'local-only',
  pending: 0,
  needsAttention: 0,
  lastSyncedAt: null,
  lastError: null,
  initialSyncDone: false,
  set: (patch) => set(patch),
}));
