import { and, between, count, desc, eq, gte, isNull, sum } from 'drizzle-orm';

import type { DateRange } from '@/domain/dates';
import { newId } from '@/lib/uuid';

import { notifyLocalWrite } from '../changes';
import { created, nowIso, touched } from '../clock';
import { expenses, type Expense } from '../schema';
import type { AppDb } from '../types';

export type NewExpense = {
  userId: string;
  categoryId: string;
  amountPaise: number;
  note?: string | null;
  entryDate: string;
};
export type ExpensePatch = Partial<
  Pick<Expense, 'categoryId' | 'amountPaise' | 'note' | 'entryDate'>
>;

export type ExpenseFilter = { categoryId?: string | null };

/**
 * Expenses in a date range (inclusive; null = all time), optionally in one category. Newest day
 * first, then newest entry first.
 */
export function listExpenses(
  db: AppDb,
  range: DateRange | null,
  { categoryId }: ExpenseFilter = {},
): Expense[] {
  return db
    .select()
    .from(expenses)
    .where(
      and(
        isNull(expenses.deletedAt),
        range ? between(expenses.entryDate, range.start, range.end) : undefined,
        categoryId ? eq(expenses.categoryId, categoryId) : undefined,
      ),
    )
    .orderBy(desc(expenses.entryDate), desc(expenses.createdAt))
    .all();
}

/** The newest expenses, for Home's "Recent". */
export function recentExpenses(db: AppDb, limit: number): Expense[] {
  return db
    .select()
    .from(expenses)
    .where(isNull(expenses.deletedAt))
    .orderBy(desc(expenses.entryDate), desc(expenses.createdAt))
    .limit(limit)
    .all();
}

/** Total paise spent in a date range (inclusive). */
export function totalExpenses(db: AppDb, range: DateRange): number {
  const row = db
    .select({ total: sum(expenses.amountPaise) })
    .from(expenses)
    .where(and(isNull(expenses.deletedAt), between(expenses.entryDate, range.start, range.end)))
    .get();
  // SQLite SUM of integers is an integer; Drizzle hands it back as a string or null
  return Number(row?.total ?? 0);
}

/** How many expenses each category has on or after `since` ('YYYY-MM-DD'): "most used first". */
export function expenseCountsByCategory(db: AppDb, since: string): Map<string, number> {
  const rows = db
    .select({ categoryId: expenses.categoryId, n: count() })
    .from(expenses)
    .where(and(isNull(expenses.deletedAt), gte(expenses.entryDate, since)))
    .groupBy(expenses.categoryId)
    .all();
  return new Map(rows.map((r) => [r.categoryId, r.n]));
}

/** True once the user has logged any expense (Home switches from its first-run state). */
export function hasExpenses(db: AppDb): boolean {
  return (
    (db.select({ n: count() }).from(expenses).where(isNull(expenses.deletedAt)).get()?.n ?? 0) > 0
  );
}

export function getExpense(db: AppDb, id: string): Expense | undefined {
  return db.select().from(expenses).where(eq(expenses.id, id)).get();
}

export function createExpense(db: AppDb, input: NewExpense): Expense {
  const row = db
    .insert(expenses)
    .values({ id: newId(), ...input, note: input.note?.trim() || null, ...created() })
    .returning()
    .get();
  notifyLocalWrite();
  return row;
}

export function updateExpense(db: AppDb, id: string, patch: ExpensePatch): void {
  db.update(expenses)
    .set({
      ...patch,
      ...(patch.note === undefined ? {} : { note: patch.note?.trim() || null }),
      ...touched(),
    })
    .where(eq(expenses.id, id))
    .run();
  notifyLocalWrite();
}

/** Soft delete. restoreExpense() undoes it (the Undo in the snackbar, UX_FLOWS principle 6). */
export function deleteExpense(db: AppDb, id: string): void {
  db.update(expenses)
    .set({ deletedAt: nowIso(), ...touched() })
    .where(eq(expenses.id, id))
    .run();
  notifyLocalWrite();
}

export function restoreExpense(db: AppDb, id: string): void {
  db.update(expenses)
    .set({ deletedAt: null, ...touched() })
    .where(eq(expenses.id, id))
    .run();
  notifyLocalWrite();
}

/** Paise spent per category in a date range (inclusive), for budget progress. */
export function spentByCategory(db: AppDb, range: DateRange): Map<string, number> {
  const rows = db
    .select({ categoryId: expenses.categoryId, total: sum(expenses.amountPaise) })
    .from(expenses)
    .where(and(isNull(expenses.deletedAt), between(expenses.entryDate, range.start, range.end)))
    .groupBy(expenses.categoryId)
    .all();
  return new Map(rows.map((r) => [r.categoryId, Number(r.total ?? 0)]));
}

/** Paise spent per day in a date range (inclusive), for "spend over time". */
export function expenseTotalsByDay(db: AppDb, range: DateRange): Map<string, number> {
  const rows = db
    .select({ day: expenses.entryDate, total: sum(expenses.amountPaise) })
    .from(expenses)
    .where(and(isNull(expenses.deletedAt), between(expenses.entryDate, range.start, range.end)))
    .groupBy(expenses.entryDate)
    .all();
  return new Map(rows.map((r) => [r.day, Number(r.total ?? 0)]));
}

/** The largest expenses in a range (newest first among equal amounts): "Top 5 expenses". */
export function topExpenses(db: AppDb, range: DateRange, limit: number): Expense[] {
  return db
    .select()
    .from(expenses)
    .where(and(isNull(expenses.deletedAt), between(expenses.entryDate, range.start, range.end)))
    .orderBy(desc(expenses.amountPaise), desc(expenses.entryDate), desc(expenses.createdAt))
    .limit(limit)
    .all();
}
