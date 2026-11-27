import { fireEvent, render, screen } from '@testing-library/react-native';
import { PaperProvider } from 'react-native-paper';

import { paperDarkTheme } from '@/theme';

import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
  it('renders the title, message and action inside the Paper theme', async () => {
    const onAction = jest.fn();
    await render(
      <PaperProvider theme={paperDarkTheme}>
        <EmptyState
          icon="wallet-outline"
          title="Every rupee, accounted for"
          message="Your expenses appear here."
          actionLabel="Add an expense"
          onAction={onAction}
        />
      </PaperProvider>,
    );
    expect(screen.getByRole('header')).toHaveTextContent('Every rupee, accounted for');
    expect(screen.getByText('Your expenses appear here.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Add an expense'));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('hides the button when no action is given', async () => {
    await render(
      <PaperProvider theme={paperDarkTheme}>
        <EmptyState icon="clock-outline" title="Hours well spent" message="Log time." tone="time" />
      </PaperProvider>,
    );
    expect(screen.queryByRole('button')).toBeNull();
  });
});
