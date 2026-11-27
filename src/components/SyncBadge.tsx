import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';

import { syncLabel, syncShortLabel } from '@/domain/syncLabel';
import { useSyncStatus } from '@/store/syncStatus';
import { radius, spacing, useAppTheme } from '@/theme';

/**
 * Small sync status pill for Home (UX_FLOWS 4.1, SYNC §8): "☁ Synced", "✈ Offline · 2"… Icon and
 * words, never color alone. Tap for the details in Settings.
 */
export function SyncBadge() {
  const { colors } = useAppTheme();
  const { badge, pending, needsAttention } = useSyncStatus();
  const short = syncShortLabel(badge, pending, needsAttention);
  const full = syncLabel(badge, pending, needsAttention);
  const fg = badge === 'attention' ? colors.onTertiaryContainer : colors.onSurfaceVariant;
  const bg = badge === 'attention' ? colors.tertiaryContainer : colors.surfaceVariant;

  return (
    <Pressable
      onPress={() => router.navigate('/settings')}
      accessibilityRole="button"
      accessibilityLabel={`${full.title}. ${full.detail ?? ''}`}
      accessibilityHint="Opens sync details in Settings"
      hitSlop={8}
      style={[styles.pill, { backgroundColor: bg }]}
    >
      <MaterialCommunityIcons name={short.icon as never} size={14} color={fg} />
      <Text variant="labelMedium" style={{ color: fg }}>
        {short.text}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.fab,
  },
});
