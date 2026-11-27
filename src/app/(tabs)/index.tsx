import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { FAB, Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandMark } from '@/components/BrandMark';
import { EmptyState } from '@/components/EmptyState';
import { formatDayLabel, greetingFor } from '@/domain/dates';
import { radius, screenPadding, spacing, useAppTheme } from '@/theme';

export default function HomeScreen() {
  const { colors } = useAppTheme();
  const now = new Date();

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
        <BrandMark size={36} />
      </View>

      <EmptyState
        icon="sprout-outline"
        title="Your story starts here"
        message="Log your first expense or hour. Worthly turns every entry into a clear picture of where your money and time go."
        actionLabel="Add your first entry"
        onAction={() => router.push('/add/money')}
      />

      <FAB
        icon="plus"
        label="Add"
        style={[styles.fab, { backgroundColor: colors.primary }]}
        color={colors.onPrimary}
        accessibilityLabel="Add entry"
        onPress={() => router.push('/add/money')}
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
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    borderRadius: radius.fab,
  },
});
