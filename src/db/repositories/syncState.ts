import { eq } from 'drizzle-orm';

import {
  budgets,
  categories,
  expenses,
  quickItems,
  syncState,
  timeEntries,
  userSettings,
} from '../schema';
import type { AppDb } from '../types';

/** Sync bookkeeping (cursors, owner). Never uploaded. */
export function getSyncValue(db: AppDb, key: string): string | undefined {
  return db.select().from(syncState).where(eq(syncState.key, key)).get()?.value;
}

export function setSyncValue(db: AppDb, key: string, value: string): void {
  db.insert(syncState)
    .values({ key, value })
    .onConflictDoUpdate({ target: syncState.key, set: { value } })
    .run();
}

const OWNER_KEY = 'owner_user_id';

/**
 * Clears every local table. Used on sign-out and when a different account signs in
 * (SYNC_AND_SECURITY.md section 7). This empties the phone's copy only: server rows are
 * never hard-deleted, and they download again on the next sign-in.
 */
export function wipeLocalData(db: AppDb): void {
  db.transaction((tx) => {
    for (const table of [
      categories,
      quickItems,
      budgets,
      userSettings,
      expenses,
      timeEntries,
      syncState,
    ]) {
      tx.delete(table).run();
    }
  });
}

/**
 * Safety net: if the phone's data belongs to another user, wipe it before syncing.
 * Returns true when a wipe happened.
 */
export function ensureLocalOwner(db: AppDb, userId: string): boolean {
  const owner = getSyncValue(db, OWNER_KEY);
  if (owner === userId) return false;
  const wiped = owner !== undefined;
  if (wiped) wipeLocalData(db);
  setSyncValue(db, OWNER_KEY, userId);
  return wiped;
}
