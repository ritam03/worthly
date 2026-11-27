import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { notifyDataChanged } from '@/db/changes';

import { useLiveData } from './useLiveData';

let rows = ['Food'];

function Names() {
  const names = useLiveData(() => rows.join(', '));
  return <Text>{names}</Text>;
}

describe('useLiveData', () => {
  it('re-reads after a data change (local write, sync download or wipe)', async () => {
    await render(<Names />);
    expect(screen.getByText('Food')).toBeOnTheScreen();

    rows = ['Food', 'Rent'];
    await act(async () => notifyDataChanged());
    expect(screen.getByText('Food, Rent')).toBeOnTheScreen();
  });
});

// Callers' read functions are usually stable (the React Compiler memoizes them), so the hook must
// re-read on a data change even when `read` itself never changes.
const readStable = () => rows.length;

function Count() {
  const count = useLiveData(readStable);
  return <Text>{`${count} rows`}</Text>;
}

describe('useLiveData with a stable read function', () => {
  it('still re-reads after every data change', async () => {
    rows = ['Food'];
    await render(<Count />);
    expect(screen.getByText('1 rows')).toBeOnTheScreen();

    rows = ['Food', 'Rent', 'Travel'];
    await act(async () => notifyDataChanged());
    expect(screen.getByText('3 rows')).toBeOnTheScreen();

    rows = [];
    await act(async () => notifyDataChanged());
    expect(screen.getByText('0 rows')).toBeOnTheScreen();
  });
});
