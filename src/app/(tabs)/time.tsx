import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useState } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';
import { FAB, Text } from 'react-native-paper';

import { DayRing } from '@/components/DayRing';
import { EmptyState } from '@/components/EmptyState';
import { EntryFilters, rangeLabel, type RangeChoice } from '@/components/EntryFilters';
import { relativeDayLabel } from '@/domain/dates';
import { presetRange } from '@/domain/entries';
import { formatDuration } from '@/domain/money';
import { DAY_MINUTES, dayProgress, overDayMessage } from '@/domain/time';
import { removeTimeEntry, useTimeCategories, useTimeList } from '@/features/time/timeActions';
import { TimeEntryRow } from '@/features/time/TimeEntryRow';
import { useToday } from '@/features/useToday';
import { amountStyle, radius, screenPadding, spacing, useAppTheme } from '@/theme';

/**
 * Time entries grouped by day with each day's total, the 24h ring for today, and a soft message
 * for any day over 24 hours (UX 4.4, PRD US-T3, US-T4).
 */
export default function TimeScreen() {
  const { colors } = useAppTheme();
  const [range, setRange] = useState<RangeChoice>({ preset: 'this-week' });
  const [categoryId, setCategoryId] = useState<string | null>(null);

  const today = useToday();
  const dates = 'preset' in range ? presetRange(range.preset, today) : range.custom;
  const list = useTimeList({ range: dates, categoryId }, today);
  const categories = useTimeCategories();

  if (!list.anyEntries) {
    return (
      <EmptyState
        tone="time"
        icon="timer-sand"
        title="No time logged yet"
        message="Tap + to log your first hour. The ring shows how much of each day you've accounted for."
        actionLabel="Log time"
        onAction={() => router.push('/add/time')}
      />
    );
  }

  const filtered = categoryId !== null || !('preset' in range && range.preset === 'all');
  const todayProgress = dayProgress(list.todayMinutes);

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <EntryFilters
        range={range}
        onRangeChange={setRange}
        categoryId={categoryId}
        onCategoryChange={setCategoryId}
        categories={categories}
        accent={colors.secondary}
      />

      <SectionList
        // Android turns view clipping on by default for lists; under the new architecture
        // inserting a row at the top (every save) crashed the release APK with "The specified
        // child already has a parent". Our lists are small, so clipping saves nothing.
        removeClippedSubviews={false}
        testID="time-list"
        sections={list.sections}
        keyExtractor={(item) => item.id}
        stickySectionHeadersEnabled
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.headerCards}>
            <View
              style={[
                styles.card,
                styles.todayCard,
                { backgroundColor: colors.surface, borderColor: colors.outlineVariant },
              ]}
            >
              <DayRing minutes={list.todayMinutes} />
              <View style={styles.flex}>
                <Text variant="labelLarge" style={{ color: colors.onSurfaceVariant }}>
                  Logged today
                </Text>
                <Text variant="headlineSmall" style={amountStyle}>
                  {formatDuration(list.todayMinutes)}
                </Text>
                <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                  {todayProgress.over
                    ? overDayMessage(true)
                    : `${formatDuration(todayProgress.leftMinutes)} not logged yet`}
                </Text>
              </View>
            </View>
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.outlineVariant },
              ]}
            >
              <Text variant="labelLarge" style={{ color: colors.onSurfaceVariant }}>
                {`Logged · ${rangeLabel(range)}`}
                {categoryId ? ` · ${list.categories.get(categoryId)?.name ?? ''}` : ''}
              </Text>
              <Text variant="headlineMedium" style={amountStyle}>
                {formatDuration(list.totalMinutes)}
              </Text>
              <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                {list.count === 1 ? '1 entry' : `${list.count} entries`}
              </Text>
            </View>
          </View>
        }
        renderSectionHeader={({ section }) => {
          // Over 24h is about the whole day, even when the list shows one category
          const over = (list.dayTotals.get(section.date) ?? 0) > DAY_MINUTES;
          return (
            <View style={[styles.dayHeader, { backgroundColor: colors.background }]}>
              <View style={styles.dayRow}>
                <Text variant="titleSmall">{relativeDayLabel(section.date, today)}</Text>
                <Text
                  variant="titleSmall"
                  style={[amountStyle, { color: colors.onSurfaceVariant }]}
                >
                  {formatDuration(section.total)}
                </Text>
              </View>
              {over ? (
                <View style={styles.warning}>
                  <MaterialCommunityIcons
                    name="alert-circle-outline"
                    size={16}
                    color={colors.tertiary}
                  />
                  <Text variant="bodySmall" style={{ color: colors.tertiary, flex: 1 }}>
                    {overDayMessage(section.date === today)}
                  </Text>
                </View>
              ) : null}
            </View>
          );
        }}
        renderItem={({ item }) => (
          <TimeEntryRow
            entry={item}
            category={list.categories.get(item.categoryId)}
            onPress={() => router.push({ pathname: '/time-entry/[id]', params: { id: item.id } })}
            onDelete={() => removeTimeEntry(item)}
          />
        )}
        ListEmptyComponent={
          <View style={styles.noMatch}>
            <Text variant="titleMedium">Nothing here</Text>
            <Text
              variant="bodyMedium"
              style={{ color: colors.onSurfaceVariant, textAlign: 'center' }}
            >
              {filtered
                ? 'No time entries match these filters. Try another range or category.'
                : 'No time logged yet.'}
            </Text>
          </View>
        }
      />

      <FAB
        icon="plus"
        style={[styles.fab, { backgroundColor: colors.secondary }]}
        color={colors.onSecondary}
        accessibilityLabel="Log time"
        onPress={() => router.push('/add/time')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  listContent: { paddingBottom: 96 },
  headerCards: {
    gap: spacing.md,
    marginHorizontal: screenPadding,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  card: {
    padding: spacing.lg,
    borderRadius: radius.card + 4,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 2,
  },
  todayCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  dayHeader: {
    paddingHorizontal: screenPadding,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
    gap: spacing.xs,
  },
  dayRow: { flexDirection: 'row', justifyContent: 'space-between' },
  warning: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  noMatch: { alignItems: 'center', gap: spacing.xs, padding: spacing.xxl },
  fab: { position: 'absolute', right: spacing.lg, bottom: spacing.lg, borderRadius: radius.fab },
});
