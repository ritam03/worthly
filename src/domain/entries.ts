/**
 * Rules shared by money and time entries: day grouping, list date ranges, category order in the
 * add sheet, and the "save as quick item" offer (PRD 5.3–5.4, UX_FLOWS 4.2–4.4). Pure functions.
 */
import { cleanName, nameKey, NAME_MAX } from './categories';
import { monthRange, shiftDate, shiftMonth, weekRange, type DateRange } from './dates';

/** The fields grouping needs; the DB row types have more. */
type Dated = { id: string; entryDate: string };

export type DaySection<T extends Dated> = { date: string; total: number; data: T[] };

/**
 * Groups entries by day (in the order given, which is newest first from the repositories) and
 * totals each day with `valueOf` (paise for money, minutes for time).
 */
export function groupByDay<T extends Dated>(
  entries: T[],
  valueOf: (entry: T) => number,
): DaySection<T>[] {
  const sections: DaySection<T>[] = [];
  for (const entry of entries) {
    const last = sections.at(-1);
    if (last && last.date === entry.entryDate) {
      last.data.push(entry);
      last.total += valueOf(entry);
    } else {
      sections.push({ date: entry.entryDate, total: valueOf(entry), data: [entry] });
    }
  }
  return sections;
}

// ---------------------------------------------------------------------------------------------
// Date range filter (US-M3, US-T3)

export type RangePreset = 'this-week' | 'this-month' | 'last-month' | 'last-3-months' | 'all';

export const RANGE_PRESETS: { value: RangePreset; label: string }[] = [
  { value: 'this-week', label: 'This week' },
  { value: 'this-month', label: 'This month' },
  { value: 'last-month', label: 'Last month' },
  { value: 'last-3-months', label: 'Last 3 months' },
  { value: 'all', label: 'All time' },
];

/** The days a preset covers on `today`. null = no date limit (all time). */
export function presetRange(preset: RangePreset, today: string): DateRange | null {
  switch (preset) {
    case 'this-week':
      return weekRange(today);
    case 'this-month':
      return monthRange(today);
    case 'last-month':
      return monthRange(shiftMonth(today, -1));
    case 'last-3-months':
      // This month and the two before it, in full
      return { start: shiftMonth(today, -2), end: monthRange(today).end };
    case 'all':
      return null;
  }
}

// ---------------------------------------------------------------------------------------------
// Add sheet

/** Categories in the add sheet: most used first, then the user's own order (UX_FLOWS 4.2). */
export function orderByUsage<T extends { id: string; sortOrder: number }>(
  categories: T[],
  usage: Map<string, number>,
): T[] {
  return [...categories].sort(
    (a, b) => (usage.get(b.id) ?? 0) - (usage.get(a.id) ?? 0) || a.sortOrder - b.sortOrder,
  );
}

/**
 * Keeps items in the order they had when a form opened (`order`, a list of ids): items not in it
 * (new since then) go at the end, items that are gone drop out. Nothing ever moves.
 *
 * Why: the add/edit sheet re-reads categories when an entry is saved or deleted, and "most used
 * first" would re-sort the chips while the sheet is closing. On Android, moving a view inside a
 * closing screen crashes the app ("The specified child already has a parent"; PROGRESS.md).
 */
export function keepOrder<T extends { id: string }>(items: T[], order: string[]): T[] {
  const rank = new Map(order.map((id, i) => [id, i]));
  const known = items.filter((item) => rank.has(item.id));
  known.sort((a, b) => rank.get(a.id)! - rank.get(b.id)!);
  return [...known, ...items.filter((item) => !rank.has(item.id))];
}

/** How far back "most used" looks. */
export const USAGE_WINDOW_DAYS = 60;

export function usageSince(today: string): string {
  return shiftDate(today, -USAGE_WINDOW_DAYS);
}

/**
 * "Save as quick item?" after a manual entry (US-C3): offered when the note (or activity) would make a good
 * quick-item name and the category has no quick item by that name yet. Returns the name, or null.
 */
export function quickItemOffer(note: string, existingNames: string[]): string | null {
  const name = cleanName(note);
  if (!name || name.length > NAME_MAX) return null;
  const key = nameKey(name);
  if (existingNames.some((n) => nameKey(n) === key)) return null;
  return name;
}

type Recent = { entryDate: string; createdAt: string };

/**
 * Newest first across money and time (Home's "Recent"): by entry day, then by when it was logged.
 * Each item keeps a `kind` so the screen can draw the right row.
 */
export function mergeRecent<M extends Recent, T extends Recent>(
  money: M[],
  time: T[],
  limit: number,
): ({ kind: 'money'; item: M } | { kind: 'time'; item: T })[] {
  const all = [
    ...money.map((item) => ({ kind: 'money' as const, item })),
    ...time.map((item) => ({ kind: 'time' as const, item })),
  ];
  all.sort(
    (a, b) =>
      b.item.entryDate.localeCompare(a.item.entryDate) ||
      b.item.createdAt.localeCompare(a.item.createdAt),
  );
  return all.slice(0, limit);
}
