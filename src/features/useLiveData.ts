import { useMemo, useSyncExternalStore } from 'react';

import { getDataVersion, onDataChanged } from '@/db/changes';

/**
 * Reads from the local database and re-reads whenever rows change: a local write, a sync
 * download or a wipe (src/db/changes.ts). `read` must be synchronous (repositories are). The
 * React Compiler keeps an inline `read` stable while the values it uses stay the same.
 */
export function useLiveData<T>(read: () => T): T {
  const version = useSyncExternalStore(onDataChanged, getDataVersion);
  const snapshot = useMemo(() => ({ version, value: read() }), [read, version]);
  return snapshot.value;
}
