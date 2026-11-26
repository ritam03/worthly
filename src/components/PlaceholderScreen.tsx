import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { screenPadding, spacing, useAppTheme } from '@/theme';

type Props = {
  title: string;
  /** Short line such as "Coming in Slice 5". */
  subtitle: string;
  children?: ReactNode;
};

/** A centered title and subtitle, used by screens that are not built yet. */
export function PlaceholderScreen({ title, subtitle, children }: Props) {
  const theme = useAppTheme();
  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text variant="headlineSmall" accessibilityRole="header">
        {title}
      </Text>
      <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant }}>
        {subtitle}
      </Text>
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
    padding: screenPadding,
  },
});
