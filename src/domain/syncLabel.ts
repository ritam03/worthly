/**
 * Words for the sync badge (SYNC_AND_SECURITY.md section 8). Every state has an icon and text,
 * never color alone (UX_FLOWS section 7).
 */
export type SyncBadgeState =
  'synced' | 'pending' | 'syncing' | 'attention' | 'offline' | 'local-only';

export type SyncLabel = { icon: string; title: string; detail: string | null };

const items = (n: number) => `${n} ${n === 1 ? 'change' : 'changes'}`;

export function syncLabel(
  badge: SyncBadgeState,
  pending: number,
  needsAttention: number,
): SyncLabel {
  switch (badge) {
    case 'synced':
      return { icon: 'cloud-check-outline', title: 'All changes saved to the cloud', detail: null };
    case 'syncing':
      return { icon: 'cloud-sync-outline', title: 'Syncing…', detail: null };
    case 'pending':
      return {
        icon: 'cloud-upload-outline',
        title: `${items(pending)} waiting to sync`,
        detail: 'They upload automatically when you are online.',
      };
    case 'offline':
      return {
        icon: 'airplane',
        title: 'Offline',
        detail:
          pending > 0
            ? `${items(pending)} saved on this phone. They sync when you are back online.`
            : 'Everything still works. Changes sync when you are back online.',
      };
    case 'attention':
      return {
        icon: 'alert-circle-outline',
        title: `${items(needsAttention)} need${needsAttention === 1 ? 's' : ''} attention`,
        detail: 'The cloud could not accept them. Edit them to try again.',
      };
    case 'local-only':
      return { icon: 'cellphone', title: 'Saved on this phone', detail: null };
  }
}

/** Short words for the compact badge on Home: "Synced", "3 to sync", "Offline"… */
export function syncShortLabel(
  badge: SyncBadgeState,
  pending: number,
  needsAttention: number,
): { icon: string; text: string } {
  const icon = syncLabel(badge, pending, needsAttention).icon;
  switch (badge) {
    case 'synced':
      return { icon, text: 'Synced' };
    case 'syncing':
      return { icon, text: 'Syncing' };
    case 'pending':
      return { icon, text: `${pending} to sync` };
    case 'offline':
      return { icon, text: pending > 0 ? `Offline · ${pending}` : 'Offline' };
    case 'attention':
      return { icon, text: `${needsAttention} to check` };
    case 'local-only':
      return { icon, text: 'On this phone' };
  }
}
