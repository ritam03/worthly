import { and, between, desc, eq, isNull } from 'drizzle-orm';

import type { DateRange } from '@/domain/dates';
import { newId } from '@/lib/uuid';

import { notifyLocalWrite } from '../changes';
import { created, nowIso, touched } from '../clock';
import { timeEntries, type TimeEntry } from '../schema';
import type { AppDb } from '../types';

export type NewTimeEntry = {
  userId: string;
  categoryId: string;
  durationMinutes: number;
  activity?: string | null;
  entryDate: string;
};
export type TimeEntryPatch = Partial<
  Pick<TimeEntry, 'categoryId' | 'durationMinutes' | 'activity' | 'entryDate'>
>;

/** Time entries in a date range (inclusive), newest day first, then newest entry first. */
export function listTimeEntries(db: AppDb, range: DateRange): TimeEntry[] {
  return db
    .select()
    .from(timeEntries)
    .where(
      and(isNull(timeEntries.deletedAt), between(timeEntries.entryDate, range.start, range.end)),
    )
    .orderBy(desc(timeEntries.entryDate), desc(timeEntries.createdAt))
    .all();
}

export function getTimeEntry(db: AppDb, id: string): TimeEntry | undefined {
  return db.select().from(timeEntries).where(eq(timeEntries.id, id)).get();
}

export function createTimeEntry(db: AppDb, input: NewTimeEntry): TimeEntry {
  const row = db
    .insert(timeEntries)
    .values({ id: newId(), ...input, activity: input.activity?.trim() || null, ...created() })
    .returning()
    .get();
  notifyLocalWrite();
  return row;
}

export function updateTimeEntry(db: AppDb, id: string, patch: TimeEntryPatch): void {
  db.update(timeEntries)
    .set({ ...patch, ...touched() })
    .where(eq(timeEntries.id, id))
    .run();
  notifyLocalWrite();
}

export function deleteTimeEntry(db: AppDb, id: string): void {
  db.update(timeEntries)
    .set({ deletedAt: nowIso(), ...touched() })
    .where(eq(timeEntries.id, id))
    .run();
  notifyLocalWrite();
}

export function restoreTimeEntry(db: AppDb, id: string): void {
  db.update(timeEntries)
    .set({ deletedAt: null, ...touched() })
    .where(eq(timeEntries.id, id))
    .run();
  notifyLocalWrite();
}
