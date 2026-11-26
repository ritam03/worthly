import { StyleSheet, View } from 'react-native';

import { AddModeSwitch } from '@/components/AddModeSwitch';
import { PlaceholderScreen } from '@/components/PlaceholderScreen';
import { screenPadding, useAppTheme } from '@/theme';

export default function AddMoneyScreen() {
  const theme = useAppTheme();
  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.switch}>
        <AddModeSwitch value="money" />
      </View>
      <PlaceholderScreen title="Add expense" subtitle="The expense form is coming in Slice 5" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  switch: { padding: screenPadding },
});
