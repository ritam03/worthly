import Constants from 'expo-constants';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { BrandMark, TAGLINE } from '@/components/BrandMark';
import { EmptyState } from '@/components/EmptyState';
import { spacing, useAppTheme } from '@/theme';

export default function SettingsScreen() {
  const { colors } = useAppTheme();
  const version = Constants.expoConfig?.version ?? '';

  return (
    <EmptyState
      icon="tune-variant"
      title="Make Worthly yours"
      message="Categories, budgets, income and sync will live here."
    >
      <View style={styles.about}>
        <BrandMark size={28} withWordmark />
        <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
          {TAGLINE}
        </Text>
        <Text variant="labelSmall" style={{ color: colors.outline }}>
          Version {version}
        </Text>
      </View>
    </EmptyState>
  );
}

const styles = StyleSheet.create({
  about: { alignItems: 'center', gap: spacing.xs, marginTop: spacing.xxl * 2 },
});
