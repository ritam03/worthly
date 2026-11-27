import type { ComponentProps } from 'react';
import { StyleSheet } from 'react-native';
import { Button } from 'react-native-paper';

import { radius } from '@/theme';

type Props = Omit<ComponentProps<typeof Button>, 'mode'> & {
  variant?: 'filled' | 'outlined' | 'text';
};

/** The app's main call-to-action: full width, 52dp tall, soft corners. */
export function PrimaryButton({
  variant = 'filled',
  style,
  contentStyle,
  labelStyle,
  ...props
}: Props) {
  const mode = variant === 'filled' ? 'contained' : variant;
  return (
    <Button
      mode={mode}
      style={[styles.button, style]}
      contentStyle={[styles.content, contentStyle]}
      labelStyle={[styles.label, labelStyle]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  button: { borderRadius: radius.card },
  content: { height: 52 },
  label: { fontSize: 16, letterSpacing: 0.2 },
});
