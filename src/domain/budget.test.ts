import { budgetStatus } from './budget';

describe('budgetStatus', () => {
  it('required case: ₹4,000 budget with ₹3,600 spent is a warning with ₹400 left', () => {
    expect(budgetStatus(360000, 400000)).toEqual({
      percentUsed: 90,
      level: 'warning',
      remainingPaise: 40000,
      overPaise: 0,
    });
  });

  it('is a warning at exactly 90%', () => {
    expect(budgetStatus(90, 100).level).toBe('warning');
    expect(budgetStatus(900, 1000).level).toBe('warning');
  });

  it('is ok just below 90%', () => {
    const status = budgetStatus(359999, 400000);
    expect(status.level).toBe('ok');
    expect(status.percentUsed).toBe(89);
    expect(status.remainingPaise).toBe(40001);
  });

  it('is a warning just below 100%', () => {
    const status = budgetStatus(399999, 400000);
    expect(status.level).toBe('warning');
    expect(status.percentUsed).toBe(99);
    expect(status.remainingPaise).toBe(1);
  });

  it('is exceeded at exactly 100%', () => {
    expect(budgetStatus(400000, 400000)).toEqual({
      percentUsed: 100,
      level: 'exceeded',
      remainingPaise: 0,
      overPaise: 0,
    });
  });

  it('is exceeded over 100% and reports the overage', () => {
    expect(budgetStatus(425000, 400000)).toEqual({
      percentUsed: 106,
      level: 'exceeded',
      remainingPaise: 0,
      overPaise: 25000,
    });
    expect(budgetStatus(1200000, 400000).percentUsed).toBe(300);
  });

  it('is ok with nothing spent', () => {
    expect(budgetStatus(0, 400000)).toEqual({
      percentUsed: 0,
      level: 'ok',
      remainingPaise: 400000,
      overPaise: 0,
    });
  });

  it('handles budgets where 90% is not a whole number of paise', () => {
    // 90% of 333 = 299.7 paise: 299 is ok, 300 is a warning.
    expect(budgetStatus(299, 333).level).toBe('ok');
    expect(budgetStatus(300, 333).level).toBe('warning');
  });

  it('works at the maximum amount without precision loss', () => {
    const status = budgetStatus(999999999, 999999999);
    expect(status.level).toBe('exceeded');
    expect(status.percentUsed).toBe(100);
  });

  it('rejects invalid input', () => {
    expect(() => budgetStatus(-1, 100)).toThrow(RangeError);
    expect(() => budgetStatus(10.5, 100)).toThrow(RangeError);
    expect(() => budgetStatus(10, 0)).toThrow(RangeError);
    expect(() => budgetStatus(10, -100)).toThrow(RangeError);
  });
});
