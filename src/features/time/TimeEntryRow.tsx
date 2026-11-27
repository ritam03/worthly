import { EntryRow } from '@/components/EntryRow';
import type { Category, TimeEntry } from '@/db/schema';
import { formatDuration } from '@/domain/money';

type Props = {
  entry: TimeEntry;
  category: Pick<Category, 'name' | 'icon' | 'color'> | undefined;
  onPress: () => void;
  onDelete?: () => void;
};

/** A time entry in a list: activity (or category), category, duration. */
export function TimeEntryRow({ entry, category, onPress, onDelete }: Props) {
  return (
    <EntryRow
      category={category}
      label={entry.activity}
      value={formatDuration(entry.durationMinutes)}
      onPress={onPress}
      onDelete={onDelete}
      hint="Opens the time entry to edit"
    />
  );
}
