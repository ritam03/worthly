import { sql } from 'drizzle-orm';

import { createCategory } from '@/db/repositories/categories';
import {
  createExpense,
  deleteExpense,
  getExpense,
  listExpenses,
  updateExpense,
} from '@/db/repositories/expenses';
import {
  ensureLocalOwner,
  getSyncValue,
  hasCompletedInitialSync,
} from '@/db/repositories/syncState';
import { createTimeEntry } from '@/db/repositories/timeEntries';
import { getUserSettings } from '@/db/repositories/userSettings';
import { createTestDb } from '@/db/testing/createTestDb';
import type { AppDb } from '@/db/types';

import { SyncEngine } from './engine';
import { laterTimestamp, mergeAction, overlapSince } from './merge';
import { PULL_PAGE } from './pull';
import { SYNC_TABLES, toLocal, toRemote } from './tables';
import { FakeRemote } from './testing/fakeRemote';

const USER = '11111111-1111-4111-8111-111111111111';
const OTHER = '22222222-2222-4222-8222-222222222222';
const NOV = { start: '2026-11-01', end: '2026-11-30' };
const spec = (name: string) => SYNC_TABLES.find((t) => t.name === name)!;

type Phone = { db: AppDb; engine: SyncEngine };
let server: FakeRemote;
let phoneA: Phone;
let phoneB: Phone;

/** A signed-in phone: the owner is recorded at sign-in, before any data can be created. */
function newPhone(): Phone {
  const db = createTestDb();
  ensureLocalOwner(db, USER);
  return { db, engine: new SyncEngine(db, server) };
}

/** Sets the phone clock; repository writes stamp updated_at from it. */
function at(iso: string) {
  jest.setSystemTime(new Date(iso));
}

beforeEach(() => {
  jest.useFakeTimers({ doNotFake: ['nextTick', 'queueMicrotask', 'setImmediate'] });
  at('2026-11-18T09:00:00.000Z');
  server = new FakeRemote(USER);
  phoneA = newPhone();
  phoneB = newPhone();
});
afterEach(() => jest.useRealTimers());

function seedFood(phone: Phone) {
  return createCategory(phone.db, { userId: USER, kind: 'money', name: 'Food' });
}

describe('merge rules (pure)', () => {
  const t1 = '2026-11-18T10:00:00.000Z';
  const t2 = '2026-11-18T10:00:02.000Z';

  it('follows the latest-edit-wins table', () => {
    expect(mergeAction(undefined, t1)).toBe('insert');
    expect(mergeAction({ updatedAt: t2, dirty: false }, t1)).toBe('overwrite');
    expect(mergeAction({ updatedAt: t2, dirty: true }, t1)).toBe('keep-local');
    expect(mergeAction({ updatedAt: t1, dirty: true }, t2)).toBe('overwrite');
    expect(mergeAction({ updatedAt: t1, dirty: true }, t1)).toBe('overwrite'); // tie: remote wins
  });

  it('compares instants, not strings', () => {
    // Same instant in the server's format: remote wins the tie
    expect(mergeAction({ updatedAt: t1, dirty: true }, '2026-11-18T10:00:00.000000+00:00')).toBe(
      'overwrite',
    );
    // "+05:30" sorts after "Z" as text but is 5.5 hours earlier as a time
    expect(mergeAction({ updatedAt: t1, dirty: true }, '2026-11-18T10:00:01+05:30')).toBe(
      'keep-local',
    );
  });

  it('moves cursors forward only, using microseconds within the same millisecond', () => {
    expect(laterTimestamp(undefined, 'x')).toBe('x');
    const a = '2026-11-18T10:00:00.123456+00:00';
    const b = '2026-11-18T10:00:00.123999+00:00';
    expect(laterTimestamp(a, b)).toBe(b);
    expect(laterTimestamp(b, a)).toBe(b);
    expect(laterTimestamp('2026-11-18T10:00:01.000000+00:00', a)).toBe(
      '2026-11-18T10:00:01.000000+00:00',
    );
    expect(overlapSince('2026-11-18T10:00:00.123456+00:00')).toBe('2026-11-18T09:58:00.123Z');
  });

  it('converts booleans and timestamps between the phone and the server', () => {
    const categories = spec('categories');
    const remote = toRemote(categories, { id: 'c', is_archived: 1, extra: 'dropped' });
    expect(remote).toMatchObject({ id: 'c', is_archived: true });
    expect(remote).not.toHaveProperty('extra');

    const local = toLocal(categories, {
      id: 'c',
      is_archived: false,
      updated_at: '2026-11-18T10:00:00.123456+00:00',
      deleted_at: null,
      server_updated_at: '2026-11-18T10:00:00.123456+00:00',
    });
    expect(local).toMatchObject({
      is_archived: 0,
      updated_at: '2026-11-18T10:00:00.123Z',
      deleted_at: null,
      server_updated_at: '2026-11-18T10:00:00.123456+00:00',
    });
  });
});

