/**
 * Time entries for screens (PRD 5.4): live reads plus actions that fill in the signed-in user and
 * show the snackbar. Screens call these; only src/db touches SQLite (ARCHITECTURE §5).
 */
import { db } from '@/db/client';
import { listCategories } from '@/db/repositories/categories';
import { listQuickItems } from '@/db/repositories/quickItems';
import {
  createTimeEntry,
  deleteTimeEntry,
  getTimeEntry,
  hasTimeEntries,
  listTimeEntries,
  minutesByDay,
  recentTimeEntries,
  restoreTimeEntry,
  timeCountsByCategory,
  totalMinutes,
  updateTimeEntry,
  type TimeEntryPatch,
} from '@/db/repositories/timeEntries';
import type { Category, TimeEntry } from '@/db/schema';
import { toDateString, type DateRange } from '@/domain/dates';
import { groupByDay, orderByUsage, usageSince } from '@/domain/entries';
import { formatDuration } from '@/domain/money';
import { savedTimeMessage, sumMinutes } from '@/domain/time';
import { useLiveData } from '@/features/useLiveData';
import { useAuth } from '@/store/auth';
import { showSnackbar } from '@/store/snackbar';

export type { TimeEntry };

function currentUserId(): string {
  const userId = useAuth.getState().userId;
  if (!userId) throw new Error('Not signed in');
  return userId;
}

/** Every time category by id, archived ones included, so old entries still show theirs. */
function categoryMap(): Map<string, Category> {
  return new Map(listCategories(db, 'time', { includeArchived: true }).map((c) => [c.id, c]));
}

/**
 * What the add/edit form needs: active categories (most used first, plus the selected one even if
 * archived), quick items of the selected category, and minutes already logged on the chosen day
 * (minus the entry being edited) for the soft 24h hint.
 */
export function useTimeFormData(
  selectedCategoryId: string | null,
  entryDate: string,
  editingId?: string,
) {
  return useLiveData(() => {
    const usage = timeCountsByCategory(db, usageSince(toDateString(new Date())));
    const active = orderByUsage(listCategories(db, 'time'), usage);
    const selected = selectedCategoryId ? categoryMap().get(selectedCategoryId) : undefined;
    const categories =
      selected && !active.some((c) => c.id === selected.id) ? [selected, ...active] : active;
    const editing = editingId ? getTimeEntry(db, editingId) : undefined;
    const sameDay = editing && !editing.deletedAt && editing.entryDate === entryDate;
    return {
      categories,
      quickItems: selectedCategoryId ? listQuickItems(db, selectedCategoryId) : [],
      dayMinutesOthers:
        (minutesByDay(db, { start: entryDate, end: entryDate }).get(entryDate) ?? 0) -
        (sameDay ? editing.durationMinutes : 0),
    };
  });
}

/** One time entry for the edit screen; undefined once deleted. */
export function useTimeEntry(id: string) {
  return useLiveData(() => {
    const entry = getTimeEntry(db, id);
    return entry && !entry.deletedAt ? entry : undefined;
  });
}

export type TimeListFilter = { range: DateRange | null; categoryId: string | null };

/**
 * The Time list: day sections with totals, the filtered total, all-category minutes per day (for
 * the 24h check), today's minutes and category lookups.
 */
export function useTimeList({ range, categoryId }: TimeListFilter, today: string) {
  return useLiveData(() => {
    const rows = listTimeEntries(db, range, { categoryId });
    return {
      sections: groupByDay(rows, (e) => e.durationMinutes),
      totalMinutes: sumMinutes(rows),
      count: rows.length,
      dayTotals: minutesByDay(db, range),
      todayMinutes: totalMinutes(db, { start: today, end: today }),
      categories: categoryMap(),
      anyEntries: rows.length > 0 || hasTimeEntries(db),
    };
  });
}

/** Active time categories in the user's order, for the list's category filter. */
export function useTimeCategories() {
  return useLiveData(() => listCategories(db, 'time'));
}

/** Home's time summary: minutes logged today and the latest entries. */
export function useHomeTime(day: string) {
  return useLiveData(() => ({
    hasAny: hasTimeEntries(db),
    todayMinutes: totalMinutes(db, { start: day, end: day }),
    recent: recentTimeEntries(db, 5),
    categories: categoryMap(),
  }));
}

export function addTimeEntry(input: {
  categoryId: string;
  categoryName: string;
  durationMinutes: number;
  activity: string;
  entryDate: string;
}): TimeEntry {
  const row = createTimeEntry(db, {
    userId: currentUserId(),
    categoryId: input.categoryId,
    durationMinutes: input.durationMinutes,
    activity: input.activity,
    entryDate: input.entryDate,
  });
  showSnackbar({
    text: savedTimeMessage(input.durationMinutes, input.categoryName),
    actionLabel: 'Undo',
    onAction: () => deleteTimeEntry(db, row.id),
  });
  return row;
}

export function saveTimeEntry(id: string, patch: TimeEntryPatch) {
  updateTimeEntry(db, id, patch);
  showSnackbar({ text: 'Changes saved' });
}

/** Soft delete with Undo in the snackbar (US-T2, same as US-M2). */
export function removeTimeEntry(entry: Pick<TimeEntry, 'id' | 'durationMinutes'>) {
  deleteTimeEntry(db, entry.id);
  showSnackbar({
    text: `Deleted ${formatDuration(entry.durationMinutes)}`,
    actionLabel: 'Undo',
    onAction: () => restoreTimeEntry(db, entry.id),
  });
}
