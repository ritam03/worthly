/**
 * The real Time screen on a real (in-memory) SQLite database, compiled with the React Compiler
 * like the app: changes show at once, and a day over 24 hours gets the soft message (US-T4).
 */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { PaperProvider } from 'react-native-paper';

import { createCategory } from '@/db/repositories/categories';
import { createTimeEntry } from '@/db/repositories/timeEntries';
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
import TimeScreen from '@/app/(tabs)/time';
// eslint-disable-next-line import/first
import { saveTimeEntry } from './timeActions';

const day = toDateString(new Date());
let sleep: string;
let office: string;
beforeAll(() => {
  useAuth.getState().set({ status: 'signed-in', userId: USER });
  sleep = createCategory(db, { userId: USER, kind: 'time', name: 'Sleep', icon: 'sleep' }).id;
  office = createCategory(db, { userId: USER, kind: 'time', name: 'Office' }).id;
});

const log = (categoryId: string, durationMinutes: number, activity?: string) =>
  createTimeEntry(db, { userId: USER, categoryId, durationMinutes, activity, entryDate: day });

describe('Time list stays live', () => {
  it('shows adds, edits, deletes, Undo and the 24h message immediately', async () => {
    const night = log(sleep, 450, 'Night sleep');
    await render(
      <PaperProvider theme={paperLightTheme}>
        <TimeScreen />
      </PaperProvider>,
    );
    expect(screen.getByText('Night sleep')).toBeOnTheScreen();
    expect(screen.getByLabelText('7h 30m of 24 hours logged')).toBeOnTheScreen();

    await act(async () => void log(office, 540, 'Work day'));
    expect(screen.getByText('Work day')).toBeOnTheScreen();
    expect(screen.getByLabelText('16h 30m of 24 hours logged')).toBeOnTheScreen();

    // Pushing the day past 24 hours shows the soft message (in words, not only color)
    await act(async () => saveTimeEntry(night.id, { durationMinutes: 960 }));
    expect(screen.getAllByText("That's more than 24 hours today. Check your entries.").length).toBe(
      2,
    ); // today card + the day's header

    // Delete (the swipe handler) and Undo
    await act(async () =>
      fireEvent(screen.getByLabelText(/^Night sleep, 16h/), 'accessibilityAction', {
        nativeEvent: { actionName: 'delete' },
      }),
    );
    expect(screen.queryByText('Night sleep')).toBeNull();
    expect(screen.queryByText(/more than 24 hours/)).toBeNull();
    await act(async () => useSnackbar.getState().current?.onAction?.());
    expect(screen.getByText('Night sleep')).toBeOnTheScreen();
  });
});

describe('Time list on Android', () => {
  it('keeps view clipping off (it crashed the release APK when a save added a row)', async () => {
    await render(
      <PaperProvider theme={paperLightTheme}>
        <TimeScreen />
      </PaperProvider>,
    );
    expect(screen.getByTestId('time-list').props.removeClippedSubviews).toBe(false);
  });
});
