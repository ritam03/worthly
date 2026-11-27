import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { PaperProvider } from 'react-native-paper';

import { paperLightTheme } from '@/theme';

import { AmountInput } from './AmountInput';

function Harness({ error }: { error?: string }) {
  const [value, setValue] = useState('');
  return (
    <PaperProvider theme={paperLightTheme}>
      <AmountInput value={value} onChange={setValue} error={error} />
    </PaperProvider>
  );
}

describe('AmountInput', () => {
  it('groups the amount the Indian way as the user types', async () => {
    await render(<Harness />);
    const input = screen.getByLabelText('Amount in rupees');
    await fireEvent.changeText(input, '123456.789');
    expect(input).toHaveDisplayValue('1,23,456.78');
  });

  it('shows the error under the field', async () => {
    await render(<Harness error="Enter an amount" />);
    expect(screen.getByText('Enter an amount')).toBeOnTheScreen();
  });
});
