/**
 * Insights math and copy (PRD 5.6, UX_FLOWS 4.5). Pure functions: periods, comparisons, chart
 * buckets, category shares and the rule-based highlight sentences (no LLM). Money is paise and
 * time is minutes throughout, so chart numbers match the list totals exactly.
 */
import { addDays, differenceInCalendarDays, format } from 'date-fns';

import { nameKey } from './categories';
import {
  monthRange,
  parseDateString,
  shiftDate,
  shiftMonth,
  toDateString,
  weekRange,
  type DateRange,
} from './dates';
import { formatDuration, formatInr } from './money';

export type Period = 'week' | 'month' | 'year';

export const PERIODS: { value: Period; label: string }[] = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
];

// ---------------------------------------------------------------------------------------------
// Periods

/** The week, month or year containing `anchor`. */
export function periodRange(period: Period, anchor: string): DateRange {
  if (period === 'week') return weekRange(anchor);
  if (period === 'month') return monthRange(anchor);
  const year = anchor.slice(0, 4);
  return { start: `${year}-01-01`, end: `${year}-12-31` };
}

/** An anchor date `n` periods away. */
export function shiftPeriod(period: Period, anchor: string, n: number): string {
  if (period === 'week') return shiftDate(anchor, 7 * n);
  return shiftMonth(anchor, period === 'month' ? n : 12 * n);
}

export function containsDay(range: DateRange, day: string): boolean {
  return range.start <= day && day <= range.end;
}

/** "23 – 29 Nov", "28 Dec – 3 Jan", "November 2026", "2026". */
export function periodTitle(period: Period, range: DateRange): string {
  if (period === 'year') return range.start.slice(0, 4);
  if (period === 'month') return format(parseDateString(range.start), 'MMMM yyyy');
  const start = parseDateString(range.start);
  const end = parseDateString(range.end);
  return start.getMonth() === end.getMonth()
    ? `${start.getDate()} – ${format(end, 'd MMM')}`
    : `${format(start, 'd MMM')} – ${format(end, 'd MMM')}`;
}

export function previousLabel(period: Period): string {
  return `last ${period}`;
}

/**
 * What to compare a period with. A finished period is compared with the whole previous one. The
 * period in progress is compared with the same stretch of the previous one (1–28 Nov vs 1–28
 * Oct), so early in a month it does not look like spending fell 90%.
 */
export function comparisonRange(period: Period, range: DateRange, today: string): DateRange {
  const prevStart = periodRange(period, shiftPeriod(period, range.start, -1)).start;
  const prevFull = periodRange(period, prevStart);
  if (!containsDay(range, today)) return prevFull;
  const elapsed = differenceInCalendarDays(parseDateString(today), parseDateString(range.start));
  const end = shiftDate(prevStart, elapsed);
  return { start: prevStart, end: end < prevFull.end ? end : prevFull.end };
}

/** Days in the range that have happened (up to today), at least 1: the "per day" divisor. */
export function elapsedDays(range: DateRange, today: string): number {
  if (today < range.start) return 1;
  const end = today < range.end ? today : range.end;
  return differenceInCalendarDays(parseDateString(end), parseDateString(range.start)) + 1;
}

/** Whole-percent change, or null when there is nothing to compare with. */
export function percentChange(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) * 100) / previous);
}

/** "▲ 12% vs last month" pieces; direction null for no change or no comparison. */
export function changeSummary(
  current: number,
  previous: number,
  label: string,
): { direction: 'up' | 'down' | null; text: string } {
  const change = percentChange(current, previous);
  if (change === null) return { direction: null, text: `Nothing to compare with ${label}` };
  if (change === 0) return { direction: null, text: `Same as ${label}` };
  return {
    direction: change > 0 ? 'up' : 'down',
    text: `${Math.abs(change)}% ${change > 0 ? 'more' : 'less'} than ${label}`,
  };
}

// ---------------------------------------------------------------------------------------------
// Buckets for "over time" charts

export type Bucket = { key: string; label: string; range: DateRange };

/**
 * Week → 7 days ("Mon"…), month → Monday-to-Sunday weeks clipped to the month ("1", "2–8"…),
 * year → 12 months ("Jan"…). PRD US-I1: daily bars for a week, weekly for a month, monthly for
 * a year.
 */
