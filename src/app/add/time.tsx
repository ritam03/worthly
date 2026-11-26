import { StyleSheet, View } from 'react-native';

import { AddModeSwitch } from '@/components/AddModeSwitch';
import { PlaceholderScreen } from '@/components/PlaceholderScreen';
import { screenPadding, useAppTheme } from '@/theme';

export default function AddTimeScreen() {
  const theme = useAppTheme();
  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.switch}>
        <AddModeSwitch value="time" />
      </View>
      <PlaceholderScreen title="Add time" subtitle="The time form is coming in Slice 6" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  switch: { padding: screenPadding },
});
