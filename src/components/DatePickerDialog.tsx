import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button, Chip, Dialog, IconButton, Text } from 'react-native-paper';

import {
  monthGrid,
  monthTitle,
  parseDateString,
  relativeDayLabel,
  shiftDate,
  shiftMonth,
  toDateString,
} from '@/domain/dates';
import { fontFamily, spacing, useAppTheme } from '@/theme';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

type Props = {
  visible: boolean;
  title: string;
  /** Selected day, 'YYYY-MM-DD'. */
  value: string;
  onSelect: (date: string) => void;
  onDismiss: () => void;
  /** Latest day that can be picked (inclusive). Defaults to today: entries are never in the future. */
  maxDate?: string;
  minDate?: string;
  accent?: string;
};

/**
 * A calm month calendar in a dialog (UX_FLOWS DateChip). Monday first (PRD D4), back-dating
 * allowed (D5). Tapping a day picks it and closes.
 */
export function DatePickerDialog(props: Props) {
  return (
    <Dialog visible={props.visible} onDismiss={props.onDismiss}>
      {/* Remounts on open, so it starts on the selected day's month */}
      {props.visible ? <Calendar {...props} /> : null}
    </Dialog>
  );
}

function Calendar({ title, value, onSelect, onDismiss, maxDate, minDate, accent }: Props) {
  const { colors } = useAppTheme();
  const today = toDateString(new Date());
  const max = maxDate ?? today;
  const tint = accent ?? colors.primary;
  const [month, setMonth] = useState(() => shiftMonth(value, 0));

  const canGoNext = shiftMonth(month, 1) <= max;
  const canGoPrev = !minDate || shiftDate(month, -1) >= minDate;
  const allowed = (date: string) => date <= max && (!minDate || date >= minDate);
  const shortcuts = [today, shiftDate(today, -1)].filter(allowed);

  return (
    <>
      <Dialog.Title style={styles.title}>{title}</Dialog.Title>
      <Dialog.Content>
        <View style={styles.monthRow}>
          <IconButton
            icon="chevron-left"
            disabled={!canGoPrev}
            accessibilityLabel="Previous month"
            onPress={() => setMonth(shiftMonth(month, -1))}
          />
          <Text variant="titleMedium" accessibilityRole="header">
            {monthTitle(month)}
          </Text>
          <IconButton
            icon="chevron-right"
            disabled={!canGoNext}
            accessibilityLabel="Next month"
            onPress={() => setMonth(shiftMonth(month, 1))}
          />
        </View>

        <View style={styles.week}>
          {WEEKDAYS.map((d, i) => (
            <Text
              key={i}
              variant="labelMedium"
              style={[styles.cell, styles.weekday, { color: colors.onSurfaceVariant }]}
            >
              {d}
            </Text>
          ))}
        </View>
        {monthGrid(month).map((week, w) => (
          <View key={w} style={styles.week}>
            {week.map((date, d) => {
              if (!date) return <View key={d} style={styles.cell} />;
              const selected = date === value;
              const enabled = allowed(date);
              const isToday = date === today;
              return (
                <Pressable
                  key={date}
                  disabled={!enabled}
                  onPress={() => onSelect(date)}
                  accessibilityRole="button"
                  accessibilityState={{ selected, disabled: !enabled }}
                  accessibilityLabel={relativeDayLabel(date, today)}
                  style={styles.cell}
                >
                  <View
                    style={[
                      styles.day,
                      selected && { backgroundColor: tint },
                      !selected && isToday && { borderColor: tint, borderWidth: 1 },
                    ]}
                  >
                    <Text
                      variant="bodyMedium"
                      style={{
                        color: selected
                          ? colors.onPrimary
                          : enabled
                            ? colors.onSurface
                            : colors.outline,
                        fontFamily: selected || isToday ? fontFamily.semibold : fontFamily.regular,
                      }}
                    >
                      {parseDateString(date).getDate()}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}

        {shortcuts.length > 0 ? (
          <View style={styles.shortcuts}>
            {shortcuts.map((date) => (
              <Chip key={date} compact onPress={() => onSelect(date)} selected={date === value}>
                {relativeDayLabel(date, today)}
              </Chip>
            ))}
          </View>
        ) : null}
      </Dialog.Content>
      <Dialog.Actions>
        <Button onPress={onDismiss}>Cancel</Button>
      </Dialog.Actions>
    </>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: 0 },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  week: { flexDirection: 'row' },
  cell: { flex: 1, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  weekday: { textAlign: 'center', textAlignVertical: 'center' },
  day: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcuts: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
});
