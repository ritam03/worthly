import { router } from 'expo-router';
import { useState } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';
import { FAB, Text } from 'react-native-paper';

import { BudgetBanners } from '@/components/BudgetBanners';
import { EmptyState } from '@/components/EmptyState';
import { EntryFilters, rangeLabel, type RangeChoice } from '@/components/EntryFilters';
import { relativeDayLabel } from '@/domain/dates';
import { presetRange } from '@/domain/entries';
import { formatInr } from '@/domain/money';
import { useBudgetBanners } from '@/features/budgets/budgetActions';
import { removeExpense, useExpenseList, useMoneyCategories } from '@/features/money/expenseActions';
import { ExpenseRow } from '@/features/money/ExpenseRow';
import { useToday } from '@/features/useToday';
import { amountStyle, radius, screenPadding, spacing, useAppTheme } from '@/theme';

/** Expenses grouped by day with day totals, filtered by date range and category (UX 4.3). */
export default function MoneyScreen() {
  const { colors } = useAppTheme();
  const [range, setRange] = useState<RangeChoice>({ preset: 'this-month' });
  const [categoryId, setCategoryId] = useState<string | null>(null);

  const today = useToday();
  const dates = 'preset' in range ? presetRange(range.preset, today) : range.custom;
  const list = useExpenseList({ range: dates, categoryId });
  const categories = useMoneyCategories();
  const banners = useBudgetBanners(today);

  if (!list.anyExpenses) {
    return (
      <EmptyState
        icon="wallet-outline"
        title="No expenses yet"
        message="Tap + to add your first one. Each day gets its own total, so patterns show up fast."
        actionLabel="Add an expense"
        onAction={() => router.push('/add/money')}
      />
    );
  }

  const filtered = categoryId !== null || !('preset' in range && range.preset === 'all');

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <EntryFilters
        range={range}
        onRangeChange={setRange}
        categoryId={categoryId}
        onCategoryChange={setCategoryId}
        categories={categories}
      />

      <SectionList
        // Android turns view clipping on by default for lists; under the new architecture
        // inserting a row at the top (every save) crashed the release APK with "The specified
        // child already has a parent". Our lists are small, so clipping saves nothing.
        removeClippedSubviews={false}
        testID="money-list"
        sections={list.sections}
        keyExtractor={(item) => item.id}
        stickySectionHeadersEnabled
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View>
            {banners.length > 0 ? (
              <View style={styles.banners}>
                <BudgetBanners banners={banners} onPress={() => router.push('/settings/budgets')} />
              </View>
            ) : null}
            <View
              style={[
                styles.summary,
                { backgroundColor: colors.surface, borderColor: colors.outlineVariant },
              ]}
            >
              <Text variant="labelLarge" style={{ color: colors.onSurfaceVariant }}>
                {`Spent · ${rangeLabel(range)}`}
                {categoryId ? ` · ${list.categories.get(categoryId)?.name ?? ''}` : ''}
              </Text>
              <Text variant="headlineMedium" style={amountStyle}>
                {formatInr(list.totalPaise)}
              </Text>
              <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                {list.count === 1 ? '1 expense' : `${list.count} expenses`}
              </Text>
            </View>
          </View>
        }
        renderSectionHeader={({ section }) => (
          <View style={[styles.dayHeader, { backgroundColor: colors.background }]}>
            <Text variant="titleSmall">{relativeDayLabel(section.date, today)}</Text>
            <Text variant="titleSmall" style={[amountStyle, { color: colors.onSurfaceVariant }]}>
              {formatInr(section.total)}
            </Text>
          </View>
        )}
        renderItem={({ item }) => (
          <ExpenseRow
            expense={item}
            category={list.categories.get(item.categoryId)}
            onPress={() => router.push({ pathname: '/expense/[id]', params: { id: item.id } })}
            onDelete={() => removeExpense(item)}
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
                ? 'No expenses match these filters. Try another range or category.'
                : 'No expenses yet.'}
            </Text>
          </View>
        }
      />

      <FAB
        icon="plus"
        style={[styles.fab, { backgroundColor: colors.primary }]}
        color={colors.onPrimary}
        accessibilityLabel="Add expense"
        onPress={() => router.push('/add/money')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  listContent: { paddingBottom: 96 },
  banners: { marginHorizontal: screenPadding, marginBottom: spacing.md },
  summary: {
    marginHorizontal: screenPadding,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.card + 4,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 2,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: screenPadding,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
  noMatch: { alignItems: 'center', gap: spacing.xs, padding: spacing.xxl },
  fab: { position: 'absolute', right: spacing.lg, bottom: spacing.lg, borderRadius: radius.fab },
});
