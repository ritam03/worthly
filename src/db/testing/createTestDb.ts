import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import path from 'node:path';

import * as schema from '../schema';
import type { AppDb } from '../types';

/**
 * A fresh in-memory database with the real migrations applied (DATA_MODEL.md section 10).
 * Test-only: better-sqlite3 is a dev dependency and never ships in the app.
 */
export function createTestDb(): AppDb {
  const db = drizzle(new Database(':memory:'), { schema });
  migrate(db, { migrationsFolder: path.join(__dirname, '..', 'migrations') });
  return db;
}
