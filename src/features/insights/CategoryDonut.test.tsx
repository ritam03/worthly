/** The real chart library (not stubbed) on the donut's edge cases. */
import { fireEvent, render, screen } from '@testing-library/react-native';
import { PaperProvider } from 'react-native-paper';

import { categoryShares, type CategoryInfo } from '@/domain/insights';
import { paperLightTheme } from '@/theme';

import { CategoryDonut } from './CategoryDonut';

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  jest.runOnlyPendingTimers();
  jest.useRealTimers();
});

const cat = (id: string): CategoryInfo => ({ id, name: id, icon: 'tag', color: '#4F46E5' });

async function renderDonut(totals: [string, number][]) {
  const shares = categoryShares(new Map(totals), new Map(totals.map(([id]) => [id, cat(id)])));
  const total = totals.reduce((t, [, v]) => t + v, 0);
  await render(
    <PaperProvider theme={paperLightTheme}>
      <CategoryDonut shares={shares} total={total} format={(n) => `${n}m`} noun="logged" />
    </PaperProvider>,
  );
}

describe('CategoryDonut with the real chart library', () => {
  it('draws a single category at 100%', async () => {
    await renderDonut([['Sleep', 450]]);
    expect(screen.getByLabelText('Sleep: 450m, 100%')).toBeOnTheScreen();
  });

  it('draws seven categories folded into six, and focuses one on tap', async () => {
    await renderDonut(['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((id, i) => [id, 70 - i * 10]));
    expect(screen.getByLabelText(/^Other: /)).toBeOnTheScreen();
    await fireEvent.press(screen.getByLabelText(/^a: 70m/));
    // The drawing is hidden from screen readers (the legend rows say the same), so look inside it
    expect(screen.getAllByText('a · 25%', { includeHiddenElements: true }).length).toBeGreaterThan(
      0,
    );
  });
});
