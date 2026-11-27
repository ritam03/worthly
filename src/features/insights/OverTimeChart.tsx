import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { BarChart, LineChart } from 'react-native-gifted-charts';
import { Text } from 'react-native-paper';

import type { Bucket } from '@/domain/insights';
import { fontFamily, spacing, useAppTheme } from '@/theme';
import { tint } from '@/theme/categories';

export type Segment = { color: string; value: number; name: string };

type Props = {
  /** One bar per bucket. With `segments`, bars are stacked by category. */
  points: { bucket: Bucket; value: number; segments?: Segment[] }[];
  /** Chart values are scaled to this unit (rupees, hours) for the axis. */
  toAxis: (value: number) => number;
  axisLabel: (axisValue: number) => string;
  /** Full-precision value for the details line ("₹1,234.50", "2h 30m"). */
  format: (value: number) => string;
  /** Single-series color. */
  color: string;
  /** Monthly line instead of bars (money, Year). */
  line?: boolean;
  /** "Wed, 25 Nov", "2–8 Nov", "March" for the details line. */
  describe: (bucket: Bucket) => string;
};

const AXIS_WIDTH = 44;
const HEIGHT = 160;

/**
 * Spend or time over the period (US-I1, US-I2): thin bars with rounded ends, a recessive grid,
 * one color for one series (category colors when stacked), and a details line on tap instead of
 * a number on every bar.
 */
export function OverTimeChart({ points, toAxis, axisLabel, format, color, line, describe }: Props) {
  const { colors } = useAppTheme();
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  const n = points.length;
  const plot = Math.max(0, width - AXIS_WIDTH - spacing.sm);
  const slot = n > 0 ? plot / n : 0;
  const barWidth = Math.max(6, Math.min(22, slot * 0.55));
  const gap = Math.max(2, slot - barWidth);
  const maxAxis = Math.max(1, ...points.map((p) => toAxis(p.value)));
  const sel = selected !== null ? points[selected] : undefined;
  const labelStyle = {
    color: colors.onSurfaceVariant,
    fontSize: n > 7 ? 10 : 11,
    fontFamily: fontFamily.regular,
  };
  const select = (i: number) => setSelected((s) => (s === i ? null : i));
  const common = {
    width: plot,
    height: HEIGHT,
    noOfSections: 3,
    maxValue: niceMax(maxAxis),
    yAxisThickness: 0,
    xAxisThickness: StyleSheet.hairlineWidth,
    xAxisColor: colors.outlineVariant,
    rulesColor: colors.outlineVariant,
    rulesType: 'solid' as const,
    yAxisLabelWidth: AXIS_WIDTH,
    yAxisTextStyle: labelStyle,
    xAxisLabelTextStyle: labelStyle,
    formatYLabel: (label: string) => axisLabel(Number(label)),
    disableScroll: true,
    isAnimated: false,
  };

  return (
    <View onLayout={onLayout} style={styles.container}>
      <Text
        variant="bodySmall"
        style={{ color: sel ? colors.onSurface : colors.onSurfaceVariant }}
        accessibilityLiveRegion="polite"
      >
        {sel ? `${describe(sel.bucket)} · ${format(sel.value)}` : 'Tap a bar for details'}
      </Text>
      {width === 0 ? (
        <View style={{ height: HEIGHT + 24 }} />
      ) : line ? (
        <LineChart
          {...common}
          data={points.map((p) => ({ value: toAxis(p.value), label: p.bucket.label }))}
          color={color}
          thickness={2}
          curved
          dataPointsColor={color}
          dataPointsRadius={4}
          areaChart
          startFillColor={color}
          endFillColor={color}
          startOpacity={0.16}
          endOpacity={0}
          initialSpacing={slot / 2}
          endSpacing={slot / 2}
          spacing={n > 1 ? (plot - slot) / (n - 1) : slot}
          focusEnabled
          showDataPointOnFocus
          onFocus={(_: unknown, i: number) => setSelected(i)}
        />
      ) : points.some((p) => p.segments) ? (
        <BarChart
          {...common}
          stackData={points.map((p, i) => ({
            label: p.bucket.label,
            onPress: () => select(i),
            stacks: stacksFor(p.segments ?? [], selected === null || selected === i, toAxis),
          }))}
          barWidth={barWidth}
          spacing={gap}
          initialSpacing={gap / 2}
          endSpacing={gap / 2}
          barBorderRadius={4}
        />
      ) : (
        <BarChart
          {...common}
          data={points.map((p, i) => ({
            value: toAxis(p.value),
            label: p.bucket.label,
            frontColor: selected === null || selected === i ? color : tint(color, 0.35),
            onPress: () => select(i),
          }))}
          barWidth={barWidth}
          spacing={gap}
          initialSpacing={gap / 2}
          endSpacing={gap / 2}
          roundedTop
          barBorderTopLeftRadius={4}
          barBorderTopRightRadius={4}
        />
      )}
    </View>
  );
}

/**
 * Segments for one stacked bar. The chart library reads each bar's first segment, so a bucket
 * with nothing logged gets one invisible zero segment instead of an empty list (that crashed the
 * Time insights on empty days).
 */
function stacksFor(segments: Segment[], active: boolean, toAxis: (value: number) => number) {
  const visible = segments.filter((s) => s.value > 0);
  if (visible.length === 0) return [{ value: 0, color: 'transparent' }];
  return visible.map((s) => ({
    value: toAxis(s.value),
    color: active ? s.color : tint(s.color, 0.35),
    // 2px surface gap between stacked segments
    marginBottom: 2,
  }));
}

/** A round axis top at or just above the largest value (1, 1.5, 2, 2.5, 3, 5, 7.5 × 10ⁿ). */
export function niceMax(value: number): number {
  if (value <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  const steps = [1, 1.5, 2, 2.5, 3, 5, 7.5, 10].map((s) => s * power);
  return steps.find((s) => s >= value) ?? 10 * power;
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
});
