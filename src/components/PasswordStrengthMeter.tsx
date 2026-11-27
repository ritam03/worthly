import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { passwordStrength } from '@/domain/auth';
import { spacing, useAppTheme } from '@/theme';

/** Four bars plus a word and a tip ("Fair · Add a capital letter or a symbol"). */
export function PasswordStrengthMeter({ password }: { password: string }) {
  const { colors } = useAppTheme();
  const { score, label, hint } = passwordStrength(password);
  if (score === 0) return null;
  const color = [colors.outline, colors.error, colors.warning, colors.primary, colors.success][
    score
  ];

  return (
    <View
      style={styles.wrap}
      accessibilityLabel={`Password strength: ${label}${hint ? `. ${hint}` : ''}`}
    >
      <View style={styles.bars}>
        {[1, 2, 3, 4].map((i) => (
          <View
            key={i}
            style={[styles.bar, { backgroundColor: i <= score ? color : colors.surfaceVariant }]}
          />
        ))}
      </View>
      <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
        <Text variant="labelMedium" style={{ color }}>
          {label}
        </Text>
        {hint ? ` · ${hint}` : ''}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs, marginTop: -spacing.sm },
  bars: { flexDirection: 'row', gap: spacing.xs },
  bar: { flex: 1, height: 4, borderRadius: 2 },
});
