import type { SqlRow, SyncTableSpec } from './tables';

/**
 * The cloud as the sync engine sees it. The real one is Supabase (supabaseRemote.ts); tests use
 * an in-memory fake that behaves like the server trigger.
 */
export interface RemoteStore {
  /** The signed-in, email-verified user, or null (no sync without one). */
  getUserId(): Promise<string | null>;

  /** Insert-or-update by primary key. The server ignores stale updates. */
  upsert(spec: SyncTableSpec, rows: SqlRow[]): Promise<UpsertResult>;

  /**
   * Rows with server_updated_at >= since, after the keyset position `after`,
   * ordered by (server_updated_at, pk). Throws SyncError on failure.
   */
  fetchChanges(spec: SyncTableSpec, query: ChangesQuery): Promise<SqlRow[]>;
}

export type ChangesQuery = {
  since: string | null;
  after: { serverUpdatedAt: string; pk: string } | null;
  limit: number;
};

export type UpsertResult =
  | { ok: true }
  /** The server refused the data itself (check or foreign-key violation): retrying won't help. */
  | { ok: false; kind: 'rejected'; message: string }
  /** Network, server or auth trouble: keep the rows dirty and retry later. */
  | { ok: false; kind: 'transient'; message: string };

/** A failure that should stop this sync run and be retried later. */
export class SyncError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SyncError';
  }
}
