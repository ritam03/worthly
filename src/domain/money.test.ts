import {
  compactInr,
  formatAmountInput,
  formatDuration,
  formatInr,
  MAX_AMOUNT_PAISE,
  paiseToInput,
  parseRupeesToPaise,
} from './money';

describe('formatInr', () => {
  it.each([
    [0, '₹0'],
    [1, '₹0.01'],
    [50, '₹0.50'],
    [18000, '₹180'],
    [18050, '₹180.50'],
    [18005, '₹180.05'],
    [99900, '₹999'],
    [100000, '₹1,000'],
    [1234550, '₹12,345.50'],
    [12345600, '₹1,23,456'],
    [100000000, '₹10,00,000'],
    [999999999, '₹99,99,999.99'],
    [1000000000000, '₹10,00,00,00,000'],
  ])('formats %i paise as %s', (paise, expected) => {
    expect(formatInr(paise)).toBe(expected);
  });

  it('formats negatives with the sign before ₹', () => {
    expect(formatInr(-18000)).toBe('-₹180');
    expect(formatInr(-12345650)).toBe('-₹1,23,456.50');
  });

  it('rejects non-integer paise', () => {
    expect(() => formatInr(180.5)).toThrow(RangeError);
    expect(() => formatInr(Number.NaN)).toThrow(RangeError);
  });
});

describe('parseRupeesToPaise', () => {
  it.each([
    ['180', 18000],
    ['180.5', 18050],
    ['180.50', 18050],
    ['1,234.50', 123450],
    ['₹ 99', 9900],
    ['₹99', 9900],
    ['  42  ', 4200],
    ['0.01', 1],
    ['.5', 50],
    ['007', 700],
    ['9999999.99', MAX_AMOUNT_PAISE],
  ])('parses %j as %i paise', (input, expected) => {
    expect(parseRupeesToPaise(input)).toBe(expected);
  });

  it.each([
    [''],
    ['   '],
    ['₹'],
    ['0'],
    ['0.00'],
    ['-5'],
    ['-0.5'],
    ['abc'],
    ['12a'],
    ['1e3'],
    ['180.555'],
    ['180.'],
    ['1.2.3'],
    ['10000000'],
    ['9999999.991'],
    ['99999999999999999999'],
  ])('returns null for %j', (input) => {
    expect(parseRupeesToPaise(input)).toBeNull();
  });

  it('accepts the exact maximum and rejects one paisa more', () => {
    expect(parseRupeesToPaise('9999999.99')).toBe(999999999);
    expect(parseRupeesToPaise('10000000.00')).toBeNull();
  });
});

describe('formatDuration', () => {
  it.each([
    [150, '2h 30m'],
    [45, '45m'],
    [120, '2h'],
    [0, '0m'],
    [1, '1m'],
    [60, '1h'],
    [61, '1h 1m'],
    [1440, '24h'],
  ])('formats %i minutes as %s', (minutes, expected) => {
    expect(formatDuration(minutes)).toBe(expected);
  });

  it('rejects negative and non-integer minutes', () => {
    expect(() => formatDuration(-1)).toThrow(RangeError);
    expect(() => formatDuration(1.5)).toThrow(RangeError);
  });
});

describe('formatAmountInput (as the user types)', () => {
  it.each([
    ['', ''],
    ['1', '1'],
    ['1234', '1,234'],
    ['123456', '1,23,456'],
    ['1,23,4567', '12,34,567'],
    ['.', '0.'],
    ['0', '0'],
    ['00', '0'],
    ['007', '7'],
    ['12.', '12.'],
    ['12.5', '12.5'],
    ['12.345', '12.34'],
    ['1.2.3', '1.23'],
    ['₹ 99abc', '99'],
    ['123456789', '12,34,567'],
  ])('%j → %j', (typed, shown) => {
    expect(formatAmountInput(typed)).toBe(shown);
  });

  it('always produces text that parses (or is empty or zero)', () => {
    for (const typed of ['5', '1234.5', '99,99,999.99', '.5']) {
      expect(parseRupeesToPaise(formatAmountInput(typed))).not.toBeNull();
    }
  });
});

describe('paiseToInput', () => {
  it('formats paise as editable text without the ₹ sign', () => {
    expect(paiseToInput(12345600)).toBe('1,23,456');
    expect(paiseToInput(18050)).toBe('180.50');
    expect(parseRupeesToPaise(paiseToInput(18050))).toBe(18050);
  });
});

describe('compactInr (chart axes)', () => {
  it.each([
    [0, '₹0'],
    [85000, '₹850'],
    [150000, '₹1.5k'],
    [1200000, '₹12k'],
    [12000000, '₹1.2L'],
    [250000000, '₹25L'],
    [3000000000, '₹3Cr'],
    [-150000, '-₹1.5k'],
  ])('%i paise → %s', (paise, text) => expect(compactInr(paise)).toBe(text));
});
