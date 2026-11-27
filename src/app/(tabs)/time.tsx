import { router } from 'expo-router';

import { EmptyState } from '@/components/EmptyState';

export default function TimeScreen() {
  return (
    <EmptyState
      tone="time"
      icon="timer-sand"
      title="Hours, well spent"
      message="Log how you spend your time and see where your days really go."
      actionLabel="Log time"
      onAction={() => router.push('/add/time')}
    />
  );
}
