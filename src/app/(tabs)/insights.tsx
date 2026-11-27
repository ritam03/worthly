import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { format } from 'date-fns';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, IconButton, ProgressBar, SegmentedButtons, Text } from 'react-native-paper';

import { CategoryIcon } from '@/components/CategoryIcon';
import { parseDateString, relativeDayLabel } from '@/domain/dates';
import {
  PERIODS,
  periodRange,
  periodTitle,
  shiftPeriod,
  type Bucket,
  type Period,
  type Theme,
} from '@/domain/insights';
import { compactInr, formatDuration, formatInr } from '@/domain/money';
import { CategoryDonut } from '@/features/insights/CategoryDonut';
import { HeroTotal, Highlights, InsightCard } from '@/features/insights/InsightCards';
import { useMoneyInsights, useTimeInsights } from '@/features/insights/insightActions';
import { OverTimeChart } from '@/features/insights/OverTimeChart';
import { ExpenseRow } from '@/features/money/ExpenseRow';
import { useToday } from '@/features/useToday';
import { amountStyle, screenPadding, spacing, useAppTheme } from '@/theme';

type Kind = 'money' | 'time';

/** Insights (PRD 5.6, UX_FLOWS 4.5): Money | Time, Week | Month | Year, previous and next. */
export default function InsightsScreen() {
  const { colors } = useAppTheme();
  const today = useToday();
  const [kind, setKind] = useState<Kind>('money');
  const [period, setPeriod] = useState<Period>('month');
  const [anchor, setAnchor] = useState(today);

  const range = periodRange(period, anchor);
  const nextStart = periodRange(period, shiftPeriod(period, anchor, 1)).start;
  const describe = (bucket: Bucket) =>
    period === 'week'
      ? relativeDayLabel(bucket.range.start, today)
      : period === 'month'
        ? `${bucket.label} ${format(parseDateString(bucket.range.start), 'MMM')}`
        : format(parseDateString(bucket.range.start), 'MMMM yyyy');

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <SegmentedButtons
        value={kind}
        onValueChange={(v) => setKind(v as Kind)}
        buttons={[
          { value: 'money', label: 'Money', icon: 'cash' },
          { value: 'time', label: 'Time', icon: 'clock-outline' },
        ]}
      />
      <SegmentedButtons
        value={period}
        onValueChange={(v) => setPeriod(v as Period)}
        density="small"
        buttons={PERIODS.map((p) => ({ value: p.value, label: p.label }))}
      />
      <View style={styles.nav}>
        <IconButton
          icon="chevron-left"
          accessibilityLabel={`Previous ${period}`}
          onPress={() => setAnchor(shiftPeriod(period, anchor, -1))}
        />
        <Text variant="titleMedium" accessibilityRole="header">
          {periodTitle(period, range)}
        </Text>
        <IconButton
          icon="chevron-right"
          accessibilityLabel={`Next ${period}`}
          disabled={nextStart > today}
          onPress={() => setAnchor(shiftPeriod(period, anchor, 1))}
        />
      </View>

      {kind === 'money' ? (
        <MoneyInsights period={period} anchor={anchor} today={today} describe={describe} />
      ) : (
        <TimeInsights period={period} anchor={anchor} today={today} describe={describe} />
      )}
    </ScrollView>
  );
}

type SectionProps = {
  period: Period;
  anchor: string;
  today: string;
  describe: (bucket: Bucket) => string;
};

function MoneyInsights({ period, anchor, today, describe }: SectionProps) {
  const { colors } = useAppTheme();
  const data = useMoneyInsights(period, anchor, today);
  const title = periodTitle(period, data.range);

  if (data.total === 0) {
    return (
      <NothingYet
        icon="chart-donut"
        text={`No expenses in ${title}. Add one and your split, trend and top spends appear here.`}
        action="Add an expense"
        onAction={() => router.push('/add/money')}
      />
    );
  }

  const budgets = data.budgets?.categories.filter((r) => r.status) ?? [];

  return (
    <View style={styles.sections}>
      <HeroTotal
        caption={`Spent · ${title}`}
        value={data.total}
        previous={data.previousTotal}
        label={data.compareLabel}
        format={formatInr}
      />
      <Highlights lines={data.highlights} />

      <InsightCard title="Where it went">
        <CategoryDonut shares={data.shares} total={data.total} format={formatInr} noun="spent" />
      </InsightCard>

      <InsightCard
        title="Spend over time"
        caption={period === 'week' ? 'Per day' : period === 'month' ? 'Per week' : 'Per month'}
      >
        <OverTimeChart
          points={data.bars}
          toAxis={(paise) => paise / 100}
          axisLabel={(rupees) => compactInr(Math.round(rupees * 100))}
          format={formatInr}
          color={colors.primary}
          line={period === 'year'}
          describe={describe}
        />
      </InsightCard>

      <InsightCard title={`Top ${Math.min(5, data.top.length)} expenses`}>
        <View style={styles.bleed}>
          {data.top.map((e) => (
            <ExpenseRow
              key={e.id}
              expense={e}
              category={data.categories.get(e.categoryId)}
              onPress={() => router.push({ pathname: '/expense/[id]', params: { id: e.id } })}
            />
          ))}
        </View>
      </InsightCard>

      {budgets.length > 0 ? (
        <InsightCard title="Budgets this month">
          {budgets.map((row) => {
            const level = row.status!.level;
            const barColor =
              level === 'exceeded'
                ? colors.error
                : level === 'warning'
                  ? colors.warning
                  : colors.success;
            return (
              <View key={row.category!.id} style={styles.budgetRow}>
                <View style={styles.between}>
                  <Text variant="bodyMedium">{row.category!.name}</Text>
                  <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                    {`${row.status!.percentUsed}% of ${formatInr(row.budgetPaise!)}`}
                  </Text>
                </View>
                <ProgressBar
                  progress={Math.min(1, row.spentPaise / row.budgetPaise!)}
                  color={barColor}
                  style={[styles.bar, { backgroundColor: colors.surfaceVariant }]}
                />
              </View>
            );
          })}
          <Button compact style={styles.start} onPress={() => router.push('/settings/budgets')}>
            Manage budgets
          </Button>
        </InsightCard>
      ) : null}

      <Themes themes={data.themes} />
    </View>
  );
}

