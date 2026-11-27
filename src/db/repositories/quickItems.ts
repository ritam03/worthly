import { and, asc, eq, isNull } from 'drizzle-orm';

import { newId } from '@/lib/uuid';

import { notifyLocalWrite } from '../changes';
import { created, nowIso, touched } from '../clock';
import { quickItems, type QuickItem } from '../schema';
import type { AppDb } from '../types';

export type NewQuickItem = {
  userId: string;
  categoryId: string;
  name: string;
  defaultAmountPaise?: number | null;
  defaultDurationMinutes?: number | null;
  sortOrder?: number;
};
export type QuickItemPatch = Partial<
  Pick<
    QuickItem,
    'name' | 'categoryId' | 'defaultAmountPaise' | 'defaultDurationMinutes' | 'sortOrder'
  >
>;

export function listQuickItems(db: AppDb, categoryId: string): QuickItem[] {
  return db
    .select()
    .from(quickItems)
    .where(and(eq(quickItems.categoryId, categoryId), isNull(quickItems.deletedAt)))
    .orderBy(asc(quickItems.sortOrder), asc(quickItems.name))
    .all();
}

export function createQuickItem(db: AppDb, input: NewQuickItem): QuickItem {
  const row = db
    .insert(quickItems)
    .values({ id: newId(), ...input, name: input.name.trim(), ...created() })
    .returning()
    .get();
  notifyLocalWrite();
  return row;
}

export function updateQuickItem(db: AppDb, id: string, patch: QuickItemPatch): void {
  db.update(quickItems)
    .set({ ...patch, ...touched() })
    .where(eq(quickItems.id, id))
    .run();
  notifyLocalWrite();
}

export function deleteQuickItem(db: AppDb, id: string): void {
  db.update(quickItems)
    .set({ deletedAt: nowIso(), ...touched() })
    .where(eq(quickItems.id, id))
    .run();
  notifyLocalWrite();
}
