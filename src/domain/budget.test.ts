import { bannerText, budgetBanners, budgetStatus, ordinal, paceHint } from './budget';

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

describe('budget banners', () => {
  const food = { categoryId: 'food', name: 'Food', budgetPaise: 400000 };

  it('uses the PRD copy at 90% and over 100%', () => {
    expect(bannerText({ ...food, spentPaise: 360000 })).toBe('90% of Food budget used. ₹400 left.');
    expect(bannerText({ ...food, spentPaise: 425000 })).toBe('Food budget exceeded by ₹250.');
    expect(bannerText({ ...food, spentPaise: 400000 })).toBe('Food budget fully used.');
    expect(bannerText({ ...food, spentPaise: 100 })).toBeNull();
  });

  it('names the overall budget', () => {
    expect(
      bannerText({ categoryId: null, name: '', budgetPaise: 3000000, spentPaise: 3100000 }),
    ).toBe('Overall budget exceeded by ₹1,000.');
  });

  it('lists only budgets at 90% or more, exceeded first', () => {
    const banners = budgetBanners([
      { ...food, spentPaise: 380000 },
      { categoryId: 'travel', name: 'Travel', budgetPaise: 100000, spentPaise: 120000 },
      { categoryId: 'fun', name: 'Fun', budgetPaise: 100000, spentPaise: 10000 },
    ]);
    expect(banners.map((b) => [b.key, b.level])).toEqual([
      ['travel', 'exceeded'],
      ['food', 'warning'],
    ]);
  });
});

describe('ordinal', () => {
  it.each([
    [1, '1st'],
    [2, '2nd'],
    [3, '3rd'],
    [4, '4th'],
    [11, '11th'],
    [12, '12th'],
    [13, '13th'],
    [21, '21st'],
    [22, '22nd'],
    [30, '30th'],
  ])('%i → %s', (n, text) => expect(ordinal(n)).toBe(text));
});

describe('paceHint', () => {
  const food = { categoryId: 'food', name: 'Food', budgetPaise: 400000 };

  it('speaks up when spending runs well ahead of the month (PRD example)', () => {
    // 10 Nov is 33% of November; 60% used is ahead by more than 10 points
    expect(paceHint({ ...food, spentPaise: 240000 }, '2026-11-10')).toBe(
      "It's the 10th and you've used 60% of Food.",
    );
  });

  it('stays quiet when on pace, unused or already exceeded', () => {
    expect(paceHint({ ...food, spentPaise: 160000 }, '2026-11-10')).toBeNull(); // 40%
    expect(paceHint({ ...food, spentPaise: 0 }, '2026-11-10')).toBeNull();
    expect(paceHint({ ...food, spentPaise: 500000 }, '2026-11-10')).toBeNull();
  });
});
