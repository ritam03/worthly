import { asc, eq, isNull } from 'drizzle-orm';

import { budgetId } from '@/lib/uuid';

import { notifyLocalWrite } from '../changes';
import { created, nowIso, touched } from '../clock';
import { budgets, type Budget } from '../schema';
import type { AppDb } from '../types';

/** Active budgets. The overall budget (categoryId null) sorts first. */
export function listBudgets(db: AppDb): Budget[] {
  return db
    .select()
    .from(budgets)
    .where(isNull(budgets.deletedAt))
    .orderBy(asc(budgets.categoryId))
    .all();
}

/**
 * Sets the monthly budget for a category (or the overall budget when categoryId is null).
 * The ID is deterministic, so two phones setting "Food ₹4,000" edit the same row and the
 * latest edit wins (DATA_MODEL.md section 6). Setting a removed budget brings it back.
 */
export function setBudget(
  db: AppDb,
  userId: string,
  categoryId: string | null,
  amountPaise: number,
): Budget {
  const id = budgetId(userId, categoryId);
  const row = db
    .insert(budgets)
    .values({ id, userId, categoryId, amountPaise, period: 'monthly', ...created() })
    .onConflictDoUpdate({ target: budgets.id, set: { amountPaise, deletedAt: null, ...touched() } })
    .returning()
    .get();
  notifyLocalWrite();
  return row;
}

export function removeBudget(db: AppDb, userId: string, categoryId: string | null): void {
  db.update(budgets)
    .set({ deletedAt: nowIso(), ...touched() })
    .where(eq(budgets.id, budgetId(userId, categoryId)))
    .run();
  notifyLocalWrite();
}
