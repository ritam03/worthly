import type { ChangesQuery, RemoteStore, UpsertResult } from '../remote';
import type { SqlRow, SyncTableName, SyncTableSpec } from '../tables';

/**
 * In-memory stand-in for Supabase that copies the server trigger's behavior
 * (DATA_MODEL.md section 5): stale updates are ignored, user_id and created_at never change,
 * and every accepted write gets a new, strictly increasing server_updated_at in Postgres
 * format ("...+00:00" with microseconds). Test-only.
 */
export class FakeRemote implements RemoteStore {
  userId: string | null;
  tables = new Map<SyncTableName, Map<string, SqlRow>>();
  /** Set to make the next calls fail like a dropped connection. */
  offline = false;
  /** Optional per-row validation, like a Postgres CHECK constraint. */
  rejectRow?: (spec: SyncTableSpec, row: SqlRow) => string | undefined;
  /** Called before an upsert is applied (lets a test edit the phone "mid-flight"). */
  beforeUpsert?: () => void;
  upsertCalls = 0;
  private clock = Date.parse('2026-11-18T00:00:00.000Z');
  private micros = 0;

  constructor(userId: string | null) {
    this.userId = userId;
  }

  async getUserId() {
    return this.userId;
  }

  table(name: SyncTableName): Map<string, SqlRow> {
    let table = this.tables.get(name);
    if (!table) {
      table = new Map();
      this.tables.set(name, table);
    }
    return table;
  }

  /** Postgres-style now(): microsecond precision, "+00:00" suffix, always increasing. */
  private now(): string {
    this.micros += 7;
    if (this.micros >= 1000) {
      this.clock += 1;
      this.micros = 0;
    }
    const iso = new Date(this.clock).toISOString(); // ...sss Z
    return `${iso.slice(0, 23)}${String(this.micros).padStart(3, '0')}+00:00`;
  }

  /** Advance the server clock (simulates time passing between syncs). */
  advance(ms: number) {
    this.clock += ms;
  }

  /** Server-side write, as if another phone (or the sign-up trigger) wrote it. */
  serverWrite(spec: SyncTableSpec, row: SqlRow) {
    this.table(spec.name).set(String(row[spec.pk]), { ...row, server_updated_at: this.now() });
  }

  async upsert(spec: SyncTableSpec, rows: SqlRow[]): Promise<UpsertResult> {
    this.upsertCalls++;
    this.beforeUpsert?.();
    if (this.offline) return { ok: false, kind: 'transient', message: 'Network request failed' };
    for (const row of rows) {
      const problem = this.rejectRow?.(spec, row);
      if (problem) return { ok: false, kind: 'rejected', message: problem };
    }
    const table = this.table(spec.name);
    for (const row of rows) {
      const key = String(row[spec.pk]);
      const existing = table.get(key);
      if (existing && Date.parse(String(row.updated_at)) < Date.parse(String(existing.updated_at)))
        continue; // stale write: the trigger returns null
      table.set(key, {
        ...row,
        user_id: existing?.user_id ?? row.user_id,
        created_at: existing?.created_at ?? row.created_at,
        server_updated_at: this.now(),
      });
    }
    return { ok: true };
  }

  async fetchChanges(spec: SyncTableSpec, { since, after, limit }: ChangesQuery) {
    if (this.offline) throw new Error('Network request failed');
    const key = (r: SqlRow) => String(r[spec.pk]);
    const ts = (r: SqlRow) => String(r.server_updated_at);
    // Same-format strings sort chronologically
    return [...this.table(spec.name).values()]
      .filter((r) => r.user_id === this.userId)
      .filter((r) => since === null || Date.parse(ts(r)) >= Date.parse(since))
      .filter(
        (r) =>
          after === null ||
          ts(r) > after.serverUpdatedAt ||
          (ts(r) === after.serverUpdatedAt && key(r) > after.pk),
      )
      .sort((a, b) => (ts(a) === ts(b) ? (key(a) < key(b) ? -1 : 1) : ts(a) < ts(b) ? -1 : 1))
      .slice(0, limit)
      .map((r) => ({ ...r }));
  }
}
