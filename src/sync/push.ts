import { sql } from 'drizzle-orm';

import type { AppDb } from '@/db/types';

import { SyncError, type RemoteStore } from './remote';
import { toRemote, type SqlRow, type SyncTableSpec } from './tables';

export const PUSH_BATCH = 200;
/** Guards against a row being edited faster than it uploads, forever. */
const MAX_ROUNDS = 50;

/**
 * Uploads dirty rows of one table (SYNC_AND_SECURITY.md section 5).
 *
 * A row becomes clean only if its updated_at still equals what was uploaded: an edit made
 * during the upload keeps it dirty for the next round. Rows the server rejects get a
 * sync_error and are skipped until the user edits them again (every write clears the error),
 * so one bad row never blocks the others. Returns the number of rows uploaded.
 */
export async function pushTable(
  db: AppDb,
  remote: RemoteStore,
  spec: SyncTableSpec,
): Promise<number> {
  const table = sql.identifier(spec.name);
  const pk = sql.identifier(spec.pk);
  const columns = sql.join(
    spec.columns.map((c) => sql.identifier(c)),
    sql`, `,
  );
  let uploaded = 0;

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const rows = db.all<SqlRow>(
      sql`SELECT ${columns} FROM ${table} WHERE dirty = 1 AND sync_error IS NULL ORDER BY updated_at LIMIT ${PUSH_BATCH}`,
    );
    if (rows.length === 0) break;

    const rejected = await upsertWithFallback(remote, spec, rows);

    db.transaction((tx) => {
      for (const row of rows) {
        const key = String(row[spec.pk]);
        const message = rejected.get(key);
        if (message !== undefined) {
          tx.run(
            sql`UPDATE ${table} SET sync_error = ${message} WHERE ${pk} = ${key} AND updated_at = ${row.updated_at}`,
          );
        } else {
          tx.run(
            sql`UPDATE ${table} SET dirty = 0 WHERE ${pk} = ${key} AND updated_at = ${row.updated_at}`,
          );
        }
      }
    });
    // No early exit on a short batch: rows edited during this upload are still dirty and
    // go out in the next round. Rejected rows are excluded by the query, so this ends.
    uploaded += rows.length - rejected.size;
  }
  return uploaded;
}

/**
 * Uploads the batch. If the server rejects the batch because of bad data, retries row by row
 * to find the culprits. Returns pk → error message for rejected rows. Throws on transient errors.
 */
async function upsertWithFallback(
  remote: RemoteStore,
  spec: SyncTableSpec,
  rows: SqlRow[],
): Promise<Map<string, string>> {
  const rejected = new Map<string, string>();
  const payload = rows.map((row) => toRemote(spec, row));
  const batch = await remote.upsert(spec, payload);
  if (batch.ok) return rejected;
  if (batch.kind === 'transient') throw new SyncError(batch.message);

  for (const item of payload) {
    const single = await remote.upsert(spec, [item]);
    if (single.ok) continue;
    if (single.kind === 'transient') throw new SyncError(single.message);
    rejected.set(String(item[spec.pk]), single.message);
  }
  return rejected;
}
