import { createTestDb } from '../testing/createTestDb';
import type { AppDb } from '../types';
import { createCategory } from './categories';
import {
  createExpense,
  deleteExpense,
  expenseCountsByCategory,
  expenseTotalsByDay,
  getExpense,
  hasExpenses,
  listExpenses,
  recentExpenses,
  restoreExpense,
  spentByCategory,
  topExpenses,
  totalExpenses,
  updateExpense,
} from './expenses';

const USER = '11111111-1111-4111-8111-111111111111';
const NOV = { start: '2026-11-01', end: '2026-11-30' };

let db: AppDb;
let food: string;
let travel: string;
beforeEach(() => {
  db = createTestDb();
  food = createCategory(db, { userId: USER, kind: 'money', name: 'Food' }).id;
  travel = createCategory(db, { userId: USER, kind: 'money', name: 'Travel' }).id;
});

const spend = (categoryId: string, amountPaise: number, entryDate: string, note?: string) =>
  createExpense(db, { userId: USER, categoryId, amountPaise, entryDate, note });

describe('listExpenses filters', () => {
  beforeEach(() => {
    spend(food, 1500, '2026-11-27');
    spend(travel, 3000, '2026-11-20');
    spend(food, 12000, '2026-10-31');
  });

  it('filters by date range, newest day first', () => {
    expect(listExpenses(db, NOV).map((e) => e.entryDate)).toEqual(['2026-11-27', '2026-11-20']);
  });

  it('lists all time when the range is null', () => {
    expect(listExpenses(db, null)).toHaveLength(3);
  });

  it('filters by category, with or without a range', () => {
    expect(listExpenses(db, null, { categoryId: food }).map((e) => e.amountPaise)).toEqual([
      1500, 12000,
    ]);
    expect(listExpenses(db, NOV, { categoryId: food })).toHaveLength(1);
  });

  it('hides deleted expenses until restored (Undo)', () => {
    const [latest] = listExpenses(db, NOV);
    deleteExpense(db, latest!.id);
    expect(listExpenses(db, NOV)).toHaveLength(1);
    restoreExpense(db, latest!.id);
    expect(listExpenses(db, NOV)).toHaveLength(2);
  });
});

describe('summaries', () => {
  it('totals a range and ignores deleted rows', () => {
    spend(food, 1550, '2026-11-02');
    const gone = spend(food, 9999, '2026-11-03');
    spend(food, 100, '2026-12-01');
    deleteExpense(db, gone.id);
    expect(totalExpenses(db, NOV)).toBe(1550);
    expect(totalExpenses(db, { start: '2027-01-01', end: '2027-01-31' })).toBe(0);
  });

  it('sums spending per category in a range', () => {
    spend(food, 1500, '2026-11-02');
    spend(food, 12000, '2026-11-20');
    spend(travel, 3000, '2026-11-21');
    spend(travel, 9999, '2026-10-31');
    const spent = spentByCategory(db, NOV);
    expect(spent.get(food)).toBe(13500);
    expect(spent.get(travel)).toBe(3000);
  });

  it('totals per day and finds the biggest expenses for insights', () => {
    spend(food, 1500, '2026-11-02');
    spend(travel, 3000, '2026-11-02');
    spend(food, 50000, '2026-11-10');
    spend(food, 999999, '2026-12-01');
    expect([...expenseTotalsByDay(db, NOV)]).toEqual(
      expect.arrayContaining([
        ['2026-11-02', 4500],
        ['2026-11-10', 50000],
      ]),
    );
    expect(topExpenses(db, NOV, 2).map((e) => e.amountPaise)).toEqual([50000, 3000]);
  });

  it('counts recent use per category', () => {
    spend(food, 100, '2026-11-20');
    spend(food, 100, '2026-11-21');
    spend(travel, 100, '2026-11-22');
    spend(travel, 100, '2026-08-01'); // before the window
    const counts = expenseCountsByCategory(db, '2026-10-01');
    expect(counts.get(food)).toBe(2);
    expect(counts.get(travel)).toBe(1);
  });

  it('knows whether any expense exists and lists the newest', () => {
    expect(hasExpenses(db)).toBe(false);
    spend(food, 100, '2026-11-01');
    spend(food, 200, '2026-11-25');
    expect(hasExpenses(db)).toBe(true);
    expect(recentExpenses(db, 1).map((e) => e.amountPaise)).toEqual([200]);
  });
});

describe('notes', () => {
  it('trims notes and stores blank ones as null, on create and edit', () => {
    const row = spend(food, 100, '2026-11-01', '  Chai  ');
    expect(row.note).toBe('Chai');
    updateExpense(db, row.id, { note: '   ' });
    expect(getExpense(db, row.id)?.note).toBeNull();
    updateExpense(db, row.id, { amountPaise: 200 });
    expect(getExpense(db, row.id)?.note).toBeNull();
  });
});
