import { useState } from 'react';
import { Chip, HelperText, Portal } from 'react-native-paper';

import { relativeDayLabel, toDateString } from '@/domain/dates';

import { DatePickerDialog } from './DatePickerDialog';

type Props = {
  value: string;
  onChange: (date: string) => void;
  error?: string;
  accent?: string;
};

/** "📅 Today ▾": shows the entry's day and opens the calendar (UX_FLOWS DateChip). */
export function DateChip({ value, onChange, error, accent }: Props) {
  const [open, setOpen] = useState(false);
  const label = relativeDayLabel(value, toDateString(new Date()));
  return (
    <>
      <Chip
        icon="calendar-blank-outline"
        onPress={() => setOpen(true)}
        accessibilityLabel={`Date: ${label}. Change date`}
        closeIcon="menu-down"
        onClose={() => setOpen(true)}
      >
        {label}
      </Chip>
      {error ? (
        <HelperText type="error" visible>
          {error}
        </HelperText>
      ) : null}
      <Portal>
        <DatePickerDialog
          visible={open}
          title="When was it?"
          value={value}
          accent={accent}
          onDismiss={() => setOpen(false)}
          onSelect={(date) => {
            onChange(date);
            setOpen(false);
          }}
        />
      </Portal>
    </>
  );
}
