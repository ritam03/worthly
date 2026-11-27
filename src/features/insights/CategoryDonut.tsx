import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { PieChart } from 'react-native-gifted-charts';
import { Text } from 'react-native-paper';

import { CategoryIcon } from '@/components/CategoryIcon';
import type { Share } from '@/domain/insights';
import { amountStyle, radius, spacing, useAppTheme } from '@/theme';

type Props = {
  shares: Share[];
  total: number;
  format: (n: number) => string;
  /** "spent" or "logged", under the total in the middle. */
  noun: string;
};

/**
 * Category donut (US-I1, US-I2) with a legend that doubles as the table view: icon, name, value
 * and percent for every segment, so identity never rests on color alone. Tap a segment or a row
 * to see it in the middle.
 */
export function CategoryDonut({ shares, total, format, noun }: Props) {
  const { colors } = useAppTheme();
  const [selected, setSelected] = useState<number | null>(null);
  const focus = selected !== null ? shares[selected] : undefined;
  const toggle = (i: number) => setSelected((s) => (s === i ? null : i));

  return (
    <View style={styles.container}>
      <View style={styles.chart} accessible={false} importantForAccessibility="no-hide-descendants">
        <PieChart
          data={shares.map((s, i) => ({
            value: s.value,
            color: s.color,
            focused: i === selected,
            onPress: () => toggle(i),
          }))}
          donut
          radius={88}
          innerRadius={62}
          innerCircleColor={colors.surface}
          // 2px surface gaps between segments instead of borders
          strokeWidth={2}
          strokeColor={colors.surface}
          extraRadius={6}
          centerLabelComponent={() => (
            <View style={styles.center}>
              <Text variant="titleMedium" style={amountStyle} numberOfLines={1}>
                {format(focus ? focus.value : total)}
              </Text>
              <Text
                variant="labelSmall"
                style={{ color: colors.onSurfaceVariant }}
                numberOfLines={1}
              >
                {focus ? `${focus.name} · ${focus.percent}%` : noun}
              </Text>
            </View>
          )}
        />
      </View>

      <View style={styles.legend}>
        {shares.map((s, i) => (
          <Pressable
            key={s.id}
            onPress={() => toggle(i)}
            accessibilityRole="button"
            accessibilityState={{ selected: i === selected }}
            accessibilityLabel={`${s.name}: ${format(s.value)}, ${s.percent}%`}
            style={[styles.row, i === selected && { backgroundColor: colors.surfaceVariant }]}
          >
            <CategoryIcon icon={s.icon} color={s.color} size={28} />
            <Text variant="bodyMedium" style={styles.name} numberOfLines={1}>
              {s.name}
            </Text>
            <Text variant="bodyMedium" style={amountStyle}>
              {format(s.value)}
            </Text>
            <Text variant="bodySmall" style={[styles.percent, { color: colors.onSurfaceVariant }]}>
              {`${s.percent}%`}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  chart: { alignItems: 'center', paddingVertical: spacing.sm },
  center: { alignItems: 'center', maxWidth: 110 },
  legend: { gap: 2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 44,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.card,
  },
  name: { flex: 1 },
  percent: { width: 40, textAlign: 'right', fontVariant: ['tabular-nums'] },
});