describe('sync engine', () => {
  it('test 1: entries made offline all upload once online, and the phone becomes clean', async () => {
    server.offline = true;
    const food = seedFood(phoneA);
    const sleep = createCategory(phoneA.db, { userId: USER, kind: 'time', name: 'Sleep' });
    for (let i = 1; i <= 5; i++)
      createExpense(phoneA.db, {
        userId: USER,
        categoryId: food.id,
        amountPaise: i * 100,
        entryDate: '2026-11-18',
      });
    for (let i = 1; i <= 3; i++)
      createTimeEntry(phoneA.db, {
        userId: USER,
        categoryId: sleep.id,
        durationMinutes: 60 * i,
        entryDate: '2026-11-18',
      });

    const failed = await phoneA.engine.requestSync();
    expect(failed).toMatchObject({ ok: false, reason: 'failed' });
    expect(phoneA.engine.counts()).toEqual({ pending: 10, needsAttention: 0 });

    server.offline = false;
    const outcome = await phoneA.engine.requestSync();
    expect(outcome).toMatchObject({ ok: true, pushed: 10 });
    expect(server.table('expenses').size).toBe(5);
    expect(server.table('time_entries').size).toBe(3);
    expect(phoneA.engine.counts()).toEqual({ pending: 0, needsAttention: 0 });
  });

  it('test 4: a new phone downloads the full history', async () => {
    const food = seedFood(phoneA);
    createExpense(phoneA.db, {
      userId: USER,
      categoryId: food.id,
      amountPaise: 18000,
      note: 'Biryani',
      entryDate: '2026-11-18',
    });
    // The server also made a settings row at sign-up
    server.serverWrite(spec('user_settings'), {
      user_id: USER,
      display_name: null,
      monthly_income_paise: null,
      onboarding_completed: false,
      created_at: '2026-11-18T08:00:00.000000+00:00',
      updated_at: '2026-11-18T08:00:00.000000+00:00',
    });
    await phoneA.engine.requestSync();

    expect(hasCompletedInitialSync(phoneB.db)).toBe(false);
    const outcome = await phoneB.engine.requestSync();
    expect(outcome).toMatchObject({ ok: true, pulled: 3 });
    expect(hasCompletedInitialSync(phoneB.db)).toBe(true);
    expect(listExpenses(phoneB.db, NOV)).toEqual([
      expect.objectContaining({ amountPaise: 18000, note: 'Biryani', dirty: false }),
    ]);
    expect(getUserSettings(phoneB.db, USER)).toMatchObject({
      onboardingCompleted: false,
      dirty: false,
    });
    expect(phoneB.engine.counts().pending).toBe(0);
  });

  it('test 2: the same expense edited on two phones offline ends with the later edit on both', async () => {
    const food = seedFood(phoneA);
    const chai = createExpense(phoneA.db, {
      userId: USER,
      categoryId: food.id,
      amountPaise: 1500,
      entryDate: '2026-11-18',
    });
    await phoneA.engine.requestSync();
    await phoneB.engine.requestSync();

    at('2026-11-18T10:00:00.000Z');
    updateExpense(phoneB.db, chai.id, { amountPaise: 2000 }); // earlier edit
    at('2026-11-18T10:05:00.000Z');
    updateExpense(phoneA.db, chai.id, { amountPaise: 2500 }); // later edit

    // B syncs first (uploads ₹20), then A (uploads ₹25, newer), then B again
    await phoneB.engine.requestSync();
    await phoneA.engine.requestSync();
    await phoneB.engine.requestSync();

    expect(getExpense(phoneA.db, chai.id)?.amountPaise).toBe(2500);
    expect(getExpense(phoneB.db, chai.id)?.amountPaise).toBe(2500);
    expect(server.table('expenses').get(chai.id)?.amount_paise).toBe(2500);
  });

  it('keeps an unsynced local edit that is newer than the incoming server row', async () => {
    const food = seedFood(phoneA);
    const chai = createExpense(phoneA.db, {
      userId: USER,
      categoryId: food.id,
      amountPaise: 1500,
      entryDate: '2026-11-18',
    });
    await phoneA.engine.requestSync();
    await phoneB.engine.requestSync();

    at('2026-11-18T10:00:00.000Z');
    updateExpense(phoneA.db, chai.id, { amountPaise: 2000 });
    await phoneA.engine.requestSync();
    at('2026-11-18T10:10:00.000Z');
    updateExpense(phoneB.db, chai.id, { note: 'with friends' }); // newer, not yet uploaded

    await phoneB.engine.requestSync();
    // Last edit wins per row: B's newer row (₹15 + note) replaces A's ₹20 everywhere
    expect(getExpense(phoneB.db, chai.id)).toMatchObject({
      amountPaise: 1500,
      note: 'with friends',
    });
    await phoneA.engine.requestSync();
    expect(getExpense(phoneA.db, chai.id)).toMatchObject({
      amountPaise: 1500,
      note: 'with friends',
    });
  });

  it('test 3: a delete on one phone disappears on the other', async () => {
    const food = seedFood(phoneA);
    const chai = createExpense(phoneA.db, {
      userId: USER,
      categoryId: food.id,
      amountPaise: 1500,
      entryDate: '2026-11-18',
    });
    await phoneA.engine.requestSync();
    await phoneB.engine.requestSync();
    expect(listExpenses(phoneB.db, NOV)).toHaveLength(1);

    at('2026-11-18T11:00:00.000Z');
    deleteExpense(phoneA.db, chai.id);
    await phoneA.engine.requestSync();
    await phoneB.engine.requestSync();
    expect(listExpenses(phoneB.db, NOV)).toHaveLength(0);
    expect(server.table('expenses').get(chai.id)?.deleted_at).not.toBeNull(); // soft delete
  });

  it('an edit made during the upload stays dirty and goes out next time', async () => {
    const food = seedFood(phoneA);
    const chai = createExpense(phoneA.db, {
      userId: USER,
      categoryId: food.id,
      amountPaise: 1500,
      entryDate: '2026-11-18',
    });
    await phoneA.engine.requestSync();

    let edited = false;
    server.beforeUpsert = () => {
      if (edited) return;
      edited = true; // the user edits again while the ₹20 upload is in flight
      at('2026-11-18T09:00:04.000Z');
      updateExpense(phoneA.db, chai.id, { amountPaise: 2500 });
    };
    at('2026-11-18T09:00:03.000Z');
    updateExpense(phoneA.db, chai.id, { amountPaise: 2000 });
    await phoneA.engine.requestSync();

    // The ₹20 upload finished after the ₹25 edit: the row stayed dirty and ₹25 went out in the next round
    expect(server.table('expenses').get(chai.id)?.amount_paise).toBe(2500);
    expect(getExpense(phoneA.db, chai.id)).toMatchObject({ amountPaise: 2500, dirty: false });
  });

  it('a row the server rejects gets an error, the rest still upload, and editing retries it', async () => {
    const food = seedFood(phoneA);
    const bad = createExpense(phoneA.db, {
      userId: USER,
      categoryId: food.id,
      amountPaise: 1500,
      note: 'x'.repeat(250),
      entryDate: '2026-11-18',
    });
    createExpense(phoneA.db, {
      userId: USER,
      categoryId: food.id,
      amountPaise: 3000,
      entryDate: '2026-11-18',
    });
    server.rejectRow = (s, row) =>
      s.name === 'expenses' && String(row.note ?? '').length > 200 ? 'note too long' : undefined;

    const outcome = await phoneA.engine.requestSync();
    expect(outcome).toMatchObject({ ok: true });
    expect(server.table('expenses').size).toBe(1);
    expect(getExpense(phoneA.db, bad.id)).toMatchObject({
      dirty: true,
      syncError: 'note too long',
    });
    expect(phoneA.engine.counts()).toEqual({ pending: 0, needsAttention: 1 });

    updateExpense(phoneA.db, bad.id, { note: 'short' });
    await phoneA.engine.requestSync();
    expect(server.table('expenses').size).toBe(2);
    expect(phoneA.engine.counts()).toEqual({ pending: 0, needsAttention: 0 });
  });

  it('test 5: re-running after an interrupted sync creates no duplicates and loses nothing', async () => {
    const food = seedFood(phoneA);
    for (let i = 0; i < 3; i++)
      createExpense(phoneA.db, {
        userId: USER,
        categoryId: food.id,
        amountPaise: 100 + i,
        entryDate: '2026-11-18',
      });
    await phoneA.engine.requestSync();

    // B pulls, then "crashes" before saving anything: simulate by wiping its cursor only
    await phoneB.engine.requestSync();
    phoneB.db.run(sql`DELETE FROM sync_state WHERE key LIKE 'cursor:%'`);
    await phoneB.engine.requestSync();
    await phoneB.engine.requestSync();

    expect(listExpenses(phoneB.db, NOV)).toHaveLength(3);
    expect(server.table('expenses').size).toBe(3);
  });

  it('pages through more rows than one page, even when they share a server timestamp', async () => {
    const expenses = spec('expenses');
    const stamp = '2026-11-18T08:00:00.000001+00:00';
    const table = server.table('expenses');
    const total = PULL_PAGE * 2 + 37;
    for (let i = 0; i < total; i++) {
      const id = `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`;
      table.set(id, {
        id,
        user_id: USER,
        category_id: '33333333-3333-4333-8333-333333333333',
        amount_paise: 100,
        note: null,
        entry_date: '2026-11-18',
        created_at: stamp,
        updated_at: stamp,
        deleted_at: null,
        server_updated_at: stamp,
      });
    }
    expect(expenses.name).toBe('expenses');
    await phoneB.engine.requestSync();
    expect(listExpenses(phoneB.db, NOV)).toHaveLength(total);
    expect(getSyncValue(phoneB.db, 'cursor:expenses')).toBe(stamp);
  });

  it('skips malformed server rows instead of writing them', async () => {
    server.serverWrite(spec('expenses'), {
      id: 'e1',
      user_id: USER,
      category_id: 'c1',
      amount_paise: -5,
      note: null,
      entry_date: '18/11/2026',
      created_at: '2026-11-18T08:00:00+00:00',
      updated_at: '2026-11-18T08:00:00+00:00',
      deleted_at: null,
    });
    await phoneB.engine.requestSync();
    expect(listExpenses(phoneB.db, NOV)).toHaveLength(0);
  });

  it('does nothing while signed out', async () => {
    server.userId = null;
    seedFood(phoneA);
    expect(await phoneA.engine.requestSync()).toEqual({ ok: false, reason: 'signed-out' });
    expect(server.upsertCalls).toBe(0);
    expect(phoneA.engine.counts().pending).toBe(1);
  });

  it('wipes another account’s data before syncing a different user', async () => {
    seedFood(phoneA);
    await phoneA.engine.requestSync();
    server.userId = OTHER;
    const outcome = await phoneA.engine.requestSync();
    expect(outcome).toMatchObject({ ok: true, ownerChanged: true, pulled: 0 });
    expect(phoneA.db.all(sql`SELECT * FROM categories`)).toHaveLength(0);
  });

  it('runs one sync at a time and runs once more if asked during a run', async () => {
    seedFood(phoneA);
    const first = phoneA.engine.requestSync();
    const second = phoneA.engine.requestSync();
    expect(phoneA.engine.isRunning).toBe(true);
    expect(second).toBe(first);
    await first;
    expect(phoneA.engine.isRunning).toBe(false);
    // 1 upsert for the category; the queued re-run found nothing dirty
    expect(server.upsertCalls).toBe(1);
  });
});
