import { drizzle } from 'drizzle-orm/expo-sqlite';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { openDatabaseSync } from 'expo-sqlite';

import migrations from './migrations/migrations';
import * as schema from './schema';
import type { AppDb } from './types';

/**
 * The phone database. Opened once; SQLite is the source of truth for the UI (ADR-2).
 * enableChangeListener lets screens re-query when rows change (Drizzle useLiveQuery).
 */
const expoDb = openDatabaseSync('worthly.db', { enableChangeListener: true });

export const db: AppDb = drizzle(expoDb, { schema });

/** Applies pending migrations at startup. Render nothing that queries until `success`. */
export function useDatabaseMigrations() {
  return useMigrations(drizzle(expoDb), migrations);
}
