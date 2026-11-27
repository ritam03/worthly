import { StyleSheet, View } from 'react-native';

import { AddModeSwitch } from '@/components/AddModeSwitch';
import { EmptyState } from '@/components/EmptyState';
import { screenPadding, useAppTheme } from '@/theme';

export default function AddMoneyScreen() {
  const theme = useAppTheme();
  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.switch}>
        <AddModeSwitch value="money" />
      </View>
      <EmptyState
        tone="money"
        icon="cash-fast"
        title="Three taps to log a spend"
        message="Pick a category, tap a quick item like Chai ₹15, and save. The full form arrives in the next update."
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  switch: { padding: screenPadding },
});
