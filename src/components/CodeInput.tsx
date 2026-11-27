import { useRef } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';
import { Text } from 'react-native-paper';

import { CODE_LENGTH, sanitizeCode } from '@/domain/auth';
import { amountStyle, radius, spacing, useAppTheme } from '@/theme';

type Props = {
  value: string;
  onChange: (code: string) => void;
  /** Called once all digits are entered (typed or pasted). */
  onComplete?: (code: string) => void;
  error?: boolean;
  autoFocus?: boolean;
};

/**
 * Six digit boxes backed by one hidden input, so typing, deleting, pasting "123 456" and the
 * keyboard's one-time-code suggestion all work naturally.
 */
export function CodeInput({ value, onChange, onComplete, error = false, autoFocus = true }: Props) {
  const { colors } = useAppTheme();
  const input = useRef<TextInputInstance>(null);

  return (
    <Pressable
      onPress={() => input.current?.focus()}
      accessibilityLabel={`Verification code, ${value.length} of ${CODE_LENGTH} digits entered`}
    >
      <View style={styles.row}>
        {Array.from({ length: CODE_LENGTH }, (_, i) => {
          const active = i === Math.min(value.length, CODE_LENGTH - 1);
          const borderColor = error ? colors.error : active ? colors.primary : colors.outline;
          return (
            <View
              key={i}
              style={[
                styles.box,
                {
                  borderColor,
                  borderWidth: active || error ? 2 : 1,
                  backgroundColor: colors.surface,
                },
              ]}
            >
              <Text variant="headlineSmall" style={amountStyle}>
                {value[i] ?? ''}
              </Text>
            </View>
          );
        })}
      </View>
      <TextInput
        ref={input}
        value={value}
        onChangeText={(text) => {
          const code = sanitizeCode(text);
          onChange(code);
          if (code.length === CODE_LENGTH) onComplete?.(code);
        }}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={CODE_LENGTH + 2}
        autoFocus={autoFocus}
        testID="code-input"
        caretHidden
        style={styles.hidden}
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  box: {
    flex: 1,
    aspectRatio: 0.85,
    maxWidth: 56,
    borderRadius: radius.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hidden: { position: 'absolute', opacity: 0, width: 1, height: 1 },
});
