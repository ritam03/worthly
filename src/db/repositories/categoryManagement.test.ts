import { onDataChanged, onLocalWrite } from '../changes';
import { createTestDb } from '../testing/createTestDb';
import type { AppDb } from '../types';
import { listBudgets, setBudget } from './budgets';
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
} from './categories';
import { createExpense, deleteExpense, listExpenses } from './expenses';
import { createQuickItem, listQuickItems } from './quickItems';
import { createTimeEntry } from './timeEntries';

const USER = '11111111-1111-4111-8111-111111111111';
const NOV = { start: '2026-11-01', end: '2026-11-30' };

let db: AppDb;
beforeEach(() => {
  db = createTestDb();
});

const money = (name: string, sortOrder = 0) =>
  createCategory(db, { userId: USER, kind: 'money', name, sortOrder });
const spend = (categoryId: string, amountPaise = 1000) =>
  createExpense(db, { userId: USER, categoryId, amountPaise, entryDate: '2026-11-18' });

describe('category management', () => {
  it('lists categories with their quick item counts', () => {
    const food = money('Food');
    money('Rent', 1);
    createQuickItem(db, {
      userId: USER,
      categoryId: food.id,
      name: 'Chai',
      defaultAmountPaise: 1500,
    });
    createQuickItem(db, { userId: USER, categoryId: food.id, name: 'Lunch' });
    expect(listCategoriesWithCounts(db, 'money').map((c) => [c.name, c.quickItemCount])).toEqual([
      ['Food', 2],
      ['Rent', 0],
    ]);
  });

  it('counts only active entries of the right kind', () => {
    const food = money('Food');
    spend(food.id);
    deleteExpense(db, spend(food.id).id);
    expect(countCategoryEntries(db, food)).toBe(1);

    const sleep = createCategory(db, { userId: USER, kind: 'time', name: 'Sleep' });
    createTimeEntry(db, {
      userId: USER,
      categoryId: sleep.id,
      durationMinutes: 60,
      entryDate: '2026-11-18',
    });
    expect(countCategoryEntries(db, sleep)).toBe(1);
  });

  it('reorders by position and places new categories at the end', () => {
    const a = money('A', 0);
    const b = money('B', 1);
    const c = money('C', 2);
    reorderCategories(db, [c.id, a.id, b.id]);
    expect(listCategories(db, 'money').map((x) => x.name)).toEqual(['C', 'A', 'B']);
    expect(nextCategorySortOrder(db, 'money')).toBe(3);
    expect(nextCategorySortOrder(db, 'time')).toBe(0);
  });

  it('refuses to delete a category that still has entries (past data is never lost)', () => {
    const food = money('Food');
    spend(food.id);
    expect(() => deleteCategory(db, food.id)).toThrow(/move them or archive/);
    expect(getCategory(db, food.id)?.deletedAt).toBeNull();
  });

  it('deletes an empty category together with its quick items and budget', () => {
    const misc = money('Misc');
    createQuickItem(db, { userId: USER, categoryId: misc.id, name: 'Thing' });
    setBudget(db, USER, misc.id, 100000);
    deleteCategory(db, misc.id);
    expect(getCategory(db, misc.id)?.deletedAt).not.toBeNull();
    expect(listQuickItems(db, misc.id)).toHaveLength(0);
    expect(listBudgets(db)).toHaveLength(0);
  });

  it('moves entries and quick items to another category, then deletes the old one', () => {
    const snacks = money('Snacks');
    const food = money('Food', 1);
    spend(snacks.id, 2000);
    spend(snacks.id, 3000);
    spend(food.id, 500);
    createQuickItem(db, {
      userId: USER,
      categoryId: snacks.id,
      name: 'Samosa',
      defaultAmountPaise: 2000,
    });
    setBudget(db, USER, snacks.id, 50000);
    setBudget(db, USER, food.id, 400000);

    deleteCategoryMovingEntries(db, snacks.id, food.id);

    expect(listExpenses(db, NOV).every((e) => e.categoryId === food.id)).toBe(true);
    expect(listExpenses(db, NOV)).toHaveLength(3);
    expect(listExpenses(db, NOV).every((e) => e.dirty)).toBe(true); // moves sync
    expect(listQuickItems(db, food.id).map((q) => q.name)).toEqual(['Samosa']);
    expect(listBudgets(db).map((b) => b.categoryId)).toEqual([food.id]);
    expect(getCategory(db, snacks.id)?.deletedAt).not.toBeNull();
  });

  it('only moves between categories of the same kind', () => {
    const food = money('Food');
    const sleep = createCategory(db, { userId: USER, kind: 'time', name: 'Sleep' });
    expect(() => deleteCategoryMovingEntries(db, food.id, sleep.id)).toThrow(/same kind/);
    expect(() => deleteCategoryMovingEntries(db, food.id, food.id)).toThrow(/Invalid/);
  });

  it('every write requests a sync and refreshes screens', () => {
    const local = jest.fn();
    const data = jest.fn();
    const stopLocal = onLocalWrite(local);
    const stopData = onDataChanged(data);
    money('Food');
    expect(local).toHaveBeenCalledTimes(1);
    expect(data).toHaveBeenCalledTimes(1);
    stopLocal();
    stopData();
  });
});
