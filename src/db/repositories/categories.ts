import { and, asc, eq, isNull } from 'drizzle-orm';

import { newId } from '@/lib/uuid';

import { notifyLocalWrite } from '../changes';
import { created, nowIso, touched } from '../clock';
import { categories, type Category } from '../schema';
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

/** Soft delete (ADR-10). Moving or archiving its entries first is the caller's job (DATA_MODEL §3). */
export function deleteCategory(db: AppDb, id: string): void {
  db.update(categories)
    .set({ deletedAt: nowIso(), ...touched() })
    .where(eq(categories.id, id))
    .run();
  notifyLocalWrite();
}
