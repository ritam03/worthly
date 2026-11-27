/**
 * Time-entry rules for the add form, the Time list and the 24h check (PRD 5.4, UX_FLOWS 4.4).
 * Time is always whole minutes (ADR-6). Pure functions.
 */
import { MAX_DURATION_MINUTES, partsToMinutes } from './categories';
import { formatDuration } from './money';

export const DAY_MINUTES = 24 * 60;

/** Matches the server CHECK on time_entries.activity. */
export const ACTIVITY_MAX = 60;

/** Quick duration chips next to the steppers (UX_FLOWS DurationInput). */
export const DURATION_CHIPS = [15, 30, 60, 120] as const;

export type TimeInput = {
  hours: string;
  minutes: string;
  categoryId: string | null;
  entryDate: string;
};

export type TimeErrors = { duration?: string; category?: string; date?: string };

/** Field errors for the time form; an empty object means it can be saved (US-T1). */
export function timeErrors(input: TimeInput, today: string): TimeErrors {
  const errors: TimeErrors = {};
  const total = partsToMinutes(input.hours, input.minutes);
  if (total === null) errors.duration = 'Use whole hours, and minutes from 0 to 59';
  else if (total < 1) errors.duration = 'Enter how long it took';
  else if (total > MAX_DURATION_MINUTES) errors.duration = 'One entry can be at most 24 hours';
  if (!input.categoryId) errors.category = 'Pick a category';
  if (input.entryDate > today) errors.date = 'Pick today or an earlier day';
  return errors;
}

/**
 * Hours and minutes fields after a stepper or chip, as text. Clamped to 0–24h; empty hours
 * stay empty when zero so the field shows its placeholder.
 */
export function minutesToFields(total: number): { hours: string; minutes: string } {
  const clamped = Math.min(DAY_MINUTES, Math.max(0, Math.round(total)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return { hours: h ? String(h) : '', minutes: h || m ? String(m) : '' };
}

/** Steppers: add `delta` minutes to what the fields hold (invalid fields count as 0). */
export function stepDuration(hours: string, minutes: string, delta: number) {
  return minutesToFields((partsToMinutes(hours, minutes) ?? 0) + delta);
}

/** How much of a day is logged (US-T4): ring fill (clamped), whether it is over 24h. */
export function dayProgress(loggedMinutes: number): {
  fraction: number;
  over: boolean;
  leftMinutes: number;
} {
  return {
    fraction: Math.min(1, Math.max(0, loggedMinutes / DAY_MINUTES)),
    over: loggedMinutes > DAY_MINUTES,
    leftMinutes: Math.max(0, DAY_MINUTES - loggedMinutes),
  };
}

/** The soft warning for a day logged past 24 hours (UX_FLOWS 4.4). */
export function overDayMessage(isToday: boolean): string {
  return isToday
    ? "That's more than 24 hours today. Check your entries."
    : "That's more than 24 hours for this day. Check your entries.";
}

export function sumMinutes(entries: { durationMinutes: number }[]): number {
  return entries.reduce((total, e) => total + e.durationMinutes, 0);
}

/** Snackbar text after a save: "Saved 45m · Eating". */
export function savedTimeMessage(minutes: number, categoryName: string): string {
  return `Saved ${formatDuration(minutes)} · ${categoryName}`;
}
