import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { PaperProvider } from 'react-native-paper';

import { paperLightTheme } from '@/theme';

import { CodeInput } from './CodeInput';

function Harness({ onComplete }: { onComplete: (code: string) => void }) {
  const [code, setCode] = useState('');
  return (
    <PaperProvider theme={paperLightTheme}>
      <CodeInput value={code} onChange={setCode} onComplete={onComplete} autoFocus={false} />
    </PaperProvider>
  );
}

describe('CodeInput', () => {
  it('accepts a pasted code with spaces, shows each digit, and completes once', async () => {
    const onComplete = jest.fn();
    await render(<Harness onComplete={onComplete} />);
    const input = screen.getByTestId('code-input', { includeHiddenElements: true });

    await fireEvent.changeText(input, '12');
    expect(onComplete).not.toHaveBeenCalled();
    await fireEvent.changeText(input, '123 456');
    expect(onComplete).toHaveBeenCalledWith('123456');
    for (const digit of ['1', '2', '3', '4', '5', '6']) {
      expect(screen.getByText(digit)).toBeOnTheScreen();
    }
    expect(screen.getByLabelText('Verification code, 6 of 6 digits entered')).toBeOnTheScreen();
  });
});
