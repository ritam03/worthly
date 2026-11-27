import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { AddModeSwitch } from '@/components/AddModeSwitch';
import { ExpenseForm } from '@/features/money/ExpenseForm';
import { useAddMode } from '@/store/addMode';

/** Add sheet, Money tab (UX_FLOWS 4.2). */
export default function AddMoneyScreen() {
  const setMode = useAddMode((s) => s.setMode);
  useEffect(() => setMode('money'), [setMode]);

  return (
    <ExpenseForm
      header={
        <View style={styles.switch}>
          <AddModeSwitch value="money" />
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  switch: { marginBottom: 4 },
});
