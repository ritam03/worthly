import {
  averagePerDay,
  bucketTotals,
  buckets,
  categoryShares,
  changeSummary,
  combinedThemes,
  comparisonRange,
  elapsedDays,
  moneyHighlights,
  percentChange,
  periodRange,
  periodTitle,
  shiftPeriod,
  stackedBuckets,
  timeHighlights,
  type CategoryInfo,
} from './insights';

const cat = (id: string, name = id): CategoryInfo => ({ id, name, icon: 'tag', color: '#000000' });
const lookup = (...cats: CategoryInfo[]) => new Map(cats.map((c) => [c.id, c]));

describe('periods', () => {
  it('finds the week, month and year around a day', () => {
    expect(periodRange('week', '2026-11-28')).toEqual({ start: '2026-11-23', end: '2026-11-29' });
    expect(periodRange('month', '2026-11-28')).toEqual({ start: '2026-11-01', end: '2026-11-30' });
    expect(periodRange('year', '2028-02-29')).toEqual({ start: '2028-01-01', end: '2028-12-31' });
  });

  it('moves between periods', () => {
    expect(shiftPeriod('week', '2026-11-28', -1)).toBe('2026-11-21');
    expect(shiftPeriod('month', '2026-03-31', -1)).toBe('2026-02-01');
    expect(shiftPeriod('year', '2026-11-28', -1)).toBe('2025-11-01');
  });

  it('titles each period', () => {
    expect(periodTitle('week', { start: '2026-11-23', end: '2026-11-29' })).toBe('23 – 29 Nov');
    expect(periodTitle('week', { start: '2026-12-28', end: '2027-01-03' })).toBe('28 Dec – 3 Jan');
    expect(periodTitle('month', periodRange('month', '2026-11-05'))).toBe('November 2026');
    expect(periodTitle('year', periodRange('year', '2026-11-05'))).toBe('2026');
  });
});

describe('comparisonRange', () => {
  it('compares a period in progress with the same stretch last time', () => {
    expect(comparisonRange('month', periodRange('month', '2026-11-28'), '2026-11-28')).toEqual({
      start: '2026-10-01',
      end: '2026-10-28',
    });
    // 31 March in progress vs February: clipped to February's end
    expect(comparisonRange('month', periodRange('month', '2026-03-31'), '2026-03-31')).toEqual({
      start: '2026-02-01',
      end: '2026-02-28',
    });
    expect(comparisonRange('week', periodRange('week', '2026-11-25'), '2026-11-25')).toEqual({
      start: '2026-11-16',
      end: '2026-11-18',
    });
  });

  it('compares a finished period with the whole previous one, across years', () => {
    expect(comparisonRange('month', periodRange('month', '2026-01-10'), '2026-11-28')).toEqual({
      start: '2025-12-01',
      end: '2025-12-31',
    });
    expect(comparisonRange('year', periodRange('year', '2025-06-01'), '2026-11-28')).toEqual({
      start: '2024-01-01',
      end: '2024-12-31',
    });
  });

  it('counts elapsed days for averages', () => {
    expect(elapsedDays(periodRange('week', '2026-11-25'), '2026-11-25')).toBe(3);
    expect(elapsedDays(periodRange('month', '2026-10-01'), '2026-11-28')).toBe(31);
  });
});

describe('changes', () => {
  it('rounds percent change and has nothing to compare with zero', () => {
    expect(percentChange(112, 100)).toBe(12);
    expect(percentChange(50, 200)).toBe(-75);
    expect(percentChange(50, 0)).toBeNull();
  });
  it('words the comparison calmly', () => {
    expect(changeSummary(112, 100, 'last month')).toEqual({
      direction: 'up',
      text: '12% more than last month',
    });
    expect(changeSummary(90, 100, 'last week').text).toBe('10% less than last week');
    expect(changeSummary(100, 100, 'last week')).toEqual({
      direction: null,
      text: 'Same as last week',
    });
    expect(changeSummary(5, 0, 'last year').direction).toBeNull();
  });
});

describe('buckets', () => {
  it('splits a week into days', () => {
    const b = buckets('week', periodRange('week', '2026-11-28'));
    expect(b.map((x) => x.label)).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
  });
  it('splits November 2026 into Monday-to-Sunday weeks clipped to the month', () => {
    const b = buckets('month', periodRange('month', '2026-11-28'));
    expect(b.map((x) => x.label)).toEqual(['1', '2–8', '9–15', '16–22', '23–29', '30']);
  });
  it('splits a year into months', () => {
    const b = buckets('year', periodRange('year', '2026-11-28'));
    expect(b).toHaveLength(12);
    expect(b[1]).toMatchObject({ label: 'Feb', range: { start: '2026-02-01', end: '2026-02-28' } });
  });
  it('sums days into buckets without losing a paisa', () => {
    const b = buckets('month', periodRange('month', '2026-11-28'));
    const byDay = new Map([
      ['2026-11-01', 100],
      ['2026-11-02', 250],
      ['2026-11-08', 50],
      ['2026-11-30', 7],
    ]);
    const totals = bucketTotals(byDay, b);
    expect(totals).toEqual([100, 300, 0, 0, 0, 7]);
    expect(totals.reduce((t, v) => t + v, 0)).toBe(407);
  });
});

