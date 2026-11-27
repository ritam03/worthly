import { router } from 'expo-router';

import { EmptyState } from '@/components/EmptyState';

export default function MoneyScreen() {
  return (
    <EmptyState
      icon="wallet-outline"
      title="Every rupee, accounted for"
      message="Your expenses will appear here, grouped by day with a total for each."
      actionLabel="Add an expense"
      onAction={() => router.push('/add/money')}
    />
  );
}
