/**
 * Expense rules for the add form and the Money list (PRD 5.3, UX_FLOWS 4.2–4.3). Pure functions.
 */
import { cleanName, nameKey, NAME_MAX } from './categories';
import { monthRange, shiftDate, shiftMonth, weekRange, type DateRange } from './dates';
import { formatInr, MAX_AMOUNT_PAISE, parseRupeesToPaise } from './money';

/** The fields these helpers need; the DB row type has more. */
type EntryLike = { id: string; entryDate: string; amountPaise: number };

export type DaySection<T extends EntryLike> = { date: string; totalPaise: number; data: T[] };

/**
 * Groups expenses by day (in the order given, which is newest first from the repository) and
 * totals each day.
 */
export function groupByDay<T extends EntryLike>(entries: T[]): DaySection<T>[] {
  const sections: DaySection<T>[] = [];
  for (const entry of entries) {
    const last = sections.at(-1);
    if (last && last.date === entry.entryDate) {
      last.data.push(entry);
      last.totalPaise += entry.amountPaise;
    } else {
      sections.push({ date: entry.entryDate, totalPaise: entry.amountPaise, data: [entry] });
    }
  }
  return sections;
}

export function sumPaise(entries: { amountPaise: number }[]): number {
  return entries.reduce((total, e) => total + e.amountPaise, 0);
}

// ---------------------------------------------------------------------------------------------
// Date range filter (US-M3)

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
// Add form

/** Categories in the add sheet: most used first, then the user's own order (UX_FLOWS 4.2). */
export function orderByUsage<T extends { id: string; sortOrder: number }>(
  categories: T[],
  usage: Map<string, number>,
): T[] {
  return [...categories].sort(
    (a, b) => (usage.get(b.id) ?? 0) - (usage.get(a.id) ?? 0) || a.sortOrder - b.sortOrder,
  );
}

/** How far back "most used" looks. */
export const USAGE_WINDOW_DAYS = 60;

export function usageSince(today: string): string {
  return shiftDate(today, -USAGE_WINDOW_DAYS);
}

export type ExpenseInput = {
  amount: string;
  categoryId: string | null;
  entryDate: string;
};

export type ExpenseErrors = { amount?: string; category?: string; date?: string };

/** Field errors for the add/edit form; an empty object means it can be saved (US-M1). */
export function expenseErrors(input: ExpenseInput, today: string): ExpenseErrors {
  const errors: ExpenseErrors = {};
  if (!input.amount.trim()) errors.amount = 'Enter an amount';
  else if (parseRupeesToPaise(input.amount) === null) {
    errors.amount = `Enter an amount between ₹0.01 and ${formatInr(MAX_AMOUNT_PAISE)}`;
  }
  if (!input.categoryId) errors.category = 'Pick a category';
  if (input.entryDate > today) errors.date = 'Pick today or an earlier day';
  return errors;
}

export const NOTE_MAX = 200;

/**
 * "Save as quick item?" after a manual entry (US-C3): offered when the note would make a good
 * quick-item name and the category has no quick item by that name yet. Returns the name, or null.
 */
export function quickItemOffer(note: string, existingNames: string[]): string | null {
  const name = cleanName(note);
  if (!name || name.length > NAME_MAX) return null;
  const key = nameKey(name);
  if (existingNames.some((n) => nameKey(n) === key)) return null;
  return name;
}

/** Snackbar text after a save: "Saved ₹120 · Food". */
export function savedMessage(amountPaise: number, categoryName: string): string {
  return `Saved ${formatInr(amountPaise)} · ${categoryName}`;
}

/**
 * Spending against monthly income (US-M4): share spent (bar clamps at 1), whole percent, and what
 * is left (negative when over). null when no income is set.
 */
export function incomeProgress(
  spentPaise: number,
  incomePaise: number | null,
): { fraction: number; percent: number; leftPaise: number } | null {
  if (!incomePaise || incomePaise <= 0) return null;
  const ratio = spentPaise / incomePaise;
  return {
    fraction: Math.min(1, Math.max(0, ratio)),
    percent: Math.round(ratio * 100),
    leftPaise: incomePaise - spentPaise,
  };
}
