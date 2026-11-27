/**
 * Insights for the screen (PRD 5.6): one live read per tab that gathers totals, comparisons,
 * chart buckets, shares and highlight sentences from the phone's database (ADR-11: offline and
 * instant). The numbers come from the same queries as the lists, so they match exactly.
 */
import { differenceInCalendarDays } from 'date-fns';

import { db } from '@/db/client';
import { listCategories } from '@/db/repositories/categories';
import {
  expenseTotalsByDay,
  spentByCategory,
  topExpenses,
  totalExpenses,
} from '@/db/repositories/expenses';
import {
  minutesByCategory,
  minutesByDayAndCategory,
  totalMinutes,
} from '@/db/repositories/timeEntries';
import type { Category } from '@/db/schema';
import { monthRange, parseDateString } from '@/domain/dates';
import {
  averagePerDay,
  bucketTotals,
  buckets,
  categoryShares,
  combinedThemes,
  comparisonRange,
  containsDay,
  elapsedDays,
  moneyHighlights,
  periodRange,
  previousLabel,
  stackedBuckets,
  timeHighlights,
  type BudgetUse,
  type CategoryInfo,
  type Period,
} from '@/domain/insights';
import { readOverview } from '@/features/budgets/budgetActions';
import { useLiveData } from '@/features/useLiveData';

function categories(kind: 'money' | 'time'): Map<string, Category> {
  return new Map(listCategories(db, kind, { includeArchived: true }).map((c) => [c.id, c]));
}

const info = (c: Category): CategoryInfo => ({
  id: c.id,
  name: c.name,
  icon: c.icon,
  color: c.color,
});

/** The budget closest to its limit (not yet over, at least half used) for the highlight. */
function budgetUse(today: string): BudgetUse | null {
  const best = readOverview(today)
    .categories.filter((r) => r.status && r.status.level !== 'exceeded')
    .sort((a, b) => b.status!.percentUsed - a.status!.percentUsed)[0];
  if (!best?.status || !best.category || best.status.percentUsed < 50) return null;
  const end = monthRange(today).end;
  const daysLeft = differenceInCalendarDays(parseDateString(end), parseDateString(today)) + 1;
  return { name: best.category.name, percentUsed: best.status.percentUsed, daysLeft };
}

function readMoney(period: Period, anchor: string, today: string) {
  const range = periodRange(period, anchor);
  const compare = comparisonRange(period, range, today);
  const cats = categories('money');
  const lookup = new Map([...cats].map(([id, c]) => [id, info(c)]));
  const current = spentByCategory(db, range);
  const previous = spentByCategory(db, compare);
  const shares = categoryShares(current, lookup);
  const list = buckets(period, range);
  const isCurrentMonth = period === 'month' && containsDay(range, today);
  const label = containsDay(range, today)
    ? `this point ${previousLabel(period)}`
    : previousLabel(period);

  return {
    range,
    total: totalExpenses(db, range),
    previousTotal: totalExpenses(db, compare),
    compareLabel: label,
    shares,
    bars: bucketTotals(expenseTotalsByDay(db, range), list).map((value, i) => ({
      bucket: list[i]!,
      value,
    })),
    top: topExpenses(db, range, 5),
    categories: cats,
    highlights: moneyHighlights({
      shares,
      current,
      previous,
      label: previousLabel(period),
      budget: isCurrentMonth ? budgetUse(today) : null,
    }),
    budgets: isCurrentMonth ? readOverview(today) : null,
  };
}

function readTime(period: Period, anchor: string, today: string) {
  const range = periodRange(period, anchor);
  const compare = comparisonRange(period, range, today);
  const cats = categories('time');
  const lookup = new Map([...cats].map(([id, c]) => [id, info(c)]));
  const current = minutesByCategory(db, range);
  const previous = minutesByCategory(db, compare);
  const shares = categoryShares(current, lookup);
  const list = buckets(period, range);
  const label = containsDay(range, today)
    ? `this point ${previousLabel(period)}`
    : previousLabel(period);

  return {
    range,
    total: totalMinutes(db, range),
    previousTotal: totalMinutes(db, compare),
    compareLabel: label,
    shares,
    stacks: stackedBuckets(minutesByDayAndCategory(db, range), list, shares),
    averages: averagePerDay(shares, elapsedDays(range, today)),
    days: elapsedDays(range, today),
    highlights: timeHighlights({ shares, current, previous, period }),
  };
}

/** Money and time categories with the same name, side by side for the period (US-I4). */
function readThemes(period: Period, anchor: string) {
  const range = periodRange(period, anchor);
  return combinedThemes(
    [...categories('money').values()].map(info),
    [...categories('time').values()].map(info),
    spentByCategory(db, range),
    minutesByCategory(db, range),
  );
}

export function useMoneyInsights(period: Period, anchor: string, today: string) {
  return useLiveData(() => ({
    ...readMoney(period, anchor, today),
    themes: readThemes(period, anchor),
  }));
}

export function useTimeInsights(period: Period, anchor: string, today: string) {
  return useLiveData(() => ({
    ...readTime(period, anchor, today),
    themes: readThemes(period, anchor),
  }));
}