describe('categoryShares', () => {
  it('orders by value and makes percents add up to exactly 100', () => {
    const shares = categoryShares(
      new Map([
        ['a', 1],
        ['b', 1],
        ['c', 1],
      ]),
      lookup(cat('a'), cat('b'), cat('c')),
    );
    expect(shares.map((s) => s.percent).reduce((t, p) => t + p, 0)).toBe(100);
    expect(shares.map((s) => s.percent).sort()).toEqual([33, 33, 34]);
  });

  it('folds the smallest into Other past six categories, keeping the total', () => {
    const totals = new Map(['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((id, i) => [id, 700 - i * 100]));
    const shares = categoryShares(totals, lookup(...[...totals.keys()].map((id) => cat(id))));
    expect(shares).toHaveLength(6);
    expect(shares.at(-1)).toMatchObject({ name: 'Other', isOther: true, value: 300 }); // f + g
    expect(shares.reduce((t, s) => t + s.value, 0)).toBe(2800);
  });

  it('skips zeros and is empty with nothing logged', () => {
    expect(categoryShares(new Map([['a', 0]]), lookup(cat('a')))).toEqual([]);
  });
});

describe('moneyHighlights', () => {
  const shares = categoryShares(
    new Map([
      ['food', 380000],
      ['rent', 620000],
    ]),
    lookup(cat('food', 'Food'), cat('rent', 'PG Rent')),
  );

  it('uses the PRD templates', () => {
    const lines = moneyHighlights({
      shares,
      current: new Map([
        ['food', 380000],
        ['rent', 620000],
      ]),
      previous: new Map([
        ['food', 200000],
        ['rent', 600000],
      ]),
      label: 'last month',
      budget: { name: 'Food', percentUsed: 72, daysLeft: 3 },
    });
    expect(lines).toEqual([
      'PG Rent is 62% of your spend, up 3% from last month.',
      'Food went up ₹1,800 from last month.',
      'You have used 72% of your Food budget with 3 days left.',
    ]);
  });

  it('leaves out comparisons it cannot make', () => {
    expect(
      moneyHighlights({ shares, current: new Map(), previous: new Map(), label: 'last week' }),
    ).toEqual(['PG Rent is 62% of your spend.']);
  });
});

describe('timeHighlights', () => {
  it('names the biggest rise and the biggest share', () => {
    const current = new Map([
      ['social', 360],
      ['sleep', 3000],
    ]);
    const shares = categoryShares(
      current,
      lookup(cat('social', 'Social Media'), cat('sleep', 'Sleep')),
    );
    expect(
      timeHighlights({
        shares,
        current,
        previous: new Map([
          ['social', 240],
          ['sleep', 3000],
        ]),
        period: 'week',
      }),
    ).toEqual([
      'You spent 6h on Social Media this week, 2h more than last week.',
      'Sleep is 89% of your logged time.',
    ]);
  });
});

describe('averagePerDay and combinedThemes', () => {
  it('averages over the days that have happened', () => {
    const [share] = categoryShares(new Map([['sleep', 1350]]), lookup(cat('sleep')));
    expect(averagePerDay([share!], 3)[0]!.minutes).toBe(450);
  });

  it('pairs money and time categories with the same name', () => {
    const themes = combinedThemes(
      [cat('m1', 'Weekend Plans'), cat('m2', 'Food')],
      [cat('t1', 'weekend  plans'), cat('t2', 'Sleep')],
      new Map([['m1', 210000]]),
      new Map([['t1', 300]]),
    );
    expect(themes).toEqual([
      expect.objectContaining({ name: 'Weekend Plans', paise: 210000, minutes: 300 }),
    ]);
  });
});

describe('stackedBuckets', () => {
  it('splits each bucket by the donut categories and groups the rest as Other', () => {
    const week = buckets('week', periodRange('week', '2026-11-25'));
    const grid = new Map([
      ['a', new Map([['2026-11-23', 600]])],
      [
        'b',
        new Map([
          ['2026-11-23', 60],
          ['2026-11-24', 30],
        ]),
      ],
    ]);
    const shares = categoryShares(
      new Map([
        ['a', 600],
        ['b', 90],
      ]),
      lookup(cat('a'), cat('b')),
    );
    const stacks = stackedBuckets(grid, week, shares);
    expect(stacks[0]!.segments.map((s) => s.value)).toEqual([600, 60]);
    expect(stacks[1]!.total).toBe(30);
    expect(stacks.reduce((t, s) => t + s.total, 0)).toBe(690);
  });
});
