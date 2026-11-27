import { and, between, desc, eq, isNull } from 'drizzle-orm';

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

/** Expenses in a date range (inclusive), newest day first, then newest entry first. */
export function listExpenses(db: AppDb, range: DateRange): Expense[] {
  return db
    .select()
    .from(expenses)
    .where(and(isNull(expenses.deletedAt), between(expenses.entryDate, range.start, range.end)))
    .orderBy(desc(expenses.entryDate), desc(expenses.createdAt))
    .all();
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
    .set({ ...patch, ...touched() })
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
