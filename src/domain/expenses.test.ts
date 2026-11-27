import {
  expenseErrors,
  groupByDay,
  incomeProgress,
  orderByUsage,
  presetRange,
  quickItemOffer,
  savedMessage,
  sumPaise,
  usageSince,
} from './expenses';

const e = (id: string, entryDate: string, amountPaise: number) => ({ id, entryDate, amountPaise });

describe('groupByDay', () => {
  it('groups consecutive entries by day and totals each day', () => {
    const sections = groupByDay([
      e('a', '2026-11-27', 1500),
      e('b', '2026-11-27', 12000),
      e('c', '2026-11-25', 3000),
    ]);
    expect(sections.map((s) => [s.date, s.totalPaise, s.data.map((x) => x.id)])).toEqual([
      ['2026-11-27', 13500, ['a', 'b']],
      ['2026-11-25', 3000, ['c']],
    ]);
  });

  it('returns nothing for no entries', () => {
    expect(groupByDay([])).toEqual([]);
  });
});

describe('sumPaise', () => {
  it('adds integer paise', () => {
    expect(sumPaise([e('a', '2026-11-27', 10), e('b', '2026-11-27', 20)])).toBe(30);
    expect(sumPaise([])).toBe(0);
  });
});

describe('presetRange', () => {
  const today = '2026-11-27'; // a Friday
  it('covers the Monday-to-Sunday week', () => {
    expect(presetRange('this-week', today)).toEqual({ start: '2026-11-23', end: '2026-11-29' });
  });
  it('covers this and last calendar month', () => {
    expect(presetRange('this-month', today)).toEqual({ start: '2026-11-01', end: '2026-11-30' });
    expect(presetRange('last-month', today)).toEqual({ start: '2026-10-01', end: '2026-10-31' });
  });
  it('covers three full months including this one', () => {
    expect(presetRange('last-3-months', today)).toEqual({
      start: '2026-09-01',
      end: '2026-11-30',
    });
  });
  it('crosses the year for last month in January', () => {
    expect(presetRange('last-month', '2026-01-10')).toEqual({
      start: '2025-12-01',
      end: '2025-12-31',
    });
  });
  it('has no limit for all time', () => {
    expect(presetRange('all', today)).toBeNull();
  });
});

describe('orderByUsage', () => {
  const cats = [
    { id: 'rent', sortOrder: 0 },
    { id: 'food', sortOrder: 1 },
    { id: 'travel', sortOrder: 2 },
  ];
  it('puts the most used first and keeps the user order for ties', () => {
    const usage = new Map([
      ['travel', 4],
      ['food', 9],
    ]);
    expect(orderByUsage(cats, usage).map((c) => c.id)).toEqual(['food', 'travel', 'rent']);
  });
  it('keeps the user order when nothing is used yet, without mutating the input', () => {
    expect(orderByUsage(cats, new Map()).map((c) => c.id)).toEqual(['rent', 'food', 'travel']);
    expect(cats[0]!.id).toBe('rent');
  });
  it('looks back 60 days', () => {
    expect(usageSince('2026-11-27')).toBe('2026-09-28');
  });
});

describe('expenseErrors', () => {
  const today = '2026-11-27';
  const valid = { amount: '120', categoryId: 'food', entryDate: today };

  it('accepts a valid expense, including a past date', () => {
    expect(expenseErrors(valid, today)).toEqual({});
    expect(expenseErrors({ ...valid, entryDate: '2025-01-01' }, today)).toEqual({});
  });
  it('requires an amount greater than zero', () => {
    expect(expenseErrors({ ...valid, amount: '' }, today).amount).toBe('Enter an amount');
    expect(expenseErrors({ ...valid, amount: '0' }, today).amount).toMatch(/between/);
    expect(expenseErrors({ ...valid, amount: '1,00,00,000' }, today).amount).toMatch(/between/);
  });
  it('requires a category', () => {
    expect(expenseErrors({ ...valid, categoryId: null }, today).category).toBe('Pick a category');
  });
  it('refuses future dates', () => {
    expect(expenseErrors({ ...valid, entryDate: '2026-11-28' }, today).date).toBeDefined();
  });
});

describe('quickItemOffer', () => {
  it('offers the cleaned note as a name', () => {
    expect(quickItemOffer('  Masala   dosa ', ['Chai'])).toBe('Masala dosa');
  });
  it('does not offer an empty, too long or existing name', () => {
    expect(quickItemOffer('   ', [])).toBeNull();
    expect(quickItemOffer('x'.repeat(41), [])).toBeNull();
    expect(quickItemOffer('chai', ['Chai'])).toBeNull();
  });
});

describe('savedMessage', () => {
  it('names the amount and category', () => {
    expect(savedMessage(12000, 'Food')).toBe('Saved ₹120 · Food');
  });
});

describe('incomeProgress', () => {
  it('shows the share of income spent and what is left', () => {
    expect(incomeProgress(1425000, 3000000)).toEqual({
      fraction: 0.475,
      percent: 48,
      leftPaise: 1575000,
    });
  });
  it('clamps the bar but not the percent when over income', () => {
    expect(incomeProgress(3300000, 3000000)).toEqual({
      fraction: 1,
      percent: 110,
      leftPaise: -300000,
    });
  });
  it('is null without an income', () => {
    expect(incomeProgress(100, null)).toBeNull();
    expect(incomeProgress(100, 0)).toBeNull();
  });
});
