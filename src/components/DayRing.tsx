import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { formatDuration } from '@/domain/money';
import { dayProgress } from '@/domain/time';
import { amountStyle, useAppTheme } from '@/theme';

type Props = {
  /** Minutes logged on the day. */
  minutes: number;
  size?: number;
  thickness?: number;
  color?: string;
  /** Show the total inside the ring (off for small rings). */
  showLabel?: boolean;
};

/**
 * How much of a day's 24 hours is logged (PRD US-T4), as a ring with the total inside.
 *
 * Drawn with plain Views, no SVG: each half of the ring is a clipped half-circle arc (a circle
 * whose top and right borders are colored) rotated into view. Past 24h it turns amber; the
 * screen also says so in words (meaning never rests on color alone).
 */
export function DayRing({ minutes, size = 96, thickness = 9, color, showLabel = true }: Props) {
  const { colors } = useAppTheme();
  const { fraction, over } = dayProgress(minutes);
  const fill = over ? colors.warning : (color ?? colors.secondary);
  // Degrees shown on each half (clockwise from the top)
  const right = Math.min(fraction, 0.5) * 360;
  const left = Math.max(0, fraction - 0.5) * 360;

  const arc = (rotation: number, offset: number) => (
    <View
      style={[
        styles.arc,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: thickness,
          borderTopColor: fill,
          borderRightColor: fill,
          left: offset,
          // Top + right borders cover -45°..135°; +45° makes the arc span 0°..180°
          transform: [{ rotate: `${45 + rotation}deg` }],
        },
      ]}
    />
  );

  return (
    <View
      style={{ width: size, height: size }}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`${formatDuration(minutes)} of 24 hours logged`}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(fraction * 100) }}
    >
      <View
        style={[
          StyleSheet.absoluteFill,
          { borderRadius: size / 2, borderWidth: thickness, borderColor: colors.surfaceVariant },
        ]}
      />
      {/* Right half: 0°..180°. The arc starts at -180° (hidden) and turns into view */}
      <View style={[styles.clip, { left: size / 2, width: size / 2, height: size }]}>
        {right > 0 ? arc(-180 + right, -size / 2) : null}
      </View>
      {/* Left half: 180°..360° */}
      <View style={[styles.clip, { left: 0, width: size / 2, height: size }]}>
        {left > 0 ? arc(left, 0) : null}
      </View>
      {showLabel ? (
        <View style={[StyleSheet.absoluteFill, styles.center]}>
          <Text variant="titleMedium" style={amountStyle}>
            {formatDuration(minutes)}
          </Text>
          <Text variant="labelSmall" style={{ color: colors.onSurfaceVariant }}>
            of 24h
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { position: 'absolute', top: 0, overflow: 'hidden' },
  arc: {
    position: 'absolute',
    top: 0,
    borderBottomColor: 'transparent',
    borderLeftColor: 'transparent',
  },
  center: { alignItems: 'center', justifyContent: 'center' },
});
