import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { Chip, Menu, Portal } from 'react-native-paper';

import { DatePickerDialog } from './DatePickerDialog';
import type { Category } from '@/db/schema';
import { formatDayLabel, parseDateString, toDateString, type DateRange } from '@/domain/dates';
import { RANGE_PRESETS, type RangePreset } from '@/domain/entries';
import { screenPadding, spacing } from '@/theme';

/** A preset ("This month") or days the user picked. */
export type RangeChoice = { preset: RangePreset } | { custom: DateRange };

type Props = {
  range: RangeChoice;
  onRangeChange: (range: RangeChoice) => void;
  categoryId: string | null;
  onCategoryChange: (id: string | null) => void;
  categories: Category[];
  /** Accent for the date picker (money = primary, time = secondary). */
  accent?: string;
};

export function rangeLabel(choice: RangeChoice): string {
  if ('preset' in choice) {
    return RANGE_PRESETS.find((p) => p.value === choice.preset)?.label ?? '';
  }
  const { start, end } = choice.custom;
  const fmt = (d: string) => formatDayLabel(parseDateString(d)).replace(/^\w+, /, '');
  return start === end ? fmt(start) : `${fmt(start)} – ${fmt(end)}`;
}

/** Filter chips over the Money and Time lists: date range and category (US-M3, US-T3). */
export function EntryFilters({
  range,
  onRangeChange,
  categoryId,
  onCategoryChange,
  categories,
  accent,
}: Props) {
  const [menu, setMenu] = useState<'range' | 'category' | null>(null);
  // Custom range: pick the first day, then the last day
  const [picking, setPicking] = useState<{ step: 'start' } | { step: 'end'; start: string } | null>(
    null,
  );
  const today = toDateString(new Date());
  const selectedCategory = categories.find((c) => c.id === categoryId);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      <Menu
        visible={menu === 'range'}
        onDismiss={() => setMenu(null)}
        anchor={
          <Chip
            icon="calendar-range"
            closeIcon="menu-down"
            onClose={() => setMenu('range')}
            onPress={() => setMenu('range')}
            accessibilityLabel={`Date range: ${rangeLabel(range)}. Change`}
          >
            {rangeLabel(range)}
          </Chip>
        }
      >
        {RANGE_PRESETS.map((p) => (
          <Menu.Item
            key={p.value}
            title={p.label}
            leadingIcon={'preset' in range && range.preset === p.value ? 'check' : undefined}
            onPress={() => {
              setMenu(null);
              onRangeChange({ preset: p.value });
            }}
          />
        ))}
        <Menu.Item
          title="Pick dates…"
          leadingIcon={'custom' in range ? 'check' : 'calendar-edit'}
          onPress={() => {
            setMenu(null);
            setPicking({ step: 'start' });
          }}
        />
      </Menu>

      <Menu
        visible={menu === 'category'}
        onDismiss={() => setMenu(null)}
        anchor={
          <Chip
            icon="shape-outline"
            closeIcon={selectedCategory ? 'close' : 'menu-down'}
            selected={!!selectedCategory}
            showSelectedCheck={false}
            onClose={() => (selectedCategory ? onCategoryChange(null) : setMenu('category'))}
            onPress={() => setMenu('category')}
            accessibilityLabel={`Category: ${selectedCategory?.name ?? 'All'}. Change`}
          >
            {selectedCategory?.name ?? 'All categories'}
          </Chip>
        }
      >
        <Menu.Item
          title="All categories"
          leadingIcon={categoryId === null ? 'check' : undefined}
          onPress={() => {
            setMenu(null);
            onCategoryChange(null);
          }}
        />
        {categories.map((c) => (
          <Menu.Item
            key={c.id}
            title={c.name}
            leadingIcon={c.id === categoryId ? 'check' : c.icon}
            onPress={() => {
              setMenu(null);
              onCategoryChange(c.id);
            }}
          />
        ))}
      </Menu>

      <Portal>
        <DatePickerDialog
          visible={picking !== null}
          title={picking?.step === 'end' ? 'To which day?' : 'From which day?'}
          value={picking?.step === 'end' ? picking.start : today}
          minDate={picking?.step === 'end' ? picking.start : undefined}
          accent={accent}
          onDismiss={() => setPicking(null)}
          onSelect={(date) => {
            if (picking?.step === 'end') {
              setPicking(null);
              onRangeChange({ custom: { start: picking.start, end: date } });
            } else {
              setPicking({ step: 'end', start: date });
            }
          }}
        />
      </Portal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.sm, paddingHorizontal: screenPadding, paddingVertical: spacing.sm },
});
