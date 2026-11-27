import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { AddModeSwitch } from '@/components/AddModeSwitch';
import { EmptyState } from '@/components/EmptyState';
import { useAddMode } from '@/store/addMode';
import { screenPadding, useAppTheme } from '@/theme';

export default function AddTimeScreen() {
  const theme = useAppTheme();
  const setMode = useAddMode((s) => s.setMode);
  useEffect(() => setMode('time'), [setMode]);
  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.switch}>
        <AddModeSwitch value="time" />
      </View>
      <EmptyState
        tone="time"
        icon="clock-plus-outline"
        title="Log an hour in seconds"
        message="Pick an activity, set the duration, and save. The full form arrives in an upcoming update."
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  switch: { padding: screenPadding },
});
