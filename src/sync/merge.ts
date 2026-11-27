/**
 * The pull merge rule (SYNC_AND_SECURITY.md section 6): the latest user edit wins.
 *
 * | Local state                                   | Action                        |
 * | --------------------------------------------- | ----------------------------- |
 * | No local row                                  | insert remote                 |
 * | Local row is clean                            | overwrite with remote         |
 * | Local dirty, local updated_at is newer        | keep local (it uploads, wins) |
 * | Local dirty, remote updated_at newer or equal | overwrite (local edit loses)  |
 *
 * Timestamps are compared as instants, not strings: the server writes "+00:00" with
 * microseconds while the phone writes "Z" with milliseconds.
 */
export type LocalVersion = { updatedAt: string; dirty: boolean } | undefined;
export type MergeAction = 'insert' | 'overwrite' | 'keep-local';

export function mergeAction(local: LocalVersion, remoteUpdatedAt: string): MergeAction {
  if (!local) return 'insert';
  if (!local.dirty) return 'overwrite';
  return Date.parse(local.updatedAt) > Date.parse(remoteUpdatedAt) ? 'keep-local' : 'overwrite';
}

/** Cursor minus the 2-minute overlap that covers slow Postgres transactions (section 6). */
export function overlapSince(cursor: string): string {
  return new Date(Date.parse(cursor) - 2 * 60 * 1000).toISOString();
}

/** The later of two server timestamps (cursors only move forward). */
export function laterTimestamp(a: string | undefined, b: string): string {
  if (a === undefined) return b;
  const diff = Date.parse(b) - Date.parse(a);
  if (diff !== 0) return diff > 0 ? b : a;
  return b > a ? b : a; // same millisecond: the strings carry the microseconds
}
