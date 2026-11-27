/**
 * Budgets for screens (PRD 5.5): this month's progress per money category and overall, the
 * banners for 90% and 100%, and set/remove actions. All local, so it works offline (US-B2).
 */
import { db } from '@/db/client';
import { removeBudget, setBudget, listBudgets } from '@/db/repositories/budgets';
import { listCategories } from '@/db/repositories/categories';
import { spentByCategory, totalExpenses } from '@/db/repositories/expenses';
import type { Category } from '@/db/schema';
import {
  budgetBanners,
  budgetStatus,
  paceHint,
  type BudgetLine,
  type BudgetStatus,
} from '@/domain/budget';
import { monthRange } from '@/domain/dates';
import { formatInr } from '@/domain/money';
import { useLiveData } from '@/features/useLiveData';
import { useAuth } from '@/store/auth';
import { showSnackbar } from '@/store/snackbar';

export type BudgetRow = {
  /** null = the overall budget row. */
  category: Category | null;
  budgetPaise: number | null;
  spentPaise: number;
  status: BudgetStatus | null;
  pace: string | null;
};

/** This month's budget rows and banners (plain read, for other features' live reads). */
export function readOverview(today: string) {
  const month = monthRange(today);
  const budgets = new Map(listBudgets(db).map((b) => [b.categoryId, b.amountPaise]));
  const spent = spentByCategory(db, month);
  const overallSpent = totalExpenses(db, month);

  const row = (category: Category | null, spentPaise: number): BudgetRow => {
    const budgetPaise = budgets.get(category?.id ?? null) ?? null;
    const line: BudgetLine | null =
      budgetPaise === null
        ? null
        : { categoryId: category?.id ?? null, name: category?.name ?? '', budgetPaise, spentPaise };
    return {
      category,
      budgetPaise,
      spentPaise,
      status: line ? budgetStatus(spentPaise, line.budgetPaise) : null,
      pace: line ? paceHint(line, today) : null,
    };
  };

  const overall = row(null, overallSpent);
  const categories = listCategories(db, 'money').map((c) => row(c, spent.get(c.id) ?? 0));
  const lines: BudgetLine[] = [overall, ...categories]
    .filter((r) => r.budgetPaise !== null)
    .map((r) => ({
      categoryId: r.category?.id ?? null,
      name: r.category?.name ?? '',
      budgetPaise: r.budgetPaise!,
      spentPaise: r.spentPaise,
    }));
  return { overall, categories, banners: budgetBanners(lines) };
}

/** Everything the Budgets screen shows, for the month containing `today`. */
export function useBudgetOverview(today: string) {
  return useLiveData(() => readOverview(today));
}

/**
 * Banners for Home and Money: every budget at 90% or more this month. They come from live data,
 * so one appears the moment an entry crosses a threshold and stays until the month ends or the
 * budget changes (US-B2).
 */
export function useBudgetBanners(today: string) {
  return useLiveData(() => readOverview(today).banners);
}

/** Each budget's banner level right now (budgets under 90% are absent). */
export function bannerLevels(today: string): Map<string, string> {
  return new Map(readOverview(today).banners.map((b) => [b.key, b.level]));
}

/**
 * The banner text for a budget that `write` pushed past 90% or 100%, or null. Used to say it in
 * the "Saved" snackbar, since the add sheet covers the banners while saving (US-B2).
 */
export function crossedBudget(today: string, write: () => void): string | null {
  const before = bannerLevels(today);
  write();
  const crossed = readOverview(today).banners.find((b) => before.get(b.key) !== b.level);
  return crossed?.text ?? null;
}

function currentUserId(): string {
  const userId = useAuth.getState().userId;
  if (!userId) throw new Error('Not signed in');
  return userId;
}

export function saveBudget(category: Category | null, amountPaise: number) {
  setBudget(db, currentUserId(), category?.id ?? null, amountPaise);
  showSnackbar({
    text: `${category ? category.name : 'Overall'} budget set to ${formatInr(amountPaise)} a month`,
  });
}

export function deleteBudget(category: Category | null, previousPaise: number) {
  const userId = currentUserId();
  removeBudget(db, userId, category?.id ?? null);
  showSnackbar({
    text: `${category ? category.name : 'Overall'} budget removed`,
    actionLabel: 'Undo',
    onAction: () => setBudget(db, userId, category?.id ?? null, previousPaise),
  });
}
