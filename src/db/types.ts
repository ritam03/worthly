import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';

import type * as schema from './schema';

/**
 * Any synchronous Drizzle SQLite database with Worthly's schema: expo-sqlite on the phone,
 * better-sqlite3 in tests. Repositories and the sync engine accept this, so they run in both.
 */
// The run-result type differs per driver and is never read, so it is left open.
export type AppDb = BaseSQLiteDatabase<'sync', any, typeof schema>;
