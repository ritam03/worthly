/**
 * Expenses for screens (PRD 5.3): live reads plus actions that fill in the signed-in user and
 * show the snackbar. Screens call these; only src/db touches SQLite (ARCHITECTURE §5).
 */
import { db } from '@/db/client';
import { listCategories } from '@/db/repositories/categories';
import {
  createExpense,
  deleteExpense,
  expenseCountsByCategory,
  getExpense,
  hasExpenses,
  listExpenses,
  recentExpenses,
  restoreExpense,
  totalExpenses,
  updateExpense,
  type ExpensePatch,
} from '@/db/repositories/expenses';
import { listQuickItems } from '@/db/repositories/quickItems';
import { getUserSettings } from '@/db/repositories/userSettings';
import type { Category, Expense } from '@/db/schema';
import { monthRange, toDateString, type DateRange } from '@/domain/dates';
import { groupByDay, orderByUsage, usageSince } from '@/domain/entries';
import { savedMessage, sumPaise } from '@/domain/expenses';
import { formatInr } from '@/domain/money';
import { crossedBudget } from '@/features/budgets/budgetActions';
import { useLiveData } from '@/features/useLiveData';
import { useAuth } from '@/store/auth';
import { showSnackbar } from '@/store/snackbar';

export type { Expense };

const today = () => toDateString(new Date());

function currentUserId(): string {
  const userId = useAuth.getState().userId;
  if (!userId) throw new Error('Not signed in');
  return userId;
}

/** Every money category by id, archived ones included, so old entries still show theirs. */
function categoryMap(): Map<string, Category> {
  return new Map(listCategories(db, 'money', { includeArchived: true }).map((c) => [c.id, c]));
}

/**
 * What the add/edit form needs: active categories, most used first, plus the selected one even if
 * archived (when editing an old expense), and the quick items of the selected category.
 */
export function useExpenseFormData(selectedCategoryId: string | null) {
  return useLiveData(() => {
    const usage = expenseCountsByCategory(db, usageSince(today()));
    const active = orderByUsage(listCategories(db, 'money'), usage);
    const selected = selectedCategoryId ? categoryMap().get(selectedCategoryId) : undefined;
    const categories =
      selected && !active.some((c) => c.id === selected.id) ? [selected, ...active] : active;
    return {
      categories,
      quickItems: selectedCategoryId ? listQuickItems(db, selectedCategoryId) : [],
    };
  });
}

/** One expense for the edit screen; undefined once deleted. */
export function useExpense(id: string) {
  return useLiveData(() => {
    const expense = getExpense(db, id);
    return expense && !expense.deletedAt ? expense : undefined;
  });
}

export type ExpenseListFilter = { range: DateRange | null; categoryId: string | null };

/** The Money list: day sections with totals, the filtered total, and category lookups. */
export function useExpenseList({ range, categoryId }: ExpenseListFilter) {
  return useLiveData(() => {
    const rows = listExpenses(db, range, { categoryId });
    return {
      sections: groupByDay(rows, (e) => e.amountPaise),
      totalPaise: sumPaise(rows),
      count: rows.length,
      categories: categoryMap(),
      anyExpenses: rows.length > 0 || hasExpenses(db),
    };
  });
}

/** Active money categories in the user's order, for the list's category filter. */
export function useMoneyCategories() {
  return useLiveData(() => listCategories(db, 'money'));
}

/** Home's money summary: today, this month against income, and the latest entries. */
export function useHomeMoney(day: string) {
  return useLiveData(() => {
    const userId = useAuth.getState().userId;
    return {
      hasAny: hasExpenses(db),
      todayPaise: totalExpenses(db, { start: day, end: day }),
      monthPaise: totalExpenses(db, monthRange(day)),
      incomePaise: userId ? (getUserSettings(db, userId)?.monthlyIncomePaise ?? null) : null,
      recent: recentExpenses(db, 5),
      categories: categoryMap(),
    };
  });
}

export function addExpense(input: {
  categoryId: string;
  categoryName: string;
  amountPaise: number;
  note: string;
  entryDate: string;
}): Expense {
  let row: Expense | undefined;
  const notice = crossedBudget(today(), () => {
    row = createExpense(db, {
      userId: currentUserId(),
      categoryId: input.categoryId,
      amountPaise: input.amountPaise,
      note: input.note,
      entryDate: input.entryDate,
    });
  });
  const saved = savedMessage(input.amountPaise, input.categoryName);
  showSnackbar({
    text: notice ? `${saved} · ${notice}` : saved,
    actionLabel: 'Undo',
    onAction: () => deleteExpense(db, row!.id),
  });
  return row!;
}

export function saveExpense(id: string, patch: ExpensePatch) {
  updateExpense(db, id, patch);
  showSnackbar({ text: 'Changes saved' });
}

/** Soft delete with Undo in the snackbar (US-M2: "offers a short Undo"). */
export function removeExpense(expense: Pick<Expense, 'id' | 'amountPaise'>) {
  deleteExpense(db, expense.id);
  showSnackbar({
    text: `Deleted ${formatInr(expense.amountPaise)}`,
    actionLabel: 'Undo',
    onAction: () => restoreExpense(db, expense.id),
  });
}
