import { and, asc, count, eq, isNull, sql } from 'drizzle-orm';

import { newId } from '@/lib/uuid';

import { notifyLocalWrite } from '../changes';
import { created, nowIso, touched } from '../clock';
import { budgets, categories, expenses, quickItems, timeEntries, type Category } from '../schema';
import type { AppDb } from '../types';

export type CategoryKind = Category['kind'];
export type NewCategory = {
  userId: string;
  kind: CategoryKind;
  name: string;
  icon?: string;
  color?: string;
  sortOrder?: number;
};
export type CategoryPatch = Partial<
  Pick<Category, 'name' | 'icon' | 'color' | 'sortOrder' | 'isArchived'>
>;

/** Active (not deleted) categories of one kind, in the user's order. */
export function listCategories(
  db: AppDb,
  kind: CategoryKind,
  { includeArchived = false } = {},
): Category[] {
  return db
    .select()
    .from(categories)
    .where(
      and(
        eq(categories.kind, kind),
        isNull(categories.deletedAt),
        includeArchived ? undefined : eq(categories.isArchived, false),
      ),
    )
    .orderBy(asc(categories.sortOrder), asc(categories.name))
    .all();
}

export function getCategory(db: AppDb, id: string): Category | undefined {
  return db.select().from(categories).where(eq(categories.id, id)).get();
}

export function createCategory(db: AppDb, input: NewCategory): Category {
  const row = db
    .insert(categories)
    .values({ id: newId(), ...input, name: input.name.trim(), ...created() })
    .returning()
    .get();
  notifyLocalWrite();
  return row;
}

export function updateCategory(db: AppDb, id: string, patch: CategoryPatch): void {
  const name = patch.name === undefined ? {} : { name: patch.name.trim() };
  db.update(categories)
    .set({ ...patch, ...name, ...touched() })
    .where(eq(categories.id, id))
    .run();
  notifyLocalWrite();
}

export type CategoryWithCounts = Category & { quickItemCount: number };

/** Like listCategories, plus how many quick items each has (for the settings list). */
export function listCategoriesWithCounts(
  db: AppDb,
  kind: CategoryKind,
  { includeArchived = false } = {},
): CategoryWithCounts[] {
  const rows = listCategories(db, kind, { includeArchived });
  const counts = new Map(
    db
      .select({ categoryId: quickItems.categoryId, n: count() })
      .from(quickItems)
      .where(isNull(quickItems.deletedAt))
      .groupBy(quickItems.categoryId)
      .all()
      .map((r) => [r.categoryId, r.n]),
  );
  return rows.map((c) => ({ ...c, quickItemCount: counts.get(c.id) ?? 0 }));
}

/** Active expenses or time entries that use this category. */
export function countCategoryEntries(db: AppDb, category: Pick<Category, 'id' | 'kind'>): number {
  const table = category.kind === 'money' ? expenses : timeEntries;
  return (
    db
      .select({ n: count() })
      .from(table)
      .where(and(eq(table.categoryId, category.id), isNull(table.deletedAt)))
      .get()?.n ?? 0
  );
}

/** Saves a new order: sortOrder = position. Only rows whose position changed are touched. */
export function reorderCategories(db: AppDb, orderedIds: string[]): void {
  db.transaction((tx) => {
    orderedIds.forEach((id, index) => {
      tx.update(categories)
        .set({ sortOrder: index, ...touched() })
        .where(and(eq(categories.id, id), sql`${categories.sortOrder} <> ${index}`))
        .run();
    });
  });
  notifyLocalWrite();
}

/**
 * Soft delete (ADR-10) of a category with no entries. Refuses when entries exist: the caller must
 * move them (deleteCategoryMovingEntries) or archive instead, so past data is never lost (US-C2).
 * Its quick items and budget go with it.
 */
export function deleteCategory(db: AppDb, id: string): void {
  const category = getCategory(db, id);
  if (!category) return;
  if (countCategoryEntries(db, category) > 0) {
    throw new Error('Category has entries: move them or archive the category instead');
  }
  db.transaction((tx) => softDeleteCategoryAndChildren(tx as unknown as AppDb, id));
  notifyLocalWrite();
}

/**
 * "Move N entries to another category" (US-C2): moves its entries and quick items to `targetId`
 * (same kind), removes its budget (the target keeps its own), then soft-deletes it. One transaction.
 */
export function deleteCategoryMovingEntries(db: AppDb, id: string, targetId: string): void {
  const source = getCategory(db, id);
  const target = getCategory(db, targetId);
  if (!source || !target || source.id === target.id) throw new Error('Invalid target category');
  if (source.kind !== target.kind) throw new Error('Target must be the same kind');
  const entries = source.kind === 'money' ? expenses : timeEntries;

  db.transaction((tx) => {
    tx.update(entries)
      .set({ categoryId: targetId, ...touched() })
      .where(and(eq(entries.categoryId, id), isNull(entries.deletedAt)))
      .run();
    tx.update(quickItems)
      .set({ categoryId: targetId, ...touched() })
      .where(and(eq(quickItems.categoryId, id), isNull(quickItems.deletedAt)))
      .run();
    softDeleteCategoryAndChildren(tx as unknown as AppDb, id);
  });
  notifyLocalWrite();
}

function softDeleteCategoryAndChildren(db: AppDb, id: string): void {
  const now = nowIso();
  db.update(quickItems)
    .set({ deletedAt: now, ...touched() })
    .where(and(eq(quickItems.categoryId, id), isNull(quickItems.deletedAt)))
    .run();
  db.update(budgets)
    .set({ deletedAt: now, ...touched() })
    .where(and(eq(budgets.categoryId, id), isNull(budgets.deletedAt)))
    .run();
  db.update(categories)
    .set({ deletedAt: now, ...touched() })
    .where(eq(categories.id, id))
    .run();
}

/** Next position at the end of a list, for new categories. */
export function nextCategorySortOrder(db: AppDb, kind: CategoryKind): number {
  const row = db
    .select({ max: sql<number | null>`max(${categories.sortOrder})` })
    .from(categories)
    .where(and(eq(categories.kind, kind), isNull(categories.deletedAt)))
    .get();
  return (row?.max ?? -1) + 1;
}
