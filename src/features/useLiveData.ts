import { useMemo, useSyncExternalStore } from 'react';

import { getDataVersion, onDataChanged } from '@/db/changes';

/**
 * Reads from the local database and re-reads whenever rows change: a local write, a sync
 * download or a wipe (src/db/changes.ts). `read` must be synchronous (repositories are).
 *
 * Opted out of the React Compiler on purpose: `read` looks pure to the compiler, so it caches the
 * result on `read` alone and drops `version`, and screens keep showing the first read. Here the
 * cache is explicit: re-read when `read` (its inputs) or the data version changes.
 */
export function useLiveData<T>(read: () => T): T {
  'use no memo';
  const version = useSyncExternalStore(onDataChanged, getDataVersion);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- version is the re-read trigger
  return useMemo(() => read(), [read, version]);
}
