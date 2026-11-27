import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, FAB, ProgressBar, Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandMark } from '@/components/BrandMark';
import { BudgetBanners } from '@/components/BudgetBanners';
import { DayRing } from '@/components/DayRing';
import { EmptyState } from '@/components/EmptyState';
import { SyncBadge } from '@/components/SyncBadge';
import { formatDayLabel, greetingFor } from '@/domain/dates';
import { mergeRecent } from '@/domain/entries';
import { incomeProgress } from '@/domain/expenses';
import { formatDuration, formatInr } from '@/domain/money';
import { useBudgetBanners } from '@/features/budgets/budgetActions';
import { useHomeMoney } from '@/features/money/expenseActions';
import { ExpenseRow } from '@/features/money/ExpenseRow';
import { useHomeTime } from '@/features/time/timeActions';
import { TimeEntryRow } from '@/features/time/TimeEntryRow';
import { useToday } from '@/features/useToday';
import { addRoute, useAddMode } from '@/store/addMode';
import { amountStyle, radius, screenPadding, spacing, useAppTheme } from '@/theme';

export default function HomeScreen() {
  const { colors } = useAppTheme();
  const now = new Date();
  const mode = useAddMode((s) => s.mode);
  const today = useToday();
  const money = useHomeMoney(today);
  const time = useHomeTime(today);
  const banners = useBudgetBanners(today);
  const recent = mergeRecent(money.recent, time.recent, 6);
  const progress = incomeProgress(money.monthPaise, money.incomePaise);
  // "+" opens the tab used last (PROGRESS open question 4)
  const openAdd = () => router.push(addRoute(mode));

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text variant="labelLarge" style={{ color: colors.onSurfaceVariant }}>
            {formatDayLabel(now)}
          </Text>
          <Text variant="headlineMedium" accessibilityRole="header">
            {greetingFor(now)}
          </Text>
        </View>
        <View style={styles.headerRight}>
          <SyncBadge />
          <BrandMark size={36} />
        </View>
      </View>

      {money.hasAny || time.hasAny ? (
        <ScrollView contentContainerStyle={styles.content}>
          <BudgetBanners banners={banners} onPress={() => router.push('/settings/budgets')} />
          <View style={styles.tiles}>
            <View
              style={[
                styles.card,
                styles.tile,
                { backgroundColor: colors.surface, borderColor: colors.outlineVariant },
              ]}
            >
              <Text variant="labelLarge" style={{ color: colors.onSurfaceVariant }}>
                Spent today
              </Text>
              <Text variant="headlineSmall" style={amountStyle}>
                {formatInr(money.todayPaise)}
              </Text>
            </View>
            <View
              style={[
                styles.card,
                styles.tile,
                styles.timeTile,
                { backgroundColor: colors.surface, borderColor: colors.outlineVariant },
              ]}
            >
              <View style={styles.flex}>
                <Text variant="labelLarge" style={{ color: colors.onSurfaceVariant }}>
                  Time logged
                </Text>
                <Text variant="headlineSmall" style={amountStyle}>
                  {formatDuration(time.todayMinutes)}
                </Text>
              </View>
              <DayRing minutes={time.todayMinutes} size={40} thickness={5} showLabel={false} />
            </View>
          </View>

          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.outlineVariant },
            ]}
          >
            <View style={styles.between}>
              <Text variant="titleSmall">
                {progress
                  ? `${formatInr(money.monthPaise)} of ${formatInr(money.incomePaise ?? 0)}`
                  : `${formatInr(money.monthPaise)} spent this month`}
              </Text>
              {progress ? (
                <Text variant="titleSmall" style={{ color: colors.onSurfaceVariant }}>
                  {`${progress.percent}%`}
                </Text>
              ) : null}
            </View>
            {progress ? (
              <>
                <ProgressBar
                  progress={progress.fraction}
                  color={progress.leftPaise < 0 ? colors.error : colors.primary}
                  style={[styles.bar, { backgroundColor: colors.surfaceVariant }]}
                  accessibilityLabel={`${progress.percent}% of monthly income spent`}
                />
                <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                  {progress.leftPaise >= 0
                    ? `${formatInr(progress.leftPaise)} left of your income this month`
                    : `${formatInr(-progress.leftPaise)} more than your monthly income`}
                </Text>
              </>
            ) : (
              <Button compact style={styles.start} onPress={() => router.push('/settings')}>
                Add your monthly income to see what you save
              </Button>
            )}
          </View>

          <View style={[styles.between, styles.recentTitle]}>
            <Text variant="titleMedium">Recent</Text>
          </View>
          <View
            style={[
              styles.card,
              styles.recentCard,
              { backgroundColor: colors.background, borderColor: colors.outlineVariant },
            ]}
          >
            {recent.map((r) =>
              r.kind === 'money' ? (
                <ExpenseRow
                  key={r.item.id}
                  expense={r.item}
                  category={money.categories.get(r.item.categoryId)}
                  onPress={() =>
                    router.push({ pathname: '/expense/[id]', params: { id: r.item.id } })
                  }
                />
              ) : (
                <TimeEntryRow
                  key={r.item.id}
                  entry={r.item}
                  category={time.categories.get(r.item.categoryId)}
                  onPress={() =>
                    router.push({ pathname: '/time-entry/[id]', params: { id: r.item.id } })
                  }
                />
              ),
            )}
          </View>
        </ScrollView>
      ) : (
        <EmptyState
          icon="sprout-outline"
          title="Your story starts here"
          message="Log your first expense or hour. Worthly turns every entry into a clear picture of where your money and time go."
          actionLabel="Add your first entry"
          onAction={openAdd}
        />
      )}

      <FAB
        icon="plus"
        label="Add"
        style={[styles.fab, { backgroundColor: colors.primary }]}
        color={colors.onPrimary}
        accessibilityLabel="Add entry"
        onPress={openAdd}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: screenPadding,
    paddingTop: spacing.lg,
  },
  headerText: { gap: spacing.xs },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  content: { padding: screenPadding, gap: spacing.md, paddingBottom: 112 },
  tiles: { flexDirection: 'row', gap: spacing.md },
  card: {
    borderRadius: radius.card + 4,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  tile: { flex: 1, gap: spacing.xs },
  timeTile: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, gap: spacing.xs },
  start: { alignSelf: 'flex-start', marginLeft: -spacing.sm },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bar: { height: 8, borderRadius: 4 },
  recentTitle: { marginTop: spacing.sm },
  recentCard: { padding: 0, paddingVertical: spacing.xs, overflow: 'hidden', gap: 0 },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    borderRadius: radius.fab,
  },
});
