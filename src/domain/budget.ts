/**
 * Budget thresholds (PRD US-B2). Integer math only: no floating point anywhere.
 * - 'ok'       below 90%
 * - 'warning'  from 90% up to (not including) 100%   → spent * 100 >= budget * 90
 * - 'exceeded' at 100% or more                        → spent >= budget
 */
export type BudgetLevel = 'ok' | 'warning' | 'exceeded';

export type BudgetStatus = {
  /** Whole percent used, rounded down (e.g. 89.99% → 89). Can exceed 100. */
  percentUsed: number;
  level: BudgetLevel;
  /** Amount left before the budget is reached; 0 once reached or exceeded. */
  remainingPaise: number;
  /** Amount over the budget; 0 while under it. */
  overPaise: number;
};

export function budgetStatus(spentPaise: number, budgetPaise: number): BudgetStatus {
  if (!Number.isSafeInteger(spentPaise) || spentPaise < 0) {
    throw new RangeError(`spentPaise must be a non-negative integer, got ${spentPaise}`);
  }
  if (!Number.isSafeInteger(budgetPaise) || budgetPaise <= 0) {
    throw new RangeError(`budgetPaise must be a positive integer, got ${budgetPaise}`);
  }

  // Integer division: (a - a % b) / b is exact, unlike Math.floor on a float quotient.
  const scaled = spentPaise * 100;
  const percentUsed = (scaled - (scaled % budgetPaise)) / budgetPaise;

  let level: BudgetLevel = 'ok';
  if (spentPaise >= budgetPaise) level = 'exceeded';
  else if (spentPaise * 100 >= budgetPaise * 90) level = 'warning';

  return {
    percentUsed,
    level,
    remainingPaise: Math.max(budgetPaise - spentPaise, 0),
    overPaise: Math.max(spentPaise - budgetPaise, 0),
  };
}
