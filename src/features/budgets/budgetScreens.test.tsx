/**
 * Budgets on the real screens with a real (in-memory) database, compiled with the React Compiler:
 * the banner appears the moment an entry crosses 90%, turns red at 100%, and leaves when the
 * budget changes (PRD US-B2).
 */
import { act, render, screen } from '@testing-library/react-native';
import { PaperProvider } from 'react-native-paper';

import { setBudget } from '@/db/repositories/budgets';
import { createCategory } from '@/db/repositories/categories';
import { createExpense } from '@/db/repositories/expenses';
import { toDateString } from '@/domain/dates';
import { useAuth } from '@/store/auth';
import { useSnackbar } from '@/store/snackbar';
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

// eslint-disable-next-line import/first
import { db } from '@/db/client';
// eslint-disable-next-line import/first
import HomeScreen from '@/app/(tabs)/index';
// eslint-disable-next-line import/first
import BudgetsScreen from '@/app/settings/budgets';
// eslint-disable-next-line import/first
import { addExpense } from '@/features/money/expenseActions';

const day = toDateString(new Date());
let food: string;
beforeAll(() => {
  useAuth.getState().set({ status: 'signed-in', userId: USER });
  food = createCategory(db, { userId: USER, kind: 'money', name: 'Food', icon: 'food' }).id;
  setBudget(db, USER, food, 400000); // ₹4,000
});

const spend = (amountPaise: number) =>
  createExpense(db, { userId: USER, categoryId: food, amountPaise, entryDate: day });

const wrap = (ui: React.ReactElement) => (
  <PaperProvider theme={paperLightTheme}>{ui}</PaperProvider>
);

describe('budget banners', () => {
  it('appear at 90%, turn red past 100% and go when the budget is raised', async () => {
    spend(300000); // 75%: no banner
    await render(wrap(<HomeScreen />));
    expect(screen.queryByText(/budget used/)).toBeNull();

    await act(async () => void spend(60000)); // 90%
    expect(screen.getByText('90% of Food budget used. ₹400 left.')).toBeOnTheScreen();

    await act(async () => void spend(65000)); // ₹4,250
    expect(screen.getByText('Food budget exceeded by ₹250.')).toBeOnTheScreen();
    expect(screen.queryByText(/budget used/)).toBeNull();

    await act(async () => void setBudget(db, USER, food, 1000000));
    expect(screen.queryByText(/Food budget/)).toBeNull();
  });
});

describe('Budgets screen', () => {
  it('shows progress for set budgets and offers one for the rest', async () => {
    await render(wrap(<BudgetsScreen />));
    expect(screen.getByText('₹5,750 left')).toBeOnTheScreen(); // ₹10,000 − ₹4,250
    expect(screen.getByText('Overall budget')).toBeOnTheScreen();
    expect(screen.getByText('Set budget')).toBeOnTheScreen(); // overall has none yet

    await act(async () => void setBudget(db, USER, null, 400000));
    expect(screen.getByText('Exceeded by ₹250')).toBeOnTheScreen();
    expect(screen.getByText('Overall budget exceeded by ₹250.')).toBeOnTheScreen();
  });
});

describe('saving an entry that crosses a threshold', () => {
  it('says so in the Saved snackbar, and only when it crosses', () => {
    const travel = createCategory(db, { userId: USER, kind: 'money', name: 'Travel' }).id;
    setBudget(db, USER, travel, 100000); // ₹1,000
    const add = (amountPaise: number) =>
      addExpense({
        categoryId: travel,
        categoryName: 'Travel',
        amountPaise,
        note: '',
        entryDate: day,
      });

    add(50000);
    expect(useSnackbar.getState().current?.text).toBe('Saved ₹500 · Travel');
    add(45000);
    expect(useSnackbar.getState().current?.text).toBe(
      'Saved ₹450 · Travel · 95% of Travel budget used. ₹50 left.',
    );
    add(1000); // still amber: nothing new to say
    expect(useSnackbar.getState().current?.text).toBe('Saved ₹10 · Travel');
  });
});
