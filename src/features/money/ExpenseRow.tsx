import { EntryRow } from '@/components/EntryRow';
import type { Category, Expense } from '@/db/schema';
import { formatInr } from '@/domain/money';

type Props = {
  expense: Expense;
  category: Pick<Category, 'name' | 'icon' | 'color'> | undefined;
  onPress: () => void;
  onDelete?: () => void;
};

/** An expense in a list: note (or category), category, amount. */
export function ExpenseRow({ expense, category, onPress, onDelete }: Props) {
  return (
    <EntryRow
      category={category}
      label={expense.note}
      value={formatInr(expense.amountPaise)}
      onPress={onPress}
      onDelete={onDelete}
      hint="Opens the expense to edit"
    />
  );
}
