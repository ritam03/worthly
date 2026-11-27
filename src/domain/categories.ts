/**
 * Category and quick-item rules (PRD US-C2, US-C3; DATA_MODEL §3, §5, §7). Pure functions.
 * The database enforces lengths and ranges too; uniqueness is app-only on purpose (§3).
 */
import { formatInr, MAX_AMOUNT_PAISE, parseRupeesToPaise } from './money';

export const NAME_MAX = 40;
export const MAX_DURATION_MINUTES = 24 * 60;

export type Kind = 'money' | 'time';

type Named = { id: string; name: string };

/** Comparison key: trimmed, single-spaced, case-insensitive ("  food " ≡ "Food"). */
export function nameKey(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

/** Trimmed and single-spaced, for saving. */
export function cleanName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

/**
 * Error message for a category name, or null when valid. `others` are the active categories of
 * the same kind; `selfId` is the category being renamed (so keeping its own name is fine).
 */
export function categoryNameError(name: string, others: Named[], selfId?: string): string | null {
  const cleaned = cleanName(name);
  if (!cleaned) return 'Give it a name';
  if (cleaned.length > NAME_MAX) return `Keep it under ${NAME_MAX} characters`;
  const key = nameKey(cleaned);
  if (others.some((c) => c.id !== selfId && nameKey(c.name) === key)) {
    return 'You already have a category with this name';
  }
  return null;
}

export function quickItemNameError(
  name: string,
  siblings: Named[],
  selfId?: string,
): string | null {
  const cleaned = cleanName(name);
  if (!cleaned) return 'Give it a name';
  if (cleaned.length > NAME_MAX) return `Keep it under ${NAME_MAX} characters`;
  const key = nameKey(cleaned);
  if (siblings.some((q) => q.id !== selfId && nameKey(q.name) === key)) {
    return 'This category already has a quick item with this name';
  }
  return null;
}

/** Default amount for a money quick item: null when empty (optional), or an error. */
export function parseDefaultAmount(
  input: string,
): { ok: true; paise: number | null } | { ok: false; error: string } {
  if (!input.trim()) return { ok: true, paise: null };
  const paise = parseRupeesToPaise(input);
  if (paise === null) {
    return {
      ok: false,
      error: `Enter an amount between ₹0.01 and ${formatInr(MAX_AMOUNT_PAISE)}`,
    };
  }
  return { ok: true, paise };
}

/** Hours + minutes fields → minutes. Empty fields count as 0; null when invalid. */
export function partsToMinutes(hours: string, minutes: string): number | null {
  const h = hours.trim() === '' ? 0 : Number(hours);
  const m = minutes.trim() === '' ? 0 : Number(minutes);
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export function minutesToParts(total: number | null): { hours: string; minutes: string } {
  if (total === null || total <= 0) return { hours: '', minutes: '' };
  const h = Math.floor(total / 60);
  const m = total % 60;
  return { hours: h ? String(h) : '', minutes: m ? String(m) : '' };
}

/** Default duration for a time quick item: null when both fields are empty, or an error. */
export function parseDefaultDuration(
  hours: string,
  minutes: string,
): { ok: true; minutes: number | null } | { ok: false; error: string } {
  if (!hours.trim() && !minutes.trim()) return { ok: true, minutes: null };
  const total = partsToMinutes(hours, minutes);
  if (total === null) return { ok: false, error: 'Use whole hours, and minutes from 0 to 59' };
  if (total < 1 || total > MAX_DURATION_MINUTES) {
    return { ok: false, error: 'Choose between 1 minute and 24 hours' };
  }
  return { ok: true, minutes: total };
}

export type Suggestion = { name: string; amountPaise?: number; durationMinutes?: number };

/**
 * One-tap quick-item suggestions for the default categories (DATA_MODEL §7: suggestions live in
 * the app, nothing is seeded). Matched by category name, case-insensitive.
 */
const SUGGESTIONS: Record<Kind, Record<string, Suggestion[]>> = {
  money: {
    food: [
      { name: 'Chai', amountPaise: 1500 },
      { name: 'Breakfast', amountPaise: 6000 },
      { name: 'Lunch', amountPaise: 12000 },
      { name: 'Dinner', amountPaise: 15000 },
      { name: 'Snacks', amountPaise: 4000 },
    ],
    'office transport': [
      { name: 'Metro', amountPaise: 3000 },
      { name: 'Auto', amountPaise: 8000 },
      { name: 'Bus', amountPaise: 2000 },
      { name: 'Cab', amountPaise: 25000 },
    ],
    'pg rent': [{ name: 'Monthly rent' }, { name: 'Electricity' }],
    'weekend plans': [{ name: 'Movie', amountPaise: 30000 }, { name: 'Eating out' }],
    'course subscription': [{ name: 'Monthly plan' }],
    shopping: [{ name: 'Groceries' }, { name: 'Clothes' }],
    health: [{ name: 'Medicines' }, { name: 'Gym', amountPaise: 150000 }],
  },
  time: {
    sleep: [
      { name: 'Night sleep', durationMinutes: 450 },
      { name: 'Nap', durationMinutes: 30 },
    ],
    office: [
      { name: 'Work day', durationMinutes: 540 },
      { name: 'Meetings', durationMinutes: 60 },
    ],
    'personal learning': [
      { name: 'Course', durationMinutes: 60 },
      { name: 'Reading', durationMinutes: 30 },
    ],
    'social media': [{ name: 'Scrolling', durationMinutes: 30 }],
    'phone addiction': [{ name: 'Phone time', durationMinutes: 30 }],
    cooking: [{ name: 'Cook a meal', durationMinutes: 45 }],
    eating: [
      { name: 'Lunch', durationMinutes: 45 },
      { name: 'Dinner', durationMinutes: 45 },
    ],
    commute: [
      { name: 'To office', durationMinutes: 45 },
      { name: 'Back home', durationMinutes: 45 },
    ],
    exercise: [
      { name: 'Gym', durationMinutes: 60 },
      { name: 'Walk', durationMinutes: 30 },
    ],
  },
};

/** Suggestions for a category, minus names it already has. */
export function quickItemSuggestions(
  kind: Kind,
  categoryName: string,
  existingNames: string[],
): Suggestion[] {
  const taken = new Set(existingNames.map(nameKey));
  return (SUGGESTIONS[kind][nameKey(categoryName)] ?? []).filter(
    (s) => !taken.has(nameKey(s.name)),
  );
}

/**
 * Categories of one kind that share a name (ignoring case and spaces), e.g. two "Food" created
 * offline on two phones (DATA_MODEL §3). Each group lists the one to keep first: the oldest,
 * so the original stays and the copy merges into it.
 */
export function duplicateGroups<T extends { id: string; name: string; createdAt: string }>(
  categories: T[],
): T[][] {
  const byName = new Map<string, T[]>();
  for (const c of categories) {
    const key = nameKey(c.name);
    byName.set(key, [...(byName.get(key) ?? []), c]);
  }
  return [...byName.values()]
    .filter((group) => group.length > 1)
    .map((group) => [...group].sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
}
