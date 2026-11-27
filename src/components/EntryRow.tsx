import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, StyleSheet, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { Text } from 'react-native-paper';

import { amountStyle, screenPadding, spacing, useAppTheme } from '@/theme';

import { CategoryIcon } from './CategoryIcon';

/** Label for an entry whose category is gone (e.g. deleted on another phone mid-sync). */
export const UNKNOWN_CATEGORY = { name: 'Uncategorized', icon: 'tag-outline', color: '#64748B' };

type Props = {
  category: { name: string; icon: string; color: string } | undefined;
  /** Note or activity; the category name is shown instead when empty. */
  label: string | null;
  /** "₹120" or "2h 30m". */
  value: string;
  onPress: () => void;
  /** Swipe left (or the screen-reader "Delete" action). Omit for a row that cannot be swiped. */
  onDelete?: () => void;
  /** What tapping does, for screen readers. */
  hint: string;
};

const ACTION_WIDTH = 96;

/**
 * One expense or time entry: category tile, note/activity or category name, value.
 * Swipe left to delete (UX 4.3, 4.4).
 */
export function EntryRow({ category, label, value, onPress, onDelete, hint }: Props) {
  const { colors } = useAppTheme();
  const cat = category ?? UNKNOWN_CATEGORY;
  const title = label || cat.name;

  const row = (
    <Pressable
      onPress={onPress}
      android_ripple={{ color: colors.surfaceVariant }}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${value}${label ? `, ${cat.name}` : ''}`}
      accessibilityHint={hint}
      accessibilityActions={onDelete ? [{ name: 'delete', label: 'Delete' }] : undefined}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'delete') onDelete?.();
      }}
      style={[styles.row, { backgroundColor: colors.background }]}
    >
      <CategoryIcon icon={cat.icon} color={cat.color} size={40} />
      <View style={styles.text}>
        <Text variant="bodyLarge" numberOfLines={1}>
          {title}
        </Text>
        {label ? (
          <Text variant="bodySmall" numberOfLines={1} style={{ color: colors.onSurfaceVariant }}>
            {cat.name}
          </Text>
        ) : null}
      </View>
      <Text variant="titleMedium" style={amountStyle}>
        {value}
      </Text>
    </Pressable>
  );

  if (!onDelete) return row;

  return (
    <ReanimatedSwipeable
      friction={1.5}
      rightThreshold={ACTION_WIDTH * 0.6}
      overshootRight={false}
      onSwipeableOpen={onDelete}
      renderRightActions={() => (
        <View style={[styles.action, { backgroundColor: colors.error }]}>
          <MaterialCommunityIcons name="delete-outline" size={22} color={colors.onError} />
          <Text variant="labelMedium" style={{ color: colors.onError }}>
            Delete
          </Text>
        </View>
      )}
    >
      {row}
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: screenPadding,
    paddingVertical: spacing.sm + 2,
    minHeight: 60,
  },
  text: { flex: 1, gap: 2 },
  action: {
    width: ACTION_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
});
