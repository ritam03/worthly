import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { changeSummary } from '@/domain/insights';
import { amountStyle, radius, spacing, useAppTheme } from '@/theme';

/** A titled card around one insight. */
export function InsightCard({
  title,
  caption,
  children,
}: {
  title?: string;
  caption?: string;
  children: ReactNode;
}) {
  const { colors } = useAppTheme();
  return (
    <View
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}
    >
      {title ? (
        <View style={styles.titleRow}>
          <Text variant="titleSmall" accessibilityRole="header">
            {title}
          </Text>
          {caption ? (
            <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
              {caption}
            </Text>
          ) : null}
        </View>
      ) : null}
      {children}
    </View>
  );
}

/**
 * The period's headline number with the comparison in words and an arrow. The comparison stays
 * in neutral ink: more spending is not "bad" by itself (UX principle 4, calm not scolding).
 */
export function HeroTotal({
  value,
  previous,
  label,
  format,
  caption,
}: {
  value: number;
  previous: number;
  label: string;
  format: (n: number) => string;
  caption: string;
}) {
  const { colors } = useAppTheme();
  const change = changeSummary(value, previous, label);
  return (
    <View style={styles.hero}>
      <Text variant="labelLarge" style={{ color: colors.onSurfaceVariant }}>
        {caption}
      </Text>
      <Text variant="displaySmall" style={amountStyle}>
        {format(value)}
      </Text>
      <View style={styles.changeRow}>
        {change.direction ? (
          <MaterialCommunityIcons
            name={change.direction === 'up' ? 'arrow-top-right' : 'arrow-bottom-right'}
            size={16}
            color={colors.onSurfaceVariant}
          />
        ) : null}
        <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
          {change.text}
          {change.direction ? ` (${format(previous)})` : ''}
        </Text>
      </View>
    </View>
  );
}

/** Rule-based highlight sentences (US-I3) with a gold accent. */
export function Highlights({ lines }: { lines: string[] }) {
  const { colors } = useAppTheme();
  if (lines.length === 0) return null;
  return (
    <View style={[styles.highlights, { backgroundColor: colors.tertiaryContainer }]}>
      <MaterialCommunityIcons
        name="lightbulb-on-outline"
        size={20}
        color={colors.onTertiaryContainer}
      />
      <View style={styles.flex}>
        {lines.map((line) => (
          <Text key={line} variant="bodyMedium" style={{ color: colors.onTertiaryContainer }}>
            {line}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.card + 4,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
    gap: spacing.md,
  },
  titleRow: { gap: 2 },
  hero: { gap: 2, paddingVertical: spacing.sm },
  changeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  highlights: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.card + 4,
  },
  flex: { flex: 1, gap: spacing.sm },
});
