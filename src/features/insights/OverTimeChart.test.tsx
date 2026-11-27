/**
 * The real chart library (not stubbed): stacked bars for days with nothing logged once crashed
 * the Time insights, because the library reads the first stack of every bar.
 */
import { fireEvent, render, screen } from '@testing-library/react-native';
import { PaperProvider } from 'react-native-paper';

import { buckets, periodRange } from '@/domain/insights';
import { paperLightTheme } from '@/theme';

import { OverTimeChart } from './OverTimeChart';

const week = buckets('week', periodRange('week', '2026-11-25'));

// The library starts label animations on timers; run them inside the test, not after it
beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  jest.runOnlyPendingTimers();
  jest.useRealTimers();
});

async function renderChart(stacked: boolean, line = false) {
  await render(
    <PaperProvider theme={paperLightTheme}>
      <OverTimeChart
        points={week.map((bucket, i) => ({
          bucket,
          value: i === 2 ? 90 : 0, // only Wednesday has anything
          segments: stacked
            ? [
                { color: '#4F46E5', value: i === 2 ? 60 : 0, name: 'Sleep' },
                { color: '#0EA5E9', value: i === 2 ? 30 : 0, name: 'Office' },
              ]
            : undefined,
        }))}
        toAxis={(m) => m / 60}
        axisLabel={(h) => `${h}h`}
        format={(m) => `${m}m`}
        color="#4F46E5"
        line={line}
        describe={(b) => b.label}
      />
    </PaperProvider>,
  );
  // The chart draws once it knows its width
  await fireEvent(screen.getByText('Tap a bar for details').parent!, 'layout', {
    nativeEvent: { layout: { width: 320, height: 200, x: 0, y: 0 } },
  });
}

describe('OverTimeChart with the real chart library', () => {
  it('draws stacked bars when most days are empty', async () => {
    await renderChart(true);
    expect(screen.getByText('Wed')).toBeOnTheScreen();
  });

  it('draws plain bars and the yearly line', async () => {
    await renderChart(false);
    expect(screen.getByText('Wed')).toBeOnTheScreen();
    await renderChart(false, true);
    expect(screen.getByText('Wed')).toBeOnTheScreen();
  });
});
