import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, StyleSheet, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { Text } from 'react-native-paper';

import { CategoryIcon } from '@/components/CategoryIcon';
import type { Category, Expense } from '@/db/schema';
import { formatInr } from '@/domain/money';
import { amountStyle, screenPadding, spacing, useAppTheme } from '@/theme';

import { UNKNOWN_CATEGORY } from './expenseActions';

type Props = {
  expense: Expense;
  category: Pick<Category, 'name' | 'icon' | 'color'> | undefined;
  onPress: () => void;
  /** Swipe left (or the screen-reader "Delete" action). Omit for a row that cannot be swiped. */
  onDelete?: () => void;
};

const ACTION_WIDTH = 96;

/** One expense: category tile, note or category name, amount. Swipe left to delete (UX 4.3). */
export function ExpenseRow({ expense, category, onPress, onDelete }: Props) {
  const { colors } = useAppTheme();
  const cat = category ?? UNKNOWN_CATEGORY;
  const title = expense.note || cat.name;

  const row = (
    <Pressable
      onPress={onPress}
      android_ripple={{ color: colors.surfaceVariant }}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${formatInr(expense.amountPaise)}${expense.note ? `, ${cat.name}` : ''}`}
      accessibilityHint="Opens the expense to edit"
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
        {expense.note ? (
          <Text variant="bodySmall" numberOfLines={1} style={{ color: colors.onSurfaceVariant }}>
            {cat.name}
          </Text>
        ) : null}
      </View>
      <Text variant="titleMedium" style={amountStyle}>
        {formatInr(expense.amountPaise)}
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
