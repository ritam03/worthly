import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { EmptyState } from '@/components/EmptyState';
import { TimeEntryForm } from '@/features/time/TimeEntryForm';
import { useTimeEntry } from '@/features/time/timeActions';

/** Edit a time entry (PRD US-T2), opened by tapping a row in the Time list. */
export default function EditTimeEntryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const live = useTimeEntry(id);
  // The form edits the entry as it was when opened; `live` only tells us if it disappears
  const [opened] = useState(live);

  if (!opened) {
    return (
      <EmptyState
        tone="time"
        icon="file-question-outline"
        title="This entry is gone"
        message="It may have been deleted on another phone."
        actionLabel="Back to Time"
        onAction={() => router.back()}
      />
    );
  }
  return <TimeEntryForm entry={opened} deletedElsewhere={!live} />;
}
