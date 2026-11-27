import type { PostgrestError, SupabaseClient } from '@supabase/supabase-js';

import { SyncError, type ChangesQuery, type RemoteStore, type UpsertResult } from './remote';
import type { SqlRow, SyncTableSpec } from './tables';

/**
 * Postgres error classes that mean "this data can never be accepted": 22 (data exception,
 * e.g. value too long) and 23 (integrity: check, foreign key, not null), plus 42501
 * (row-level security refused the row). Everything else is treated as temporary.
 */
export function isDataRejection(error: Pick<PostgrestError, 'code'>): boolean {
  return /^2[23]/.test(error.code ?? '') || error.code === '42501';
}

/** Quotes a value for a PostgREST logic filter (timestamps contain ':', '.' and '+'). */
const quote = (value: string) => `"${value.replace(/["\\]/g, '\\$&')}"`;

/** The real cloud: Supabase Postgres through PostgREST, protected by Row Level Security. */
export class SupabaseRemote implements RemoteStore {
  constructor(private readonly supabase: SupabaseClient) {}

  /** Reads the stored session (no network). Unverified emails do not sync (SYNC §7). */
  async getUserId(): Promise<string | null> {
    const { data } = await this.supabase.auth.getSession();
    const user = data.session?.user;
    if (!user || !user.email_confirmed_at) return null;
    return user.id;
  }

  async upsert(spec: SyncTableSpec, rows: SqlRow[]): Promise<UpsertResult> {
    const { error } = await this.supabase.from(spec.name).upsert(rows, { onConflict: spec.pk });
    if (!error) return { ok: true };
    return {
      ok: false,
      kind: isDataRejection(error) ? 'rejected' : 'transient',
      message: error.message,
    };
  }

  async fetchChanges(
    spec: SyncTableSpec,
    { since, after, limit }: ChangesQuery,
  ): Promise<SqlRow[]> {
    let query = this.supabase
      .from(spec.name)
      .select([...spec.columns, 'server_updated_at'].join(','))
      .order('server_updated_at', { ascending: true })
      .order(spec.pk, { ascending: true })
      .limit(limit);
    if (since) query = query.gte('server_updated_at', since);
    if (after) {
      const ts = quote(after.serverUpdatedAt);
      query = query.or(
        `server_updated_at.gt.${ts},and(server_updated_at.eq.${ts},${spec.pk}.gt.${quote(after.pk)})`,
      );
    }
    const { data, error } = await query;
    if (error) throw new SyncError(error.message);
    return (data ?? []) as unknown as SqlRow[];
  }
}
