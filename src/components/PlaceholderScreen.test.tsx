import { render, screen } from '@testing-library/react-native';
import { PaperProvider } from 'react-native-paper';

import { paperDarkTheme } from '@/theme';

import { PlaceholderScreen } from './PlaceholderScreen';

describe('PlaceholderScreen', () => {
  it('renders the title and subtitle inside the Paper theme', async () => {
    await render(
      <PaperProvider theme={paperDarkTheme}>
        <PlaceholderScreen title="Money" subtitle="Coming in Slice 5" />
      </PaperProvider>,
    );
    expect(screen.getByRole('header')).toHaveTextContent('Money');
    expect(screen.getByText('Coming in Slice 5')).toBeOnTheScreen();
  });
});
