import { Pressable, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';

import { radius, spacing, useAppTheme } from '@/theme';
import { tint } from '@/theme/categories';

import { CategoryIcon } from './CategoryIcon';

type Props = {
  category: { name: string; icon: string; color: string };
  selected: boolean;
  onPress: () => void;
};

/** A category choice in the add sheet: its icon tile and name, tinted when selected. */
export function CategoryPill({ category, selected, onPress }: Props) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={category.name}
      style={[
        styles.pill,
        {
          backgroundColor: selected ? tint(category.color, 0.14) : colors.surface,
          borderColor: selected ? category.color : colors.outlineVariant,
          borderWidth: selected ? 1.5 : StyleSheet.hairlineWidth,
        },
      ]}
    >
      <CategoryIcon icon={category.icon} color={category.color} size={30} />
      <Text variant="labelLarge" numberOfLines={1} style={{ color: colors.onSurface }}>
        {category.name}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 48,
    paddingLeft: spacing.sm,
    paddingRight: spacing.lg,
    borderRadius: radius.fab,
  },
});
