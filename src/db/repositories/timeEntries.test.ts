import { createTestDb } from '../testing/createTestDb';
import type { AppDb } from '../types';
import { createCategory } from './categories';
import {
  createTimeEntry,
  deleteTimeEntry,
  getTimeEntry,
  hasTimeEntries,
  listTimeEntries,
  minutesByCategory,
  minutesByDay,
  minutesByDayAndCategory,
  recentTimeEntries,
  restoreTimeEntry,
  timeCountsByCategory,
  totalMinutes,
  updateTimeEntry,
} from './timeEntries';

const USER = '11111111-1111-4111-8111-111111111111';
const NOV = { start: '2026-11-01', end: '2026-11-30' };

let db: AppDb;
let sleep: string;
let office: string;
beforeEach(() => {
  db = createTestDb();
  sleep = createCategory(db, { userId: USER, kind: 'time', name: 'Sleep' }).id;
  office = createCategory(db, { userId: USER, kind: 'time', name: 'Office' }).id;
});

const log = (categoryId: string, durationMinutes: number, entryDate: string, activity?: string) =>
  createTimeEntry(db, { userId: USER, categoryId, durationMinutes, entryDate, activity });

describe('listTimeEntries filters', () => {
  beforeEach(() => {
    log(sleep, 450, '2026-11-28');
    log(office, 540, '2026-11-27');
    log(sleep, 420, '2026-10-31');
  });

  it('filters by range (or all time) and category', () => {
    expect(listTimeEntries(db, NOV).map((e) => e.entryDate)).toEqual(['2026-11-28', '2026-11-27']);
    expect(listTimeEntries(db, null)).toHaveLength(3);
    expect(listTimeEntries(db, null, { categoryId: sleep })).toHaveLength(2);
    expect(listTimeEntries(db, NOV, { categoryId: sleep })).toHaveLength(1);
  });

  it('hides deleted entries until restored (Undo)', () => {
    const [latest] = listTimeEntries(db, NOV);
    deleteTimeEntry(db, latest!.id);
    expect(listTimeEntries(db, NOV)).toHaveLength(1);
    restoreTimeEntry(db, latest!.id);
    expect(listTimeEntries(db, NOV)).toHaveLength(2);
  });
});

describe('summaries', () => {
  it('totals minutes in a range and per day across categories, ignoring deleted rows', () => {
    log(sleep, 900, '2026-11-28');
    log(office, 600, '2026-11-28');
    const gone = log(office, 60, '2026-11-28');
    log(office, 30, '2026-11-27');
    deleteTimeEntry(db, gone.id);
    expect(totalMinutes(db, NOV)).toBe(1530);
    expect(minutesByDay(db, NOV).get('2026-11-28')).toBe(1500); // over 24h
    expect(minutesByDay(db, null).get('2026-11-27')).toBe(30);
  });

  it('counts recent use per category, knows if any exist, lists the newest', () => {
    expect(hasTimeEntries(db)).toBe(false);
    log(office, 60, '2026-11-20');
    log(office, 60, '2026-11-21');
    log(sleep, 60, '2026-08-01');
    expect(timeCountsByCategory(db, '2026-10-01').get(office)).toBe(2);
    expect(timeCountsByCategory(db, '2026-10-01').has(sleep)).toBe(false);
    expect(hasTimeEntries(db)).toBe(true);
    expect(recentTimeEntries(db, 1)[0]!.entryDate).toBe('2026-11-21');
  });
});

describe('insight queries', () => {
  it('totals minutes per category and per day per category', () => {
    log(sleep, 450, '2026-11-27');
    log(sleep, 420, '2026-11-28');
    log(office, 60, '2026-11-28');
    log(office, 30, '2026-11-28');
    log(office, 999, '2026-12-01');
    expect(minutesByCategory(db, NOV).get(office)).toBe(90);
    const grid = minutesByDayAndCategory(db, NOV);
    expect(grid.get(sleep)?.get('2026-11-27')).toBe(450);
    expect(grid.get(office)?.get('2026-11-28')).toBe(90);
    expect(grid.get(office)?.has('2026-12-01')).toBe(false);
  });
});

describe('activity', () => {
  it('trims it and stores blank as null, on create and edit', () => {
    const row = log(office, 30, '2026-11-01', '  Standup  ');
    expect(row.activity).toBe('Standup');
    updateTimeEntry(db, row.id, { activity: ' ' });
    expect(getTimeEntry(db, row.id)?.activity).toBeNull();
  });
});
