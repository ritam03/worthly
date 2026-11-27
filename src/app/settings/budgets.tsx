import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Portal, ProgressBar, Text } from 'react-native-paper';

import { BudgetBanners } from '@/components/BudgetBanners';
import { CategoryIcon } from '@/components/CategoryIcon';
import type { Category } from '@/db/schema';
import { monthTitle } from '@/domain/dates';
import { formatInr } from '@/domain/money';
import { useBudgetOverview, type BudgetRow } from '@/features/budgets/budgetActions';
import { BudgetDialog } from '@/features/budgets/BudgetDialog';
import { useToday } from '@/features/useToday';
import { amountStyle, radius, screenPadding, spacing, useAppTheme } from '@/theme';

/**
 * Monthly budgets (PRD 5.5, UX_FLOWS 4.6): an overall row, then every money category with its
 * progress, what is left, and a pace hint. Tap a row to set, change or remove its budget.
 */
export default function BudgetsScreen() {
  const { colors } = useAppTheme();
  const today = useToday();
  const overview = useBudgetOverview(today);
  const [editing, setEditing] = useState<{ category: Category | null; current: number | null }>();

  const open = (row: BudgetRow) => setEditing({ category: row.category, current: row.budgetPaise });

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
        {`${monthTitle(today)} · resets on the 1st`}
      </Text>
      <BudgetBanners banners={overview.banners} />

      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.outlineVariant },
        ]}
      >
        <BudgetRowView row={overview.overall} onPress={() => open(overview.overall)} />
      </View>

      <Text variant="labelLarge" style={[styles.section, { color: colors.onSurfaceVariant }]}>
        BY CATEGORY
      </Text>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.outlineVariant },
        ]}
      >
        {overview.categories.length === 0 ? (
          <Text variant="bodyMedium" style={[styles.empty, { color: colors.onSurfaceVariant }]}>
            Add money categories in Settings to give them budgets.
          </Text>
        ) : (
          overview.categories.map((row, i) => (
            <View key={row.category!.id}>
              {i > 0 ? (
                <View style={[styles.divider, { backgroundColor: colors.outlineVariant }]} />
              ) : null}
              <BudgetRowView row={row} onPress={() => open(row)} />
            </View>
          ))
        )}
      </View>

      <Portal>
        <BudgetDialog
          visible={editing !== undefined}
          onClose={() => setEditing(undefined)}
          category={editing?.category ?? null}
          currentPaise={editing?.current ?? null}
        />
      </Portal>
    </ScrollView>
  );
}

function BudgetRowView({ row, onPress }: { row: BudgetRow; onPress: () => void }) {
  const { colors } = useAppTheme();
  const name = row.category?.name ?? 'Overall budget';
  const { status } = row;
  const levelColor =
    status?.level === 'exceeded'
      ? colors.error
      : status?.level === 'warning'
        ? colors.warning
        : colors.success;

  let caption: { icon: string; text: string } | null = null;
  if (status && row.budgetPaise) {
    if (status.level === 'exceeded') {
      caption = {
        icon: 'alert-octagon-outline',
        text: status.overPaise ? `Exceeded by ${formatInr(status.overPaise)}` : 'Fully used',
      };
    } else if (status.level === 'warning') {
      caption = {
        icon: 'alert-outline',
        text: `${status.percentUsed}% used · ${formatInr(status.remainingPaise)} left`,
      };
    } else {
      caption = { icon: 'check-circle-outline', text: `${formatInr(status.remainingPaise)} left` };
    }
  }

  return (
    <Pressable
      onPress={onPress}
      android_ripple={{ color: colors.surfaceVariant }}
      accessibilityRole="button"
      accessibilityLabel={
        row.budgetPaise
          ? `${name}: ${formatInr(row.spentPaise)} of ${formatInr(row.budgetPaise)}. ${caption?.text ?? ''}`
          : `${name}: no budget. ${formatInr(row.spentPaise)} spent. Set a budget`
      }
      style={styles.row}
    >
      <View style={styles.rowTop}>
        {row.category ? (
          <CategoryIcon icon={row.category.icon} color={row.category.color} size={36} />
        ) : (
          <View style={[styles.overallIcon, { backgroundColor: colors.primaryContainer }]}>
            <MaterialCommunityIcons
              name="wallet-outline"
              size={20}
              color={colors.onPrimaryContainer}
            />
          </View>
        )}
        <Text variant="titleSmall" style={styles.flex} numberOfLines={1}>
          {name}
        </Text>
        {row.budgetPaise ? (
          <Text variant="titleSmall" style={amountStyle}>
            {`${formatInr(row.spentPaise)} `}
            <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
              {`of ${formatInr(row.budgetPaise)}`}
            </Text>
          </Text>
        ) : (
          <Text variant="labelLarge" style={{ color: colors.primary }}>
            Set budget
          </Text>
        )}
      </View>

      {status && row.budgetPaise ? (
        <View style={styles.progress}>
          <ProgressBar
            progress={Math.min(1, row.spentPaise / row.budgetPaise)}
            color={levelColor}
            style={[styles.bar, { backgroundColor: colors.surfaceVariant }]}
          />
          {caption ? (
            <View style={styles.caption}>
              <MaterialCommunityIcons
                name={caption.icon as never}
                size={14}
                color={status.level === 'ok' ? colors.onSurfaceVariant : levelColor}
              />
              <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                {caption.text}
              </Text>
            </View>
          ) : null}
          {row.pace ? (
            <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
              {row.pace}
            </Text>
          ) : null}
        </View>
      ) : row.spentPaise > 0 ? (
        <Text variant="bodySmall" style={[styles.indent, { color: colors.onSurfaceVariant }]}>
          {`${formatInr(row.spentPaise)} spent this month`}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: screenPadding, gap: spacing.md, paddingBottom: spacing.xxl * 2 },
  card: {
    borderRadius: radius.card + 4,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  section: { marginTop: spacing.sm, marginLeft: spacing.xs, letterSpacing: 0.8 },
  row: { padding: spacing.lg, gap: spacing.sm },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  overallIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1 },
  progress: { gap: spacing.xs, marginLeft: 36 + spacing.md },
  indent: { marginLeft: 36 + spacing.md },
  bar: { height: 8, borderRadius: 4 },
  caption: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  divider: { height: StyleSheet.hairlineWidth, marginLeft: spacing.lg },
  empty: { padding: spacing.lg },
});
