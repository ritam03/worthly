import {
  groupByDay,
  keepOrder,
  mergeRecent,
  orderByUsage,
  presetRange,
  quickItemOffer,
  usageSince,
} from './entries';

const e = (id: string, entryDate: string, amountPaise: number) => ({ id, entryDate, amountPaise });

describe('groupByDay', () => {
  it('groups consecutive entries by day and totals each day', () => {
    const sections = groupByDay(
      [e('a', '2026-11-27', 1500), e('b', '2026-11-27', 12000), e('c', '2026-11-25', 3000)],
      (x) => x.amountPaise,
    );
    expect(sections.map((s) => [s.date, s.total, s.data.map((x) => x.id)])).toEqual([
      ['2026-11-27', 13500, ['a', 'b']],
      ['2026-11-25', 3000, ['c']],
    ]);
  });

  it('returns nothing for no entries', () => {
    expect(groupByDay([], () => 1)).toEqual([]);
  });
  it('totals with any value, such as minutes', () => {
    const rows = [
      { id: 'a', entryDate: '2026-11-27', durationMinutes: 45 },
      { id: 'b', entryDate: '2026-11-27', durationMinutes: 480 },
    ];
    expect(groupByDay(rows, (r) => r.durationMinutes)[0]!.total).toBe(525);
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

describe('keepOrder', () => {
  const ids = (xs: { id: string }[]) => xs.map((x) => x.id);
  it('keeps the opening order even when the new order differs (no chip moves on save)', () => {
    const now = [{ id: 'food' }, { id: 'rent' }, { id: 'travel' }];
    expect(ids(keepOrder(now, ['rent', 'travel', 'food']))).toEqual(['rent', 'travel', 'food']);
  });
  it('puts new items at the end and drops ones that are gone', () => {
    const now = [{ id: 'new' }, { id: 'travel' }, { id: 'rent' }];
    expect(ids(keepOrder(now, ['rent', 'food', 'travel']))).toEqual(['rent', 'travel', 'new']);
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

describe('mergeRecent', () => {
  const r = (id: string, entryDate: string, createdAt: string) => ({ id, entryDate, createdAt });
  it('interleaves money and time, newest day then newest logged, up to the limit', () => {
    const merged = mergeRecent(
      [
        r('chai', '2026-11-28', '2026-11-28T04:00:00Z'),
        r('rent', '2026-11-01', '2026-11-01T00:00:00Z'),
      ],
      [
        r('sleep', '2026-11-28', '2026-11-28T02:00:00Z'),
        r('gym', '2026-11-27', '2026-11-27T12:00:00Z'),
      ],
      3,
    );
    expect(merged.map((m) => `${m.kind}:${m.item.id}`)).toEqual([
      'money:chai',
      'time:sleep',
      'time:gym',
    ]);
  });
});
