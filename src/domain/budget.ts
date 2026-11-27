import { monthRange, parseDateString } from './dates';
import { formatInr } from './money';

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

// ---------------------------------------------------------------------------------------------
// Banners and pace (PRD US-B2, US-B3; UX_FLOWS 4.6)

export type BudgetLine = {
  /** null = the overall monthly budget. */
  categoryId: string | null;
  /** "Food"; ignored for the overall budget. */
  name: string;
  budgetPaise: number;
  spentPaise: number;
};

export type BudgetBanner = {
  key: string;
  level: Exclude<BudgetLevel, 'ok'>;
  text: string;
};

function budgetName(line: BudgetLine): string {
  return line.categoryId === null ? 'overall' : line.name;
}

/** Banner copy, stating facts and what is left, never blame (UX_FLOWS §8). */
export function bannerText(line: BudgetLine): string | null {
  const status = budgetStatus(line.spentPaise, line.budgetPaise);
  const name = budgetName(line);
  if (status.level === 'exceeded') {
    return status.overPaise === 0
      ? `${capitalize(name)} budget fully used.`
      : `${capitalize(name)} budget exceeded by ${formatInr(status.overPaise)}.`;
  }
  if (status.level === 'warning') {
    return `${status.percentUsed}% of ${name} budget used. ${formatInr(status.remainingPaise)} left.`;
  }
  return null;
}

/** Banners for every budget at 90% or more this month: exceeded first, then by % used. */
export function budgetBanners(lines: BudgetLine[]): BudgetBanner[] {
  return lines
    .map((line) => ({ line, status: budgetStatus(line.spentPaise, line.budgetPaise) }))
    .filter(({ status }) => status.level !== 'ok')
    .sort(
      (a, b) =>
        Number(b.status.level === 'exceeded') - Number(a.status.level === 'exceeded') ||
        b.status.percentUsed - a.status.percentUsed,
    )
    .map(({ line, status }) => ({
      key: line.categoryId ?? 'overall',
      level: status.level as BudgetBanner['level'],
      text: bannerText(line)!,
    }));
}

/** "1st", "2nd", "3rd", "4th", "11th", "22nd". */
export function ordinal(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${{ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th'}`;
}

/** How many points ahead of the calendar spending must be before the pace hint shows. */
export const PACE_MARGIN_PERCENT = 10;

/**
 * Pace hint (US-B3): "It's the 10th and you've used 60% of Food." Shown only while the budget is
 * not yet exceeded and spending runs ahead of the month (by PACE_MARGIN_PERCENT points or more).
 */
export function paceHint(line: BudgetLine, today: string): string | null {
  const status = budgetStatus(line.spentPaise, line.budgetPaise);
  if (status.level === 'exceeded' || status.percentUsed === 0) return null;
  const date = parseDateString(today);
  const day = date.getDate();
  const daysInMonth = parseDateString(monthRange(today).end).getDate();
  const monthPercent = Math.floor((day * 100) / daysInMonth);
  if (status.percentUsed < monthPercent + PACE_MARGIN_PERCENT) return null;
  return `It's the ${ordinal(day)} and you've used ${status.percentUsed}% of ${budgetName(line)}.`;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
