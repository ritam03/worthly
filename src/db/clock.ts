/** Current time as ISO-8601 UTC ("2026-11-18T15:02:11.123Z"). The single clock for writes. */
export function nowIso(): string {
  return new Date().toISOString();
}

/** Fields every local write sets: newer edit time, queued for upload, old sync error cleared. */
export function touched(): { updatedAt: string; dirty: true; syncError: null } {
  return { updatedAt: nowIso(), dirty: true, syncError: null };
}

/** Fields for a brand-new row. */
export function created(): { createdAt: string; updatedAt: string; dirty: true; syncError: null } {
  const now = nowIso();
  return { createdAt: now, updatedAt: now, dirty: true, syncError: null };
}
