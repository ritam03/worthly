import {
  duplicateGroups,
  categoryNameError,
  cleanName,
  minutesToParts,
  parseDefaultAmount,
  parseDefaultDuration,
  partsToMinutes,
  quickItemNameError,
  quickItemSuggestions,
} from './categories';

const others = [
  { id: 'a', name: 'Food' },
  { id: 'b', name: 'PG  Rent' },
];

describe('category names', () => {
  it('cleans spacing', () => {
    expect(cleanName('  Weekend   Plans ')).toBe('Weekend Plans');
  });

  it('requires a name of at most 40 characters', () => {
    expect(categoryNameError('   ', others)).toBe('Give it a name');
    expect(categoryNameError('x'.repeat(41), others)).toMatch(/under 40/);
    expect(categoryNameError('x'.repeat(40), others)).toBeNull();
  });

  it('is unique per list, ignoring case and spaces, except for itself', () => {
    expect(categoryNameError(' food ', others)).toMatch(/already have/);
    expect(categoryNameError('pg rent', others)).toMatch(/already have/);
    expect(categoryNameError('FOOD', others, 'a')).toBeNull(); // renaming Food → FOOD
    expect(categoryNameError('Snacks', others)).toBeNull();
  });

  it('checks quick item names within their category', () => {
    expect(quickItemNameError('chai', [{ id: 'q', name: 'Chai' }])).toMatch(/already has/);
    expect(quickItemNameError('Chai', [{ id: 'q', name: 'Chai' }], 'q')).toBeNull();
  });
});

describe('default amount', () => {
  it('is optional, parses rupees, and rejects bad input', () => {
    expect(parseDefaultAmount('')).toEqual({ ok: true, paise: null });
    expect(parseDefaultAmount('15')).toEqual({ ok: true, paise: 1500 });
    expect(parseDefaultAmount('₹1,234.50')).toEqual({ ok: true, paise: 123450 });
    expect(parseDefaultAmount('0')).toMatchObject({ ok: false });
    expect(parseDefaultAmount('abc')).toMatchObject({ ok: false });
  });
});

describe('durations', () => {
  it('converts hours and minutes both ways', () => {
    expect(partsToMinutes('2', '30')).toBe(150);
    expect(partsToMinutes('', '45')).toBe(45);
    expect(partsToMinutes('1', '60')).toBeNull();
    expect(partsToMinutes('1.5', '')).toBeNull();
    expect(minutesToParts(150)).toEqual({ hours: '2', minutes: '30' });
    expect(minutesToParts(45)).toEqual({ hours: '', minutes: '45' });
    expect(minutesToParts(null)).toEqual({ hours: '', minutes: '' });
  });

  it('is optional and limited to 1 minute .. 24 hours', () => {
    expect(parseDefaultDuration('', '')).toEqual({ ok: true, minutes: null });
    expect(parseDefaultDuration('0', '45')).toEqual({ ok: true, minutes: 45 });
    expect(parseDefaultDuration('24', '0')).toEqual({ ok: true, minutes: 1440 });
    expect(parseDefaultDuration('24', '1')).toMatchObject({ ok: false });
    expect(parseDefaultDuration('0', '0')).toMatchObject({ ok: false });
    expect(parseDefaultDuration('x', '')).toMatchObject({ ok: false });
  });
});

describe('quickItemSuggestions', () => {
  it('suggests presets for default categories, minus ones already added', () => {
    const food = quickItemSuggestions('money', 'Food', ['chai']);
    expect(food.map((s) => s.name)).toEqual(['Breakfast', 'Lunch', 'Dinner', 'Snacks']);
    expect(food[1]).toEqual({ name: 'Lunch', amountPaise: 12000 });
    expect(quickItemSuggestions('time', ' eating ', [])[0]).toEqual({
      name: 'Lunch',
      durationMinutes: 45,
    });
    expect(quickItemSuggestions('money', 'Something custom', [])).toEqual([]);
  });
});

describe('duplicateGroups', () => {
  const c = (id: string, name: string, createdAt: string) => ({ id, name, createdAt });
  it('groups same names ignoring case and spaces, oldest first', () => {
    const groups = duplicateGroups([
      c('b', 'food ', '2026-11-20T10:00:00Z'),
      c('a', 'Food', '2026-11-01T10:00:00Z'),
      c('r', 'Rent', '2026-11-01T10:00:00Z'),
    ]);
    expect(groups.map((g) => g.map((x) => x.id))).toEqual([['a', 'b']]);
  });
  it('finds nothing when names are unique', () => {
    expect(duplicateGroups([c('a', 'Food', '1'), c('b', 'Rent', '2')])).toEqual([]);
  });
});
