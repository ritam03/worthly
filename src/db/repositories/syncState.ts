import { eq, sql } from 'drizzle-orm';

import { notifyDataChanged } from '../changes';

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
const INITIAL_SYNC_KEY = 'initial_sync_done';

/** True once this phone has finished its first full download for the current owner. */
export function hasCompletedInitialSync(db: AppDb): boolean {
  return getSyncValue(db, INITIAL_SYNC_KEY) === '1';
}

export function markInitialSyncDone(db: AppDb): void {
  setSyncValue(db, INITIAL_SYNC_KEY, '1');
}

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
  notifyDataChanged();
}

/**
 * Safety net: if the phone's data belongs to another user, wipe it before syncing.
 * Returns true when a wipe happened.
 */
export function ensureLocalOwner(db: AppDb, userId: string): boolean {
  const owner = getSyncValue(db, OWNER_KEY);
  if (owner === userId) return false;
  // Rows without a recorded owner (e.g. a download that finished after sign-out) are not
  // trusted either: they could belong to the previous account.
  const wiped = owner !== undefined || hasAnyRows(db);
  if (wiped) wipeLocalData(db);
  setSyncValue(db, OWNER_KEY, userId);
  return wiped;
}

function hasAnyRows(db: AppDb): boolean {
  return [categories, quickItems, budgets, userSettings, expenses, timeEntries].some(
    (table) =>
      db
        .select({ one: sql`1` })
        .from(table)
        .limit(1)
        .get() !== undefined,
  );
}
