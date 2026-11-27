import { EmptyState } from '@/components/EmptyState';

export default function InsightsScreen() {
  return (
    <EmptyState
      tone="brand"
      icon="star-four-points-outline"
      title="Insights take shape as you log"
      message="After a few entries, you'll see trends, category splits and gentle nudges here."
    />
  );
}
