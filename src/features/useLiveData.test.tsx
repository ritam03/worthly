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
