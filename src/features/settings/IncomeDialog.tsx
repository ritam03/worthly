import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Button, Dialog, HelperText, Text, TextInput } from 'react-native-paper';

import { TextField } from '@/components/TextField';
import { parseDefaultAmount } from '@/domain/categories';
import { formatAmountInput, paiseToInput } from '@/domain/money';
import { spacing, useAppTheme } from '@/theme';

import { saveMonthlyIncome } from './settingsActions';

type Props = { visible: boolean; onClose: () => void; current: number | null };

/** Set or clear the monthly income (PRD US-M4). Used for "% of income spent" and "saved so far". */
export function IncomeDialog(props: Props) {
  return (
    <Dialog visible={props.visible} onDismiss={props.onClose}>
      {props.visible ? <IncomeForm {...props} /> : null}
    </Dialog>
  );
}

function IncomeForm({ onClose, current }: Props) {
  const { colors } = useAppTheme();
  const [value, setValue] = useState(current ? paiseToInput(current) : '');
  const [submitted, setSubmitted] = useState(false);
  const result = parseDefaultAmount(value);
  const error = submitted && !result.ok ? result.error : null;

  return (
    <>
      <Dialog.Title>Monthly income</Dialog.Title>
      <Dialog.Content style={styles.content}>
        <TextField
          label="Take-home pay per month"
          value={value}
          onChangeText={(t) => setValue(formatAmountInput(t))}
          keyboardType="decimal-pad"
          left={<TextInput.Affix text="₹" />}
          autoFocus
        />
        {error ? (
          <HelperText type="error" visible>
            {error}
          </HelperText>
        ) : (
          <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
            Shows how much of it you have spent and saved each month. Only you can see it.
          </Text>
        )}
      </Dialog.Content>
      <Dialog.Actions>
        {current ? (
          <Button
            textColor={colors.error}
            style={styles.left}
            onPress={() => {
              saveMonthlyIncome(null);
              onClose();
            }}
          >
            Remove
          </Button>
        ) : null}
        <Button onPress={onClose}>Cancel</Button>
        <Button
          mode="contained"
          onPress={() => {
            setSubmitted(true);
            if (!result.ok) return;
            saveMonthlyIncome(result.paise);
            onClose();
          }}
        >
          Save
        </Button>
      </Dialog.Actions>
    </>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md },
  left: { marginRight: 'auto' },
});
