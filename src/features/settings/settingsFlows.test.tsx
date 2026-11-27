/**
 * Slice 9 flows on a real (in-memory) database, compiled with the React Compiler: CSV export,
 * onboarding steps and the crash screen. Phone-only modules (file system, share sheet) are stubbed.
 */
import { fireEvent, render, screen } from '@testing-library/react-native';
import { PaperProvider } from 'react-native-paper';

import { listBudgets } from '@/db/repositories/budgets';
import { createCategory } from '@/db/repositories/categories';
import { createExpense } from '@/db/repositories/expenses';
import { listQuickItems } from '@/db/repositories/quickItems';
import { createTimeEntry } from '@/db/repositories/timeEntries';
import { getUserSettings } from '@/db/repositories/userSettings';
import { useAuth } from '@/store/auth';
import { paperLightTheme } from '@/theme';

const USER = '11111111-1111-4111-8111-111111111111';

jest.mock('@/db/client', () => {
  const { createTestDb: create } = jest.requireActual('@/db/testing/createTestDb');
  return { db: create() };
});
jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  router: { push: jest.fn(), back: jest.fn(), navigate: jest.fn(), replace: jest.fn() },
}));
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('react-native-gesture-handler/ReanimatedSwipeable', () => {
  const { View } = jest.requireActual('react-native');
  return {
    __esModule: true,
    default: ({ children }: { children: React.ReactNode }) => <View>{children}</View>,
  };
});
jest.mock('expo-sqlite/localStorage/install', () => {
  const store = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
  };
  return {};
});

const mockWritten: { name?: string; text?: string } = {};
jest.mock('expo-file-system', () => ({
  Paths: { cache: 'cache-dir' },
  File: class {
    uri: string;
    constructor(_dir: string, name: string) {
      this.uri = `file:///cache/${name}`;
      mockWritten.name = name;
    }
    create() {}
    async write(text: string) {
      mockWritten.text = text;
    }
  },
}));
const mockShare = jest.fn(async () => {});
jest.mock('expo-sharing', () => ({
  isAvailableAsync: async () => true,
  shareAsync: (...args: unknown[]) => mockShare(...(args as [])),
}));

// eslint-disable-next-line import/first
import { db } from '@/db/client';
// eslint-disable-next-line import/first
import FirstBudget from '@/app/(onboarding)/first-budget';
// eslint-disable-next-line import/first
import OnboardingIncome from '@/app/(onboarding)/income';
// eslint-disable-next-line import/first
import { CrashScreen } from '@/components/CrashScreen';
// eslint-disable-next-line import/first
import { shareExport } from './exportData';

let food: string;
beforeAll(() => {
  useAuth.getState().set({ status: 'signed-in', userId: USER, displayName: 'Ritam Pal' });
  food = createCategory(db, { userId: USER, kind: 'money', name: 'Food', icon: 'food' }).id;
  const sleep = createCategory(db, { userId: USER, kind: 'time', name: 'Sleep' }).id;
  createExpense(db, {
    userId: USER,
    categoryId: food,
    amountPaise: 12050,
    note: 'Lunch, team',
    entryDate: '2026-11-28',
  });
  createTimeEntry(db, {
    userId: USER,
    categoryId: sleep,
    durationMinutes: 450,
    entryDate: '2026-11-27',
  });
});

const wrap = (ui: React.ReactElement) => (
  <PaperProvider theme={paperLightTheme}>{ui}</PaperProvider>
);

describe('CSV export', () => {
  it('writes every entry to a dated file and opens the share sheet', async () => {
    const result = await shareExport();
    expect(result).toEqual({ ok: true, rows: 2 });
    expect(mockWritten.name).toMatch(/^worthly-export-\d{4}-\d{2}-\d{2}\.csv$/);
    expect(mockWritten.text).toContain('expense,2026-11-28,Food,120.50,,"Lunch, team"');
    expect(mockWritten.text).toContain('time,2026-11-27,Sleep,,450,');
    expect(mockShare).toHaveBeenCalledWith(
      expect.stringContaining('worthly-export-'),
      expect.objectContaining({ mimeType: 'text/csv' }),
    );
  });
});

describe('onboarding', () => {
  it('step 1 greets by first name and saves the income', async () => {
    await render(wrap(<OnboardingIncome />));
    expect(screen.getByText('Welcome, Ritam')).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('Monthly income (optional)'), '30000');
    await fireEvent.press(screen.getByText('Save and continue'));
    expect(getUserSettings(db, USER)?.monthlyIncomePaise).toBe(3000000);
  });

  it('step 3 adds tapped quick items, sets the budget and finishes', async () => {
    await render(wrap(<FirstBudget />));
    await fireEvent.press(screen.getByLabelText('Add Chai ₹15 to Food'));
    expect(listQuickItems(db, food).map((q) => [q.name, q.defaultAmountPaise])).toEqual([
      ['Chai', 1500],
    ]);
    await fireEvent.changeText(screen.getByLabelText('Overall monthly budget (optional)'), '25000');
    await fireEvent.press(screen.getByText('Start using Worthly'));
    expect(listBudgets(db).find((b) => b.categoryId === null)?.amountPaise).toBe(2500000);
    expect(getUserSettings(db, USER)?.onboardingCompleted).toBe(true);
  });
});

describe('CrashScreen', () => {
  it('says the data is safe and retries', async () => {
    const retry = jest.fn(async () => {});
    await render(<CrashScreen error={new Error('boom')} retry={retry} />);
    expect(screen.getByText(/Your entries are safe/)).toBeOnTheScreen();
    expect(screen.queryByText('boom')).toBeNull(); // never a raw error
    await fireEvent.press(screen.getByText('Try again'));
    expect(retry).toHaveBeenCalled();
  });
});
