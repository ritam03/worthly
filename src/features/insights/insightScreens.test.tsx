/**
 * Insights on a real (in-memory) database, compiled with the React Compiler: totals match the
 * lists exactly, highlights read well, and everything updates live (PRD 5.6 acceptance).
 * Only the chart drawing (native SVG) is stubbed.
 */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { PaperProvider } from 'react-native-paper';

import { createCategory } from '@/db/repositories/categories';
import { createExpense, totalExpenses } from '@/db/repositories/expenses';
import { createTimeEntry } from '@/db/repositories/timeEntries';
import { monthRange, toDateString } from '@/domain/dates';
import { formatInr } from '@/domain/money';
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

jest.mock('react-native-gifted-charts', () => ({
  PieChart: () => null,
  BarChart: () => null,
  LineChart: () => null,
}));

// eslint-disable-next-line import/first
import { db } from '@/db/client';
// eslint-disable-next-line import/first
import InsightsScreen from '@/app/(tabs)/insights';

const today = toDateString(new Date());
let food: string;
let rent: string;
let sleep: string;

beforeAll(() => {
  useAuth.getState().set({ status: 'signed-in', userId: USER });
  food = createCategory(db, { userId: USER, kind: 'money', name: 'Food', icon: 'food' }).id;
  rent = createCategory(db, { userId: USER, kind: 'money', name: 'PG Rent', icon: 'home' }).id;
  sleep = createCategory(db, { userId: USER, kind: 'time', name: 'Sleep' }).id;
});

const spend = (categoryId: string, amountPaise: number, note?: string) =>
  createExpense(db, { userId: USER, categoryId, amountPaise, note, entryDate: today });

const wrap = () => (
  <PaperProvider theme={paperLightTheme}>
    <InsightsScreen />
  </PaperProvider>
);

describe('Insights', () => {
  it('explains how to start when the month is empty', async () => {
    await render(wrap());
    expect(screen.getByText(/No expenses in/)).toBeOnTheScreen();
    expect(screen.getByText('Add an expense')).toBeOnTheScreen();
  });

  it('matches the list total and updates live', async () => {
    spend(rent, 900000, 'November rent');
    spend(food, 12050, 'Lunch');
    await render(wrap());

    const listTotal = totalExpenses(db, monthRange(today));
    expect(screen.getAllByText(formatInr(listTotal)).length).toBeGreaterThan(0); // hero
    expect(screen.getByText(/PG Rent is 99% of your spend/)).toBeOnTheScreen();
    expect(screen.getByLabelText('Food: ₹120.50, 1%')).toBeOnTheScreen(); // legend = table view
    expect(screen.getByText('November rent')).toBeOnTheScreen(); // top expenses

    await act(async () => void spend(food, 100000, 'Groceries'));
    expect(screen.getAllByText(formatInr(listTotal + 100000)).length).toBeGreaterThan(0);
    expect(screen.getByText('Groceries')).toBeOnTheScreen();
  });

  it('shows time when switched, with averages per day', async () => {
    createTimeEntry(db, {
      userId: USER,
      categoryId: sleep,
      durationMinutes: 450,
      entryDate: today,
    });
    await render(wrap());
    await fireEvent.press(screen.getByText('Time'));
    await fireEvent.press(screen.getByText('Week'));
    expect(screen.getByText('Hours by category')).toBeOnTheScreen();
    expect(screen.getByLabelText('Sleep: 7h 30m, 100%')).toBeOnTheScreen();
    expect(screen.getByText('Average per day')).toBeOnTheScreen();
  });
});
