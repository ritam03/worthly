/**
 * Expense rules for the add form and the Money list (PRD 5.3, UX_FLOWS 4.2–4.3). Pure functions.
 * Rules shared with time entries live in ./entries.
 */
import { formatInr, MAX_AMOUNT_PAISE, parseRupeesToPaise } from './money';

export function sumPaise(entries: { amountPaise: number }[]): number {
  return entries.reduce((total, e) => total + e.amountPaise, 0);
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
