/**
 * Categories and quick items for screens: live reads plus actions that fill in the signed-in user.
 * Screens call these; only src/db touches SQLite (ARCHITECTURE §5).
 */
import { db } from '@/db/client';
import {
  countCategoryEntries,
  createCategory,
  deleteCategory,
  deleteCategoryMovingEntries,
  getCategory,
  listCategories,
  listCategoriesWithCounts,
  nextCategorySortOrder,
  reorderCategories,
  updateCategory,
  type CategoryKind,
  type CategoryPatch,
} from '@/db/repositories/categories';
import {
  createQuickItem,
  deleteQuickItem,
  listQuickItems,
  updateQuickItem,
  type QuickItemPatch,
} from '@/db/repositories/quickItems';
import { cleanName } from '@/domain/categories';
import { useLiveData } from '@/features/useLiveData';
import { useAuth } from '@/store/auth';

export type { CategoryKind };

function currentUserId(): string {
  const userId = useAuth.getState().userId;
  if (!userId) throw new Error('Not signed in');
  return userId;
}

export function useCategoryList(kind: CategoryKind) {
  return useLiveData(() => {
    const all = listCategoriesWithCounts(db, kind, { includeArchived: true });
    return {
      active: all.filter((c) => !c.isArchived),
      archived: all.filter((c) => c.isArchived),
    };
  });
}

/** Category plus everything its editor needs. Undefined for "new" or a deleted id. */
export function useCategoryDetails(id: string | undefined) {
  return useLiveData(() => {
    const category = id ? getCategory(db, id) : undefined;
    if (!category || category.deletedAt) return undefined;
    return {
      category,
      quickItems: listQuickItems(db, category.id),
      entryCount: countCategoryEntries(db, category),
      /** Same-kind categories it could hand its entries to. */
      moveTargets: listCategories(db, category.kind).filter((c) => c.id !== category.id),
      siblings: listCategories(db, category.kind, { includeArchived: true }),
    };
  });
}

/** All active and archived categories of a kind (for name uniqueness on "new"). */
export function useCategoryNames(kind: CategoryKind) {
  return useLiveData(() => listCategories(db, kind, { includeArchived: true }));
}

export function addCategory(input: {
  kind: CategoryKind;
  name: string;
  icon: string;
  color: string;
}) {
  return createCategory(db, {
    userId: currentUserId(),
    kind: input.kind,
    name: cleanName(input.name),
    icon: input.icon,
    color: input.color,
    sortOrder: nextCategorySortOrder(db, input.kind),
  });
}

export function saveCategory(id: string, patch: CategoryPatch) {
  updateCategory(
    db,
    id,
    patch.name === undefined ? patch : { ...patch, name: cleanName(patch.name) },
  );
}

export const setCategoryArchived = (id: string, archived: boolean) =>
  updateCategory(db, id, { isArchived: archived });

export const saveCategoryOrder = (orderedIds: string[]) => reorderCategories(db, orderedIds);

export const removeCategory = (id: string) => deleteCategory(db, id);

export const removeCategoryMovingEntries = (id: string, targetId: string) =>
  deleteCategoryMovingEntries(db, id, targetId);

export function addQuickItem(input: {
  categoryId: string;
  name: string;
  defaultAmountPaise?: number | null;
  defaultDurationMinutes?: number | null;
}) {
  return createQuickItem(db, {
    userId: currentUserId(),
    ...input,
    name: cleanName(input.name),
  });
}

export function saveQuickItem(id: string, patch: QuickItemPatch) {
  updateQuickItem(
    db,
    id,
    patch.name === undefined ? patch : { ...patch, name: cleanName(patch.name) },
  );
}

export const removeQuickItem = (id: string) => deleteQuickItem(db, id);
