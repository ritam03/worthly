import { expenseErrors, incomeProgress, savedMessage, sumPaise } from './expenses';

const e = (id: string, entryDate: string, amountPaise: number) => ({ id, entryDate, amountPaise });

describe('sumPaise', () => {
  it('adds integer paise', () => {
    expect(sumPaise([e('a', '2026-11-27', 10), e('b', '2026-11-27', 20)])).toBe(30);
    expect(sumPaise([])).toBe(0);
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
