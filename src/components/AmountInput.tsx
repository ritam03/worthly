import { forwardRef } from 'react';
import { StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';
import { HelperText, Text } from 'react-native-paper';

import { formatAmountInput } from '@/domain/money';
import { amountStyle, radius, spacing, useAppTheme } from '@/theme';

type Props = {
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  autoFocus?: boolean;
  /** Accent for the focused border and the ₹ sign (money = primary). */
  accent?: string;
};

/**
 * The big amount field of the add sheet (UX_FLOWS AmountInput): ₹ prefix, decimal keypad, Indian
 * grouping as you type ("1,23,456"). The value is display text; parse it with parseRupeesToPaise.
 */
export const AmountInput = forwardRef<TextInputInstance, Props>(function AmountInput(
  { value, onChange, error, autoFocus, accent },
  ref,
) {
  const { colors } = useAppTheme();
  const tint = accent ?? colors.primary;
  return (
    <View>
      <View
        style={[
          styles.box,
          {
            backgroundColor: colors.surface,
            borderColor: error ? colors.error : colors.outlineVariant,
          },
        ]}
      >
        <Text style={[styles.rupee, { color: tint }]}>₹</Text>
        <TextInput
          ref={ref}
          value={value}
          onChangeText={(text) => onChange(formatAmountInput(text))}
          placeholder="0"
          placeholderTextColor={colors.outline}
          keyboardType="decimal-pad"
          autoFocus={autoFocus}
          selectionColor={tint}
          cursorColor={tint}
          accessibilityLabel="Amount in rupees"
          style={[styles.input, { color: colors.onSurface }]}
          maxLength={14}
        />
      </View>
      {error ? (
        <HelperText type="error" visible accessibilityLiveRegion="polite">
          {error}
        </HelperText>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.card + 4,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    minHeight: 76,
  },
  rupee: { ...amountStyle, fontSize: 32 },
  input: { ...amountStyle, flex: 1, fontSize: 36, paddingVertical: spacing.sm },
});
