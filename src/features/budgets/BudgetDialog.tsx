import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Button, Dialog, HelperText, Text, TextInput } from 'react-native-paper';

import { TextField } from '@/components/TextField';
import type { Category } from '@/db/schema';
import {
  parseRupeesToPaise,
  formatAmountInput,
  formatInr,
  MAX_AMOUNT_PAISE,
  paiseToInput,
} from '@/domain/money';
import { spacing, useAppTheme } from '@/theme';

import { deleteBudget, saveBudget } from './budgetActions';

type Props = {
  visible: boolean;
  onClose: () => void;
  /** null = the overall monthly budget. */
  category: Category | null;
  currentPaise: number | null;
};

/** Set, change or remove one monthly budget (PRD US-B1). */
export function BudgetDialog(props: Props) {
  return (
    <Dialog visible={props.visible} onDismiss={props.onClose}>
      {props.visible ? <BudgetForm {...props} /> : null}
    </Dialog>
  );
}

function BudgetForm({ onClose, category, currentPaise }: Props) {
  const { colors } = useAppTheme();
  const [value, setValue] = useState(currentPaise ? paiseToInput(currentPaise) : '');
  const [submitted, setSubmitted] = useState(false);
  const paise = parseRupeesToPaise(value);
  const error =
    submitted && paise === null
      ? `Enter a monthly amount between ₹0.01 and ${formatInr(MAX_AMOUNT_PAISE)}`
      : null;

  return (
    <>
      <Dialog.Title>{category ? `${category.name} budget` : 'Overall budget'}</Dialog.Title>
      <Dialog.Content style={styles.content}>
        <TextField
          label="Per month"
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
            {category
              ? `You'll see a note at 90% of it, and another once ${category.name} goes over.`
              : 'Covers all your spending in a month. You will see a note at 90%.'}
          </Text>
        )}
      </Dialog.Content>
      <Dialog.Actions>
        {currentPaise ? (
          <Button
            textColor={colors.error}
            style={styles.left}
            onPress={() => {
              deleteBudget(category, currentPaise);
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
            if (paise === null) return;
            saveBudget(category, paise);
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
