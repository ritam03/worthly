import { and, between, count, desc, eq, gte, isNull, sum } from 'drizzle-orm';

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

export type TimeEntryFilter = { categoryId?: string | null };

/**
 * Time entries in a date range (inclusive; null = all time), optionally in one category. Newest
 * day first, then newest entry first.
 */
export function listTimeEntries(
  db: AppDb,
  range: DateRange | null,
  { categoryId }: TimeEntryFilter = {},
): TimeEntry[] {
  return db
    .select()
    .from(timeEntries)
    .where(
      and(
        isNull(timeEntries.deletedAt),
        range ? between(timeEntries.entryDate, range.start, range.end) : undefined,
        categoryId ? eq(timeEntries.categoryId, categoryId) : undefined,
      ),
    )
    .orderBy(desc(timeEntries.entryDate), desc(timeEntries.createdAt))
    .all();
}

/** The newest time entries, for Home's "Recent". */
export function recentTimeEntries(db: AppDb, limit: number): TimeEntry[] {
  return db
    .select()
    .from(timeEntries)
    .where(isNull(timeEntries.deletedAt))
    .orderBy(desc(timeEntries.entryDate), desc(timeEntries.createdAt))
    .limit(limit)
    .all();
}

/** Total minutes logged in a date range (inclusive). */
export function totalMinutes(db: AppDb, range: DateRange): number {
  const row = db
    .select({ total: sum(timeEntries.durationMinutes) })
    .from(timeEntries)
    .where(
      and(isNull(timeEntries.deletedAt), between(timeEntries.entryDate, range.start, range.end)),
    )
    .get();
  return Number(row?.total ?? 0);
}

/**
 * Minutes logged per day across all categories (null range = all time), for the 24h check: the
 * list may be filtered to one category, but "over 24 hours" is about the whole day.
 */
export function minutesByDay(db: AppDb, range: DateRange | null): Map<string, number> {
  const rows = db
    .select({ day: timeEntries.entryDate, total: sum(timeEntries.durationMinutes) })
    .from(timeEntries)
    .where(
      and(
        isNull(timeEntries.deletedAt),
        range ? between(timeEntries.entryDate, range.start, range.end) : undefined,
      ),
    )
    .groupBy(timeEntries.entryDate)
    .all();
  return new Map(rows.map((r) => [r.day, Number(r.total ?? 0)]));
}

/** How many time entries each category has on or after `since`: "most used first". */
export function timeCountsByCategory(db: AppDb, since: string): Map<string, number> {
  const rows = db
    .select({ categoryId: timeEntries.categoryId, n: count() })
    .from(timeEntries)
    .where(and(isNull(timeEntries.deletedAt), gte(timeEntries.entryDate, since)))
    .groupBy(timeEntries.categoryId)
    .all();
  return new Map(rows.map((r) => [r.categoryId, r.n]));
}

export function hasTimeEntries(db: AppDb): boolean {
  return (
    (db.select({ n: count() }).from(timeEntries).where(isNull(timeEntries.deletedAt)).get()?.n ??
      0) > 0
  );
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
    .set({
      ...patch,
      ...(patch.activity === undefined ? {} : { activity: patch.activity?.trim() || null }),
      ...touched(),
    })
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

/** Minutes per category in a date range (inclusive), for the hours donut. */
export function minutesByCategory(db: AppDb, range: DateRange): Map<string, number> {
  const rows = db
    .select({ categoryId: timeEntries.categoryId, total: sum(timeEntries.durationMinutes) })
    .from(timeEntries)
    .where(
      and(isNull(timeEntries.deletedAt), between(timeEntries.entryDate, range.start, range.end)),
    )
    .groupBy(timeEntries.categoryId)
    .all();
  return new Map(rows.map((r) => [r.categoryId, Number(r.total ?? 0)]));
}

/** Minutes per day per category in a range, for the stacked bars. */
export function minutesByDayAndCategory(
  db: AppDb,
  range: DateRange,
): Map<string, Map<string, number>> {
  const rows = db
    .select({
      day: timeEntries.entryDate,
      categoryId: timeEntries.categoryId,
      total: sum(timeEntries.durationMinutes),
    })
    .from(timeEntries)
    .where(
      and(isNull(timeEntries.deletedAt), between(timeEntries.entryDate, range.start, range.end)),
    )
    .groupBy(timeEntries.entryDate, timeEntries.categoryId)
    .all();
  const byCategory = new Map<string, Map<string, number>>();
  for (const r of rows) {
    const days = byCategory.get(r.categoryId) ?? new Map<string, number>();
    days.set(r.day, Number(r.total ?? 0));
    byCategory.set(r.categoryId, days);
  }
  return byCategory;
}
