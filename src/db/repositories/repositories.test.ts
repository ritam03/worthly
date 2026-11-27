import { budgetId } from '@/lib/uuid';

import { onLocalWrite } from '../changes';
import { createTestDb } from '../testing/createTestDb';
import type { AppDb } from '../types';
import { listBudgets, removeBudget, setBudget } from './budgets';
import { createCategory, deleteCategory, listCategories, updateCategory } from './categories';
import {
  createExpense,
  deleteExpense,
  getExpense,
  listExpenses,
  restoreExpense,
  updateExpense,
} from './expenses';
import { createQuickItem, listQuickItems } from './quickItems';
import { ensureLocalOwner, getSyncValue, setSyncValue } from './syncState';
import { createTimeEntry, listTimeEntries } from './timeEntries';
import { getUserSettings, updateUserSettings } from './userSettings';

const USER = '11111111-1111-4111-8111-111111111111';
const OTHER = '22222222-2222-4222-8222-222222222222';
const NOV = { start: '2026-11-01', end: '2026-11-30' };

let db: AppDb;
beforeEach(() => {
  db = createTestDb();
});

function food() {
  return createCategory(db, { userId: USER, kind: 'money', name: '  Food ', icon: 'food' });
}

describe('every write', () => {
  it('marks the row dirty, stamps updated_at and requests a sync', () => {
    const notified = jest.fn();
    const stop = onLocalWrite(notified);
    jest.useFakeTimers({ now: new Date('2026-11-18T10:00:00.000Z') });

    const cat = food();
    const expense = createExpense(db, {
      userId: USER,
      categoryId: cat.id,
      amountPaise: 18000,
      entryDate: '2026-11-18',
    });
    expect(expense).toMatchObject({ dirty: true, syncError: null, deletedAt: null });
    expect(expense.updatedAt).toBe('2026-11-18T10:00:00.000Z');

    // Edit it later
    jest.setSystemTime(new Date('2026-11-18T10:05:00.000Z'));
    updateExpense(db, expense.id, { amountPaise: 20000 });
    const edited = getExpense(db, expense.id);
    expect(edited).toMatchObject({ amountPaise: 20000, dirty: true });
    expect(edited?.updatedAt).toBe('2026-11-18T10:05:00.000Z');
    expect(edited?.createdAt).toBe('2026-11-18T10:00:00.000Z');

    expect(notified).toHaveBeenCalledTimes(3);
    stop();
    jest.useRealTimers();
  });
});

describe('categories', () => {
  it('creates with a trimmed name, lists by kind and order, hides archived and deleted', () => {
    const f = food();
    createCategory(db, { userId: USER, kind: 'money', name: 'Rent', sortOrder: -1 });
    createCategory(db, { userId: USER, kind: 'time', name: 'Sleep' });
    const misc = createCategory(db, { userId: USER, kind: 'money', name: 'Misc', sortOrder: 9 });

    expect(f.name).toBe('Food');
    expect(listCategories(db, 'money').map((c) => c.name)).toEqual(['Rent', 'Food', 'Misc']);

    updateCategory(db, misc.id, { isArchived: true });
    expect(listCategories(db, 'money').map((c) => c.name)).toEqual(['Rent', 'Food']);
    expect(listCategories(db, 'money', { includeArchived: true })).toHaveLength(3);

    deleteCategory(db, f.id);
    expect(listCategories(db, 'money', { includeArchived: true }).map((c) => c.name)).toEqual([
      'Rent',
      'Misc',
    ]);
  });

  it('rejects an invalid kind at the database level', () => {
    expect(() =>
      // @ts-expect-error: invalid kind on purpose
      createCategory(db, { userId: USER, kind: 'other', name: 'X' }),
    ).toThrow(/CHECK constraint/);
  });
});