export function buckets(period: Period, range: DateRange): Bucket[] {
  const start = parseDateString(range.start);
  if (period === 'week') {
    return Array.from({ length: 7 }, (_, i) => {
      const day = toDateString(addDays(start, i));
      return {
        key: day,
        label: format(parseDateString(day), 'EEE'),
        range: { start: day, end: day },
      };
    });
  }
  if (period === 'year') {
    return Array.from({ length: 12 }, (_, i) => {
      const r = monthRange(shiftMonth(range.start, i));
      return { key: r.start, label: format(parseDateString(r.start), 'MMM'), range: r };
    });
  }
  const result: Bucket[] = [];
  let cursor = range.start;
  while (cursor <= range.end) {
    const weekEnd = weekRange(cursor).end;
    const end = weekEnd < range.end ? weekEnd : range.end;
    const a = parseDateString(cursor).getDate();
    const b = parseDateString(end).getDate();
    result.push({
      key: cursor,
      label: a === b ? `${a}` : `${a}–${b}`,
      range: { start: cursor, end },
    });
    cursor = shiftDate(end, 1);
  }
  return result;
}

/** Sums a per-day map into buckets. */
export function bucketTotals(byDay: Map<string, number>, list: Bucket[]): number[] {
  return list.map((b) => {
    let total = 0;
    for (const [day, value] of byDay) if (containsDay(b.range, day)) total += value;
    return total;
  });
}

// ---------------------------------------------------------------------------------------------
// Category shares (donut + legend)

export type CategoryInfo = { id: string; name: string; icon: string; color: string };

export type Share = CategoryInfo & { value: number; percent: number; isOther: boolean };

/** At most this many donut segments; past it, the smallest fold into "Other". */
export const MAX_SLICES = 6;

export const OTHER: CategoryInfo = {
  id: 'other',
  name: 'Other',
  icon: 'dots-horizontal',
  color: '#94A3B8',
};

/**
 * Category shares of a total, biggest first. Over MAX_SLICES categories, the top 5 stay and the
 * rest become "Other". Percents use largest remainders, so they add up to exactly 100.
 */
export function categoryShares(
  totals: Map<string, number>,
  categories: Map<string, CategoryInfo>,
): Share[] {
  const unknown = (id: string): CategoryInfo => ({ ...OTHER, id, name: 'Uncategorized' });
  const rows = [...totals]
    .filter(([, v]) => v > 0)
    .map(([id, value]) => ({ ...(categories.get(id) ?? unknown(id)), value, isOther: false }))
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));

  const kept =
    rows.length > MAX_SLICES
      ? [
          ...rows.slice(0, MAX_SLICES - 1),
          {
            ...OTHER,
            value: rows.slice(MAX_SLICES - 1).reduce((t, r) => t + r.value, 0),
            isOther: true,
          },
        ]
      : rows;

  const total = kept.reduce((t, r) => t + r.value, 0);
  if (total === 0) return [];
  const raw = kept.map((r) => (r.value * 100) / total);
  const percents = raw.map(Math.floor);
  let missing = 100 - percents.reduce((t, p) => t + p, 0);
  raw
    .map((v, i) => ({ i, rest: v - Math.floor(v) }))
    .sort((a, b) => b.rest - a.rest)
    .forEach(({ i }) => {
      if (missing > 0) {
        percents[i]! += 1;
        missing -= 1;
      }
    });
  return kept.map((r, i) => ({ ...r, percent: percents[i]! }));
}

// ---------------------------------------------------------------------------------------------
// Highlights (US-I3): rule-based, calm, specific

function changeWords(current: number, previous: number, label: string): string | null {
  const change = percentChange(current, previous);
  if (change === null) return null;
  if (change === 0) return `the same as ${label}`;
  return `${change > 0 ? 'up' : 'down'} ${Math.abs(change)}% from ${label}`;
}

export type BudgetUse = { name: string; percentUsed: number; daysLeft: number };

/**
 * Money sentences, most telling first:
 * "Food is 38% of your spend, up 12% from last month."
 * "You have used 72% of your Food budget with 3 days left."
 */
