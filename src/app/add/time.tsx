import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { AddModeSwitch } from '@/components/AddModeSwitch';
import { TimeEntryForm } from '@/features/time/TimeEntryForm';
import { useAddMode } from '@/store/addMode';

/** Add sheet, Time tab (UX_FLOWS 4.2, time version). */
export default function AddTimeScreen() {
  const setMode = useAddMode((s) => s.setMode);
  useEffect(() => setMode('time'), [setMode]);

  return (
    <TimeEntryForm
      header={
        <View style={styles.switch}>
          <AddModeSwitch value="time" />
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  switch: { marginBottom: 4 },
});