describe('expenses and time entries', () => {
  it('lists a date range newest first and soft-deletes with undo', () => {
    const cat = food();
    const a = createExpense(db, {
      userId: USER,
      categoryId: cat.id,
      amountPaise: 1500,
      note: ' Chai ',
      entryDate: '2026-11-18',
    });
    createExpense(db, {
      userId: USER,
      categoryId: cat.id,
      amountPaise: 3000,
      entryDate: '2026-11-20',
    });
    createExpense(db, {
      userId: USER,
      categoryId: cat.id,
      amountPaise: 999,
      entryDate: '2026-10-31',
    });

    expect(a.note).toBe('Chai');
    expect(listExpenses(db, NOV).map((e) => e.entryDate)).toEqual(['2026-11-20', '2026-11-18']);

    deleteExpense(db, a.id);
    expect(listExpenses(db, NOV)).toHaveLength(1);
    expect(getExpense(db, a.id)?.deletedAt).not.toBeNull(); // still there, so the delete can sync
    restoreExpense(db, a.id);
    expect(listExpenses(db, NOV)).toHaveLength(2);
  });

  it('rejects zero amounts and durations outside 1..1440 minutes', () => {
    const cat = food();
    expect(() =>
      createExpense(db, {
        userId: USER,
        categoryId: cat.id,
        amountPaise: 0,
        entryDate: '2026-11-18',
      }),
    ).toThrow(/CHECK constraint/);
    expect(() =>
      createTimeEntry(db, {
        userId: USER,
        categoryId: cat.id,
        durationMinutes: 1441,
        entryDate: '2026-11-18',
      }),
    ).toThrow(/CHECK constraint/);
  });

  it('stores time entries in minutes', () => {
    const sleep = createCategory(db, { userId: USER, kind: 'time', name: 'Sleep' });
    createTimeEntry(db, {
      userId: USER,
      categoryId: sleep.id,
      durationMinutes: 450,
      activity: '',
      entryDate: '2026-11-18',
    });
    expect(listTimeEntries(db, NOV)).toEqual([
      expect.objectContaining({ durationMinutes: 450, activity: null }),
    ]);
  });
});

describe('quick items', () => {
  it('lists the presets of one category', () => {
    const cat = food();
    createQuickItem(db, {
      userId: USER,
      categoryId: cat.id,
      name: 'Lunch',
      defaultAmountPaise: 12000,
    });
    createQuickItem(db, {
      userId: USER,
      categoryId: cat.id,
      name: 'Chai',
      defaultAmountPaise: 1500,
    });
    expect(listQuickItems(db, cat.id).map((q) => q.name)).toEqual(['Chai', 'Lunch']);
  });
});

describe('budgets', () => {
  it('uses one deterministic row per category, and setting again updates it', () => {
    const cat = food();
    setBudget(db, USER, cat.id, 400000);
    const again = setBudget(db, USER, cat.id, 500000);
    setBudget(db, USER, null, 3000000);

    expect(again.id).toBe(budgetId(USER, cat.id));
    expect(listBudgets(db).map((b) => [b.categoryId, b.amountPaise])).toEqual([
      [null, 3000000],
      [cat.id, 500000],
    ]);

    removeBudget(db, USER, cat.id);
    expect(listBudgets(db)).toHaveLength(1);
    setBudget(db, USER, cat.id, 100000); // brings it back
    expect(listBudgets(db)).toHaveLength(2);
  });
});

describe('user settings', () => {
  it('creates the row on first update, then patches it', () => {
    expect(getUserSettings(db, USER)).toBeUndefined();
    updateUserSettings(db, USER, { displayName: 'Ritam' });
    updateUserSettings(db, USER, { monthlyIncomePaise: 3000000 });
    expect(getUserSettings(db, USER)).toMatchObject({
      displayName: 'Ritam',
      monthlyIncomePaise: 3000000,
      onboardingCompleted: false,
      dirty: true,
    });
  });
});

describe('ensureLocalOwner', () => {
  it('claims an empty phone without wiping, and wipes when another user signs in', () => {
    expect(ensureLocalOwner(db, USER)).toBe(false);
    food();
    setSyncValue(db, 'cursor:categories', '2026-11-18T10:00:00+00:00');
    expect(ensureLocalOwner(db, USER)).toBe(false);
    expect(listCategories(db, 'money')).toHaveLength(1);

    expect(ensureLocalOwner(db, OTHER)).toBe(true);
    expect(listCategories(db, 'money')).toHaveLength(0);
    expect(getSyncValue(db, 'cursor:categories')).toBeUndefined();
    expect(getSyncValue(db, 'owner_user_id')).toBe(OTHER);
  });

  it('wipes rows that have no recorded owner (written after a sign-out)', () => {
    food(); // e.g. a late download after sign-out wiped sync_state
    expect(ensureLocalOwner(db, OTHER)).toBe(true);
    expect(listCategories(db, 'money')).toHaveLength(0);
  });
});
