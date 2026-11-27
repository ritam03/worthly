/**
 * Date helpers. An entry's day is a plain local calendar date string 'YYYY-MM-DD'
 * (PRD D10). Week = Monday to Sunday, month = 1st to last day (PRD D4).
 */
import {
  addDays,
  differenceInCalendarDays,
  endOfMonth,
  endOfWeek,
  format,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';

/** An inclusive range of calendar days, e.g. { start: '2026-11-16', end: '2026-11-22' }. */
export type DateRange = { start: string; end: string };

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Local calendar date of a Date, as 'YYYY-MM-DD'. Uses local time, not UTC. */
export function toDateString(date: Date): string {
  if (Number.isNaN(date.getTime())) throw new RangeError('Invalid Date');
  const y = String(date.getFullYear()).padStart(4, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Parses 'YYYY-MM-DD' into a local-midnight Date. Throws on malformed or impossible dates. */
export function parseDateString(dateString: string): Date {
  const match = DATE_PATTERN.exec(dateString);
  if (!match) throw new RangeError(`Expected YYYY-MM-DD, got "${dateString}"`);
  const [, y, m, d] = match.map(Number) as [number, number, number, number];
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) {
    throw new RangeError(`Not a real calendar date: "${dateString}"`);
  }
  return date;
}

/** The Monday-to-Sunday week that contains the date. */
export function weekRange(dateString: string): DateRange {
  const date = parseDateString(dateString);
  return {
    start: toDateString(startOfWeek(date, { weekStartsOn: 1 })),
    end: toDateString(endOfWeek(date, { weekStartsOn: 1 })),
  };
}

/** The first to last day of the calendar month that contains the date. */
export function monthRange(dateString: string): DateRange {
  const date = parseDateString(dateString);
  return {
    start: toDateString(startOfMonth(date)),
    end: toDateString(endOfMonth(date)),
  };
}

function isFullCalendarMonth(start: Date, end: Date): boolean {
  return (
    start.getDate() === 1 &&
    start.getFullYear() === end.getFullYear() &&
    start.getMonth() === end.getMonth() &&
    toDateString(endOfMonth(start)) === toDateString(end)
  );
}

/**
 * The period immediately before `range`, for "vs last week/month" comparisons.
 * - A full calendar month gives the previous full calendar month
 *   (Nov 1–30 → Oct 1–31), because months have different lengths.
 * - Any other range gives the same number of days immediately before it
 *   (a Mon–Sun week → the previous Mon–Sun week).
 */
export function previousPeriod(range: DateRange): DateRange {
  const start = parseDateString(range.start);
  const end = parseDateString(range.end);
  if (end < start) throw new RangeError('range.end is before range.start');

  if (isFullCalendarMonth(start, end)) {
    const prev = subMonths(start, 1);
    return { start: toDateString(startOfMonth(prev)), end: toDateString(endOfMonth(prev)) };
  }

  const length = differenceInCalendarDays(end, start) + 1;
  const prevEnd = addDays(start, -1);
  const prevStart = addDays(prevEnd, -(length - 1));
  return { start: toDateString(prevStart), end: toDateString(prevEnd) };
}

/** Greeting for the local time of day: 5:00–11:59 morning, 12:00–16:59 afternoon, else evening. */
export function greetingFor(date: Date): 'Good morning' | 'Good afternoon' | 'Good evening' {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/** Short Indian-style day label: "Fri, 27 Nov" (UX_FLOWS.md principle 7). */
export function formatDayLabel(date: Date): string {
  return format(date, 'EEE, d MMM');
}

/** The date string `days` days after (or before, if negative) `dateString`. */
export function shiftDate(dateString: string, days: number): string {
  return toDateString(addDays(parseDateString(dateString), days));
}

/**
 * Day label for an entry date relative to `today`: "Today", "Yesterday", "Wed, 18 Nov", or
 * "Wed, 18 Nov 2025" when the year differs (UX_FLOWS principle 7).
 */
export function relativeDayLabel(dateString: string, today: string): string {
  if (dateString === today) return 'Today';
  if (dateString === shiftDate(today, -1)) return 'Yesterday';
  const date = parseDateString(dateString);
  return date.getFullYear() === parseDateString(today).getFullYear()
    ? formatDayLabel(date)
    : format(date, 'EEE, d MMM yyyy');
}

/** "November 2026" for the month containing the date. */
export function monthTitle(dateString: string): string {
  return format(parseDateString(dateString), 'MMMM yyyy');
}

/** First day of the month `months` away from the month containing the date. */
export function shiftMonth(dateString: string, months: number): string {
  const start = startOfMonth(parseDateString(dateString));
  return toDateString(subMonths(start, -months));
}

/**
 * Calendar weeks for the month containing the date, Monday first (PRD D4). Each week has 7 cells;
 * cells outside the month are null. Used by the date picker.
 */
export function monthGrid(dateString: string): (string | null)[][] {
  const first = startOfMonth(parseDateString(dateString));
  const daysInMonth = endOfMonth(first).getDate();
  const leading = (first.getDay() + 6) % 7; // Monday = 0
  const cells: (string | null)[] = Array.from({ length: leading }, () => null);
  for (let day = 0; day < daysInMonth; day++) cells.push(toDateString(addDays(first, day)));
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}
