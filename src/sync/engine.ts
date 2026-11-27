import { sql } from 'drizzle-orm';

import { ensureLocalOwner, markInitialSyncDone } from '@/db/repositories/syncState';
import type { AppDb } from '@/db/types';

import { pullTable } from './pull';
import { pushTable } from './push';
import { SyncError, type RemoteStore } from './remote';
import { SYNC_TABLES } from './tables';

export type SyncOutcome =
  | { ok: true; pushed: number; pulled: number; ownerChanged: boolean }
  | { ok: false; reason: 'signed-out' }
  | { ok: false; reason: 'failed'; message: string };

export type SyncCounts = {
  /** Rows waiting to upload. */
  pending: number;
  /** Rows the server rejected ("needs attention" in Settings → Sync). */
  needsAttention: number;
};

/**
 * Runs sync: upload every table in parent-first order, then download every table.
 * Only one run at a time (a lock); a request during a run sets a "run again" flag
 * (SYNC_AND_SECURITY.md section 3). Knows nothing about the UI or about when to run:
 * the scheduler decides that.
 */
export class SyncEngine {
  private running: Promise<SyncOutcome> | null = null;
  private runAgain = false;

  constructor(
    private readonly db: AppDb,
    private readonly remote: RemoteStore,
  ) {}

  get isRunning(): boolean {
    return this.running !== null;
  }

  /** Resolves when no sync is running (sign-out waits for this before wiping local data). */
  async whenIdle(): Promise<void> {
    while (this.running) await this.running.catch(() => undefined);
  }

  /** Starts a sync, or joins the current one and queues one more run after it. */
  requestSync(): Promise<SyncOutcome> {
    if (this.running) {
      this.runAgain = true;
      return this.running;
    }
    this.running = this.loop().finally(() => {
      this.running = null;
    });
    return this.running;
  }

  private async loop(): Promise<SyncOutcome> {
    let outcome: SyncOutcome;
    do {
      this.runAgain = false;
      outcome = await this.runOnce();
    } while (this.runAgain && outcome.ok);
    return outcome;
  }

  private async runOnce(): Promise<SyncOutcome> {
    try {
      const userId = await this.remote.getUserId();
      if (!userId) return { ok: false, reason: 'signed-out' };
      const ownerChanged = ensureLocalOwner(this.db, userId);

      let pushed = 0;
      for (const spec of SYNC_TABLES) pushed += await pushTable(this.db, this.remote, spec);
      let pulled = 0;
      for (const spec of SYNC_TABLES) pulled += await pullTable(this.db, this.remote, spec);
      markInitialSyncDone(this.db);
      return { ok: true, pushed, pulled, ownerChanged };
    } catch (error) {
      const message =
        error instanceof SyncError || error instanceof Error ? error.message : String(error);
      return { ok: false, reason: 'failed', message };
    }
  }

  /** Counts for the sync badge: ⏳ Pending (N) and ⚠️ Needs attention (N). */
  counts(): SyncCounts {
    let pending = 0;
    let needsAttention = 0;
    for (const spec of SYNC_TABLES) {
      const row = this.db.get<{ pending: number | null; attention: number | null }>(
        sql`SELECT SUM(dirty = 1 AND sync_error IS NULL) AS pending, SUM(sync_error IS NOT NULL) AS attention FROM ${sql.identifier(spec.name)}`,
      );
      pending += row.pending ?? 0;
      needsAttention += row.attention ?? 0;
    }
    return { pending, needsAttention };
  }
}
