import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';

import { radius, screenPadding, spacing, useAppTheme } from '@/theme';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

type Props = {
  icon: IconName;
  title: string;
  message: string;
  /** money = emerald, time = indigo, brand = gold accent. */
  tone?: 'money' | 'time' | 'brand';
  actionLabel?: string;
  onAction?: () => void;
  children?: ReactNode;
};

/** Calm, centered empty state: tinted icon tile, title, one line of guidance, optional action. */
export function EmptyState({
  icon,
  title,
  message,
  tone = 'money',
  actionLabel,
  onAction,
  children,
}: Props) {
  const { colors } = useAppTheme();
  const tile = {
    money: { bg: colors.primaryContainer, fg: colors.onPrimaryContainer },
    time: { bg: colors.secondaryContainer, fg: colors.onSecondaryContainer },
    brand: { bg: colors.tertiaryContainer, fg: colors.onTertiaryContainer },
  }[tone];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.tile, { backgroundColor: tile.bg }]}>
        <MaterialCommunityIcons name={icon} size={36} color={tile.fg} />
      </View>
      <Text variant="titleLarge" accessibilityRole="header" style={styles.center}>
        {title}
      </Text>
      <Text
        variant="bodyMedium"
        style={[styles.center, styles.message, { color: colors.onSurfaceVariant }]}
      >
        {message}
      </Text>
      {actionLabel && onAction ? (
        <Button
          mode="contained"
          onPress={onAction}
          style={styles.action}
          contentStyle={styles.actionContent}
          buttonColor={tone === 'time' ? colors.secondary : colors.primary}
          textColor={tone === 'time' ? colors.onSecondary : colors.onPrimary}
        >
          {actionLabel}
        </Button>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: screenPadding + spacing.lg,
  },
  tile: {
    width: 80,
    height: 80,
    borderRadius: radius.fab,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  center: { textAlign: 'center' },
  message: { maxWidth: 320 },
  action: { marginTop: spacing.lg, borderRadius: radius.card },
  actionContent: { paddingHorizontal: spacing.sm, height: 48 },
});
