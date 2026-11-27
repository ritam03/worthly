import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Dialog, HelperText, Text, TextInput } from 'react-native-paper';

import { TextField } from '@/components/TextField';
import type { QuickItem } from '@/db/schema';
import {
  minutesToParts,
  parseDefaultAmount,
  parseDefaultDuration,
  quickItemNameError,
} from '@/domain/categories';
import { spacing, useAppTheme } from '@/theme';

import { addQuickItem, removeQuickItem, saveQuickItem, type CategoryKind } from './categoryActions';

type Props = {
  visible: boolean;
  onClose: () => void;
  kind: CategoryKind;
  categoryId: string;
  categoryName: string;
  /** Editing this item, or adding when undefined. */
  item?: QuickItem;
  siblings: QuickItem[];
};

/** Add or edit a quick item: a name plus an optional default amount (money) or duration (time). */
export function QuickItemDialog(props: Props) {
  return (
    <Dialog visible={props.visible} onDismiss={props.onClose}>
      {/* A fresh form each time it opens, starting from the item being edited (or empty) */}
      {props.visible ? <QuickItemForm key={props.item?.id ?? 'new'} {...props} /> : null}
    </Dialog>
  );
}

function QuickItemForm({ onClose, kind, categoryId, categoryName, item, siblings }: Props) {
  const { colors } = useAppTheme();
  const initialParts = minutesToParts(item?.defaultDurationMinutes ?? null);
  const [name, setName] = useState(item?.name ?? '');
  const [amount, setAmount] = useState(
    item?.defaultAmountPaise ? String(item.defaultAmountPaise / 100) : '',
  );
  const [hours, setHours] = useState(initialParts.hours);
  const [minutes, setMinutes] = useState(initialParts.minutes);
  const [submitted, setSubmitted] = useState(false);

  const nameError = submitted ? quickItemNameError(name, siblings, item?.id) : null;
  const amountResult = parseDefaultAmount(amount);
  const durationResult = parseDefaultDuration(hours, minutes);
  const valueError =
    submitted && kind === 'money' && !amountResult.ok
      ? amountResult.error
      : submitted && kind === 'time' && !durationResult.ok
        ? durationResult.error
        : null;

  function save() {
    setSubmitted(true);
    if (quickItemNameError(name, siblings, item?.id)) return;
    if (kind === 'money' && !amountResult.ok) return;
    if (kind === 'time' && !durationResult.ok) return;
    const values =
      kind === 'money'
        ? { defaultAmountPaise: amountResult.ok ? amountResult.paise : null }
        : { defaultDurationMinutes: durationResult.ok ? durationResult.minutes : null };
    if (item) saveQuickItem(item.id, { name, ...values });
    else addQuickItem({ categoryId, name, ...values });
    onClose();
  }

  return (
    <>
      <Dialog.Title>{item ? 'Edit quick item' : `New quick item in ${categoryName}`}</Dialog.Title>
      <Dialog.Content style={styles.content}>
        <TextField
          label={kind === 'money' ? 'Name (e.g. Chai)' : 'Name (e.g. Lunch)'}
          value={name}
          onChangeText={setName}
          error={nameError}
          autoCapitalize="sentences"
          maxLength={40}
          autoFocus={!item}
        />
        {kind === 'money' ? (
          <TextField
            label="Default amount (optional)"
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            left={<TextInput.Affix text="₹" />}
          />
        ) : (
          <View style={styles.duration}>
            <View style={styles.flex}>
              <TextField
                label="Hours"
                value={hours}
                onChangeText={setHours}
                keyboardType="number-pad"
                maxLength={2}
              />
            </View>
            <View style={styles.flex}>
              <TextField
                label="Minutes"
                value={minutes}
                onChangeText={setMinutes}
                keyboardType="number-pad"
                maxLength={2}
              />
            </View>
          </View>
        )}
        {valueError ? (
          <HelperText type="error" visible>
            {valueError}
          </HelperText>
        ) : (
          <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
            {kind === 'money'
              ? 'Pre-fills the amount when you tap it. You can still change it.'
              : 'Pre-fills the duration when you tap it. You can still change it.'}
          </Text>
        )}
      </Dialog.Content>
      <Dialog.Actions>
        {item ? (
          <Button
            textColor={colors.error}
            onPress={() => {
              removeQuickItem(item.id);
              onClose();
            }}
            style={styles.left}
          >
            Delete
          </Button>
        ) : null}
        <Button onPress={onClose}>Cancel</Button>
        <Button mode="contained" onPress={save}>
          Save
        </Button>
      </Dialog.Actions>
    </>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md },
  duration: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  left: { marginRight: 'auto' },
});
