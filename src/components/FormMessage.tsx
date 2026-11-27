import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { radius, spacing, useAppTheme } from '@/theme';

type Props = { message: string | null | undefined; tone?: 'error' | 'info' };

/** A calm banner for form-level messages ("Email or password is incorrect."). */
export function FormMessage({ message, tone = 'error' }: Props) {
  const { colors } = useAppTheme();
  if (!message) return null;
  const bg = tone === 'error' ? colors.errorContainer : colors.primaryContainer;
  const fg = tone === 'error' ? colors.onErrorContainer : colors.onPrimaryContainer;
  return (
    <View
      style={[styles.box, { backgroundColor: bg }]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <MaterialCommunityIcons
        name={tone === 'error' ? 'alert-circle-outline' : 'information-outline'}
        size={20}
        color={fg}
      />
      <Text variant="bodyMedium" style={[styles.text, { color: fg }]}>
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.card,
  },
  text: { flex: 1 },
});