export function moneyHighlights(input: {
  shares: Share[];
  current: Map<string, number>;
  previous: Map<string, number>;
  label: string;
  budget?: BudgetUse | null;
}): string[] {
  const out: string[] = [];
  const top = input.shares.find((s) => !s.isOther);
  if (top && input.shares.length > 1) {
    const words = changeWords(top.value, input.previous.get(top.id) ?? 0, input.label);
    out.push(`${top.name} is ${top.percent}% of your spend${words ? `, ${words}` : ''}.`);
  }
  const riser = biggestRise(input.current, input.previous, input.shares);
  if (riser && riser.id !== top?.id && riser.rise >= 10000) {
    out.push(`${riser.name} went up ${formatInr(riser.rise)} from ${input.label}.`);
  }
  if (input.budget) {
    const { name, percentUsed, daysLeft } = input.budget;
    out.push(
      `You have used ${percentUsed}% of your ${name} budget with ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left.`,
    );
  }
  return out;
}

/**
 * Time sentences:
 * "You spent 6h on Social Media this week, 2h more than last week."
 * "Sleep is 35% of your logged time."
 */
export function timeHighlights(input: {
  shares: Share[];
  current: Map<string, number>;
  previous: Map<string, number>;
  period: Period;
}): string[] {
  const out: string[] = [];
  const riser = biggestRise(input.current, input.previous, input.shares);
  if (riser && riser.rise >= 15) {
    out.push(
      `You spent ${formatDuration(input.current.get(riser.id) ?? 0)} on ${riser.name} this ${input.period}, ${formatDuration(riser.rise)} more than ${previousLabel(input.period)}.`,
    );
  }
  const top = input.shares.find((s) => !s.isOther);
  if (top && input.shares.length > 1) {
    out.push(`${top.name} is ${top.percent}% of your logged time.`);
  }
  return out;
}

function biggestRise(
  current: Map<string, number>,
  previous: Map<string, number>,
  shares: Share[],
): (Share & { rise: number }) | null {
  let best: (Share & { rise: number }) | null = null;
  for (const share of shares) {
    if (share.isOther) continue;
    const rise = (current.get(share.id) ?? 0) - (previous.get(share.id) ?? 0);
    if (rise > 0 && (!best || rise > best.rise)) best = { ...share, rise };
  }
  return best;
}

// ---------------------------------------------------------------------------------------------
// Time per day and the combined view

/** Average minutes per day for each share over the days that have happened. */
export function averagePerDay(shares: Share[], days: number): { share: Share; minutes: number }[] {
  return shares.map((share) => ({ share, minutes: Math.round(share.value / Math.max(1, days)) }));
}

export type Theme = {
  name: string;
  money: CategoryInfo;
  time: CategoryInfo;
  paise: number;
  minutes: number;
};

/**
 * US-I4: money and time categories with the same name (ignoring case and spaces), side by side,
 * e.g. "Weekend Plans: ₹2,100 · 5h". Only themes with some money or time in the period.
 */
export function combinedThemes(
  money: CategoryInfo[],
  time: CategoryInfo[],
  paise: Map<string, number>,
  minutes: Map<string, number>,
): Theme[] {
  const timeByName = new Map(time.map((t) => [nameKey(t.name), t]));
  return money
    .map((m) => ({ m, t: timeByName.get(nameKey(m.name)) }))
    .filter((x): x is { m: CategoryInfo; t: CategoryInfo } => x.t !== undefined)
    .map(({ m, t }) => ({
      name: m.name,
      money: m,
      time: t,
      paise: paise.get(m.id) ?? 0,
      minutes: minutes.get(t.id) ?? 0,
    }))
    .filter((theme) => theme.paise > 0 || theme.minutes > 0);
}

/**
 * Stacked bars for time (US-I2): for each bucket, one segment per share (same categories and
 * "Other" grouping as the donut, so the two always agree). `grid` is category → day → minutes.
 */
export function stackedBuckets(
  grid: Map<string, Map<string, number>>,
  list: Bucket[],
  shares: Share[],
): { bucket: Bucket; segments: { share: Share; value: number }[]; total: number }[] {
  const named = new Set(shares.filter((s) => !s.isOther).map((s) => s.id));
  return list.map((bucket) => {
    const sumFor = (ids: string[]) =>
      ids.reduce((t, id) => t + bucketTotals(grid.get(id) ?? new Map(), [bucket])[0]!, 0);
    const segments = shares.map((share) => ({
      share,
      value: share.isOther
        ? sumFor([...grid.keys()].filter((id) => !named.has(id)))
        : sumFor([share.id]),
    }));
    return { bucket, segments, total: segments.reduce((t, s) => t + s.value, 0) };
  });
}
