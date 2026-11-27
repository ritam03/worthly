import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { EmptyState } from '@/components/EmptyState';
import { useExpense } from '@/features/money/expenseActions';
import { ExpenseForm } from '@/features/money/ExpenseForm';

/** Edit an expense (PRD US-M2), opened by tapping a row in the Money list. */
export default function EditExpenseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const live = useExpense(id);
  // The form edits the expense as it was when opened; `live` only tells us if it disappears
  const [opened] = useState(live);

  if (!opened) {
    return (
      <EmptyState
        icon="file-question-outline"
        title="This expense is gone"
        message="It may have been deleted on another phone."
        actionLabel="Back to Money"
        onAction={() => router.back()}
      />
    );
  }
  return <ExpenseForm expense={opened} deletedElsewhere={!live} />;
}