function TimeInsights({ period, anchor, today, describe }: SectionProps) {
  const { colors } = useAppTheme();
  const data = useTimeInsights(period, anchor, today);
  const title = periodTitle(period, data.range);

  if (data.total === 0) {
    return (
      <NothingYet
        icon="clock-outline"
        text={`No time logged in ${title}. Log an hour and see where your days go.`}
        action="Log time"
        onAction={() => router.push('/add/time')}
        tone="time"
      />
    );
  }

  return (
    <View style={styles.sections}>
      <HeroTotal
        caption={`Logged · ${title}`}
        value={data.total}
        previous={data.previousTotal}
        label={data.compareLabel}
        format={formatDuration}
      />
      <Highlights lines={data.highlights} />

      <InsightCard title="Hours by category">
        <CategoryDonut
          shares={data.shares}
          total={data.total}
          format={formatDuration}
          noun="logged"
        />
      </InsightCard>

      <InsightCard
        title="Time over the period"
        caption={period === 'week' ? 'Per day' : period === 'month' ? 'Per week' : 'Per month'}
      >
        <OverTimeChart
          points={data.stacks.map((s) => ({
            bucket: s.bucket,
            value: s.total,
            segments: s.segments.map((seg) => ({
              color: seg.share.color,
              value: seg.value,
              name: seg.share.name,
            })),
          }))}
          toAxis={(minutes) => minutes / 60}
          axisLabel={(hours) => `${Math.round(hours)}h`}
          format={formatDuration}
          color={colors.secondary}
          describe={describe}
        />
      </InsightCard>

      <InsightCard
        title="Average per day"
        caption={`Over ${data.days} ${data.days === 1 ? 'day' : 'days'}`}
      >
        {data.averages.map(({ share, minutes }) => (
          <View key={share.id} style={styles.avgRow}>
            <CategoryIcon icon={share.icon} color={share.color} size={28} />
            <Text variant="bodyMedium" style={styles.flex} numberOfLines={1}>
              {share.name}
            </Text>
            <Text variant="bodyMedium" style={amountStyle}>
              {`${formatDuration(minutes)} / day`}
            </Text>
          </View>
        ))}
      </InsightCard>

      <Themes themes={data.themes} />
    </View>
  );
}

/** US-I4: "Weekend Plans: ₹2,100 · 5h" for categories that exist in both lists. */
function Themes({ themes }: { themes: Theme[] }) {
  const { colors } = useAppTheme();
  if (themes.length === 0) return null;
  return (
    <InsightCard title="Money and time together" caption="Categories with the same name">
      {themes.map((t) => (
        <View key={t.name} style={styles.avgRow}>
          <CategoryIcon icon={t.money.icon} color={t.money.color} size={28} />
          <Text variant="bodyMedium" style={styles.flex} numberOfLines={1}>
            {t.name}
          </Text>
          <Text variant="bodyMedium" style={amountStyle}>
            {formatInr(t.paise)}
          </Text>
          <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
            ·
          </Text>
          <Text variant="bodyMedium" style={amountStyle}>
            {formatDuration(t.minutes)}
          </Text>
        </View>
      ))}
    </InsightCard>
  );
}

function NothingYet({
  icon,
  text,
  action,
  onAction,
  tone = 'money',
}: {
  icon: string;
  text: string;
  action: string;
  onAction: () => void;
  tone?: 'money' | 'time';
}) {
  const { colors } = useAppTheme();
  const accent = tone === 'time' ? colors.secondary : colors.primary;
  return (
    <InsightCard>
      <View style={styles.nothing}>
        <MaterialCommunityIcons name={icon as never} size={32} color={accent} />
        <Text variant="bodyMedium" style={[styles.center, { color: colors.onSurfaceVariant }]}>
          {text}
        </Text>
        <Button
          mode="contained"
          buttonColor={accent}
          textColor={tone === 'time' ? colors.onSecondary : colors.onPrimary}
          onPress={onAction}
        >
          {action}
        </Button>
      </View>
    </InsightCard>
  );
}

const styles = StyleSheet.create({
  content: { padding: screenPadding, gap: spacing.md, paddingBottom: spacing.xxl * 2 },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sections: { gap: spacing.md },
  bleed: { marginHorizontal: -spacing.lg },
  budgetRow: { gap: spacing.xs },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bar: { height: 6, borderRadius: 3 },
  start: { alignSelf: 'flex-start', marginLeft: -spacing.sm },
  avgRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 40 },
  flex: { flex: 1 },
  nothing: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg },
  center: { textAlign: 'center' },
});
