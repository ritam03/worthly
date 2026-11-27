import {
  formatDayLabel,
  greetingFor,
  monthRange,
  parseDateString,
  previousPeriod,
  toDateString,
  weekRange,
} from './dates';

// jest.global-setup.js runs every test in Asia/Kolkata (IST, UTC+5:30).

describe('toDateString', () => {
  it('formats a local date with zero padding', () => {
    expect(toDateString(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(toDateString(new Date(2026, 10, 18, 23, 59, 59))).toBe('2026-11-18');
  });

  it('uses the local calendar date, not the UTC date', () => {
    // 20:00 UTC on the 18th is 01:30 IST on the 19th.
    const lateUtc = new Date('2026-11-18T20:00:00Z');
    expect(lateUtc.toISOString().slice(0, 10)).toBe('2026-11-18');
    expect(toDateString(lateUtc)).toBe('2026-11-19');

    // 00:30 IST on the 19th is still the 18th in UTC.
    const earlyIst = new Date(2026, 10, 19, 0, 30);
    expect(earlyIst.toISOString().slice(0, 10)).toBe('2026-11-18');
    expect(toDateString(earlyIst)).toBe('2026-11-19');
  });

  it('rejects an invalid Date', () => {
    expect(() => toDateString(new Date('nope'))).toThrow(RangeError);
  });
});

describe('parseDateString', () => {
  it('round-trips with toDateString', () => {
    expect(toDateString(parseDateString('2026-11-18'))).toBe('2026-11-18');
  });

  it.each(['2026-02-30', '2025-02-29', '2026-13-01', '2026-1-5', '18/11/2026', ''])(
    'rejects %j',
    (input) => {
      expect(() => parseDateString(input)).toThrow(RangeError);
    },
  );

  it('accepts 29 February in a leap year', () => {
    expect(toDateString(parseDateString('2028-02-29'))).toBe('2028-02-29');
  });
});

describe('weekRange (Monday to Sunday)', () => {
  it.each([
    ['2026-11-16', '2026-11-16', '2026-11-22'], // Monday
    ['2026-11-18', '2026-11-16', '2026-11-22'], // Wednesday
    ['2026-11-22', '2026-11-16', '2026-11-22'], // Sunday belongs to the week before it
    ['2026-12-31', '2026-12-28', '2027-01-03'], // crosses a year boundary
    ['2026-03-01', '2026-02-23', '2026-03-01'], // crosses a month boundary
  ])('week of %s is %s to %s', (date, start, end) => {
    expect(weekRange(date)).toEqual({ start, end });
  });
});

describe('monthRange', () => {
  it.each([
    ['2026-11-18', '2026-11-01', '2026-11-30'],
    ['2026-01-01', '2026-01-01', '2026-01-31'],
    ['2026-12-31', '2026-12-01', '2026-12-31'],
    ['2026-02-10', '2026-02-01', '2026-02-28'], // February, common year
    ['2028-02-10', '2028-02-01', '2028-02-29'], // February, leap year
    ['2100-02-10', '2100-02-01', '2100-02-28'], // century, not a leap year
    ['2000-02-10', '2000-02-01', '2000-02-29'], // divisible by 400, leap year
  ])('month of %s is %s to %s', (date, start, end) => {
    expect(monthRange(date)).toEqual({ start, end });
  });
});

describe('previousPeriod', () => {
  it('gives the previous Monday-to-Sunday week', () => {
    expect(previousPeriod(weekRange('2026-11-18'))).toEqual({
      start: '2026-11-09',
      end: '2026-11-15',
    });
  });

  it('crosses a year boundary for weeks', () => {
    expect(previousPeriod({ start: '2027-01-04', end: '2027-01-10' })).toEqual({
      start: '2026-12-28',
      end: '2027-01-03',
    });
  });

  it('gives the previous full calendar month for a full month', () => {
    expect(previousPeriod(monthRange('2026-11-18'))).toEqual({
      start: '2026-10-01',
      end: '2026-10-31',
    });
    expect(previousPeriod(monthRange('2026-03-05'))).toEqual({
      start: '2026-02-01',
      end: '2026-02-28',
    });
    expect(previousPeriod(monthRange('2028-03-05'))).toEqual({
      start: '2028-02-01',
      end: '2028-02-29',
    });
    expect(previousPeriod(monthRange('2026-01-15'))).toEqual({
      start: '2025-12-01',
      end: '2025-12-31',
    });
  });

  it('uses the same number of days for any other range', () => {
    expect(previousPeriod({ start: '2026-11-18', end: '2026-11-18' })).toEqual({
      start: '2026-11-17',
      end: '2026-11-17',
    });
    expect(previousPeriod({ start: '2026-11-10', end: '2026-11-19' })).toEqual({
      start: '2026-10-31',
      end: '2026-11-09',
    });
  });

  it('rejects a range whose end is before its start', () => {
    expect(() => previousPeriod({ start: '2026-11-18', end: '2026-11-17' })).toThrow(RangeError);
  });
});

describe('greetingFor', () => {
  it.each([
    [4, 59, 'Good evening'],
    [5, 0, 'Good morning'],
    [11, 59, 'Good morning'],
    [12, 0, 'Good afternoon'],
    [16, 59, 'Good afternoon'],
    [17, 0, 'Good evening'],
    [23, 30, 'Good evening'],
  ])('%i:%i is %s', (h, m, expected) => {
    expect(greetingFor(new Date(2026, 10, 27, h, m))).toBe(expected);
  });
});

describe('formatDayLabel', () => {
  it('formats as weekday, day and short month', () => {
    expect(formatDayLabel(new Date(2026, 10, 27))).toBe('Fri, 27 Nov');
    expect(formatDayLabel(new Date(2026, 0, 5))).toBe('Mon, 5 Jan');
  });
});
