/**
 * The real Money and Home screens on a real (in-memory) SQLite database, compiled with the React
 * Compiler like the app: every change must show on screen at once, without reopening the screen.
 */
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { PaperProvider } from 'react-native-paper';

import { createCategory } from '@/db/repositories/categories';
import { createExpense, getExpense } from '@/db/repositories/expenses';
import { createTestDb } from '@/db/testing/createTestDb';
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
import MoneyScreen from '@/app/(tabs)/money';
// eslint-disable-next-line import/first
import { removeExpense, saveExpense } from './expenseActions';
// eslint-disable-next-line import/first
import { ExpenseForm } from './ExpenseForm';

void createTestDb; // the mock above builds the database
const today = new Date();
const day = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

let food: string;
beforeAll(() => {
  useAuth.getState().set({ status: 'signed-in', userId: USER });
  food = createCategory(db, { userId: USER, kind: 'money', name: 'Food', icon: 'food' }).id;
});

const wrap = (ui: React.ReactElement) => (
  <PaperProvider theme={paperLightTheme}>{ui}</PaperProvider>
);

function spend(amountPaise: number, note: string) {
  return createExpense(db, { userId: USER, categoryId: food, amountPaise, note, entryDate: day });
}

describe('Money list stays live', () => {
  it('shows adds, edits, swipe deletes and Undo immediately', async () => {
    const chai = spend(1500, 'Chai');
    await render(wrap(<MoneyScreen />));
    expect(screen.getByText('Chai')).toBeOnTheScreen();

    // Added from the sheet (another screen)
    await act(async () => void spend(12000, 'Lunch'));
    expect(screen.getByText('Lunch')).toBeOnTheScreen();
    expect(screen.getAllByText('₹135').length).toBeGreaterThan(0); // summary + day total

    // Edited on the edit screen
    await act(async () => saveExpense(chai.id, { amountPaise: 2000 }));
    expect(screen.getByText('₹20')).toBeOnTheScreen();

    // Swipe delete (the same handler as the screen-reader Delete action)
    const row = screen.getByLabelText(/^Chai, ₹20/);
    await act(async () =>
      fireEvent(row, 'accessibilityAction', { nativeEvent: { actionName: 'delete' } }),
    );
    expect(screen.queryByText('Chai')).toBeNull();
    expect(getExpense(db, chai.id)?.deletedAt).not.toBeNull();

    // Undo from the snackbar
    await act(async () => useSnackbar.getState().current?.onAction?.());
    expect(screen.getByText('Chai')).toBeOnTheScreen();

    // Delete from the edit screen
    await act(async () => removeExpense(chai));
    expect(screen.queryByText('Chai')).toBeNull();
  });
});

describe('Home stays live', () => {
  it('updates today, the month and Recent right away', async () => {
    await render(wrap(<HomeScreen />));
    const before = screen.getByText('Spent today').parent!;
    const lunchTotal = within(before).getByText(/₹/).props.children as string;

    await act(async () => void spend(5000, 'Snacks'));
    expect(screen.getByText('Snacks')).toBeOnTheScreen();
    expect(within(screen.getByText('Spent today').parent!).getByText(/₹/).props.children).not.toBe(
      lunchTotal,
    );
  });
});

describe('Add sheet category chips', () => {
  const chipNames = () => screen.getAllByRole('radio').map((c) => c.props.accessibilityLabel);

  it('never re-sort while the sheet is open (moving them as it closed crashed Android)', async () => {
    const books = createCategory(db, { userId: USER, kind: 'money', name: 'Books', icon: 'book' });
    const gifts = createCategory(db, { userId: USER, kind: 'money', name: 'Gifts', icon: 'gift' });
    await render(wrap(<ExpenseForm />));
    const opened = chipNames();
    expect(opened.indexOf('Books')).toBeLessThan(opened.indexOf('Gifts'));

    // Saving (or deleting) changes "most used first": Gifts would jump ahead of Books
    await act(async () => {
      for (let i = 0; i < 3; i++) {
        createExpense(db, { userId: USER, categoryId: gifts.id, amountPaise: 100, entryDate: day });
      }
    });
    expect(chipNames()).toEqual(opened);

    // A category added meanwhile goes at the end; nothing else moves
    await act(async () => {
      createCategory(db, { userId: USER, kind: 'money', name: 'Pets', icon: 'paw' });
    });
    expect(chipNames()).toEqual([...opened, 'Pets']);
    void books;
  });
});
