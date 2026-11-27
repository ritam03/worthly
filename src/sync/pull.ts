import { sql } from 'drizzle-orm';

import { notifyDataChanged } from '@/db/changes';
import { getSyncValue, setSyncValue } from '@/db/repositories/syncState';
import type { AppDb } from '@/db/types';

import { laterTimestamp, mergeAction, overlapSince } from './merge';
import type { RemoteStore } from './remote';
import { toLocal, type SyncTableSpec } from './tables';

export const PULL_PAGE = 500;

export const cursorKey = (spec: SyncTableSpec) => `cursor:${spec.name}`;

/**
 * Downloads rows of one table changed on the server since this phone's cursor
 * (SYNC_AND_SECURITY.md section 6). Reads from 2 minutes before the cursor, pages by
 * (server_updated_at, pk), merges each row with the latest-edit-wins rule, and stores the
 * cursor in the same transaction as the page, so a crash mid-sync never skips rows.
 * Returns the number of rows written locally.
 */
export async function pullTable(
  db: AppDb,
  remote: RemoteStore,
  spec: SyncTableSpec,
): Promise<number> {
  const table = sql.identifier(spec.name);
  const pk = sql.identifier(spec.pk);
  const localColumns = [...spec.columns, 'server_updated_at', 'dirty', 'sync_error'];
  const columnList = sql.join(
    localColumns.map((c) => sql.identifier(c)),
    sql`, `,
  );

  const cursor = getSyncValue(db, cursorKey(spec));
  const since = cursor ? overlapSince(cursor) : null;
  let after: { serverUpdatedAt: string; pk: string } | null = null;
  let written = 0;

  for (;;) {
    const page = await remote.fetchChanges(spec, { since, after, limit: PULL_PAGE });
    if (page.length === 0) break;

    db.transaction((tx) => {
      let newCursor = getSyncValue(tx, cursorKey(spec));
      for (const raw of page) {
        const parsed = spec.remoteRow.safeParse(raw);
        if (!parsed.success) continue; // malformed row: never write it (it can't pass our schema)
        const remoteRow = toLocal(spec, parsed.data);
        const key = String(remoteRow[spec.pk]);

        const local = tx.get<{ updated_at: string; dirty: number } | undefined>(
          sql`SELECT updated_at, dirty FROM ${table} WHERE ${pk} = ${key}`,
        );
        const action = mergeAction(
          local && { updatedAt: local.updated_at, dirty: local.dirty === 1 },
          String(remoteRow.updated_at),
        );
        if (action !== 'keep-local') {
          const values = sql.join(
            localColumns.map((c) => {
              if (c === 'dirty') return sql`0`;
              if (c === 'sync_error') return sql`NULL`;
              return sql`${remoteRow[c]}`;
            }),
            sql`, `,
          );
          tx.run(sql`INSERT OR REPLACE INTO ${table} (${columnList}) VALUES (${values})`);
          written++;
        }
        newCursor = laterTimestamp(newCursor, String(raw.server_updated_at));
      }
      if (newCursor) setSyncValue(tx, cursorKey(spec), newCursor);
    });

    if (written > 0) notifyDataChanged(); // downloaded rows: let screens re-read
    const last = page[page.length - 1];
    after = { serverUpdatedAt: String(last.server_updated_at), pk: String(last[spec.pk]) };
    if (page.length < PULL_PAGE) break;
  }
  return written;
}
