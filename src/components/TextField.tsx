import { forwardRef, useState, type ComponentProps } from 'react';
import type { TextInputInstance } from 'react-native';
import { StyleSheet, View } from 'react-native';
import { HelperText, TextInput } from 'react-native-paper';

import { radius } from '@/theme';

type Props = Omit<ComponentProps<typeof TextInput>, 'error' | 'mode'> & {
  /** Shown under the field in the error color; also marks the field invalid for screen readers. */
  error?: string | null;
  /** Adds a show/hide eye and hides the text by default. */
  password?: boolean;
};

/** Outlined text field with an inline error, used by every form. */
export const TextField = forwardRef<TextInputInstance, Props>(function TextField(
  { error, password = false, right, accessibilityLabel, ...props },
  ref,
) {
  const [hidden, setHidden] = useState(true);
  return (
    <View>
      <TextInput
        ref={ref}
        mode="outlined"
        error={!!error}
        outlineStyle={styles.outline}
        secureTextEntry={password && hidden}
        autoCorrect={false}
        // Paper draws the label as separate text; name the input itself for screen readers
        accessibilityLabel={
          accessibilityLabel ?? (typeof props.label === 'string' ? props.label : undefined)
        }
        right={
          password ? (
            <TextInput.Icon
              icon={hidden ? 'eye-outline' : 'eye-off-outline'}
              accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
              onPress={() => setHidden((h) => !h)}
            />
          ) : (
            right
          )
        }
        {...props}
      />
      {error ? (
        <HelperText type="error" visible accessibilityLiveRegion="polite">
          {error}
        </HelperText>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  outline: { borderRadius: radius.card },
});
