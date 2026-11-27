import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import type { BudgetBanner as Banner } from '@/domain/budget';
import { radius, spacing, useAppTheme } from '@/theme';

type Props = {
  banners: Banner[];
  /** Opens the Budgets screen. */
  onPress?: () => void;
};

/**
 * Amber (90%+) and red (100%+) budget banners (PRD US-B2, UX_FLOWS 4.1). Calm: facts and what is
 * left. Each has an icon and words as well as color (UX §7).
 */
export function BudgetBanners({ banners, onPress }: Props) {
  if (banners.length === 0) return null;
  return (
    <View style={styles.list}>
      {banners.map((b) => (
        <BudgetBanner key={`${b.key}:${b.level}`} banner={b} onPress={onPress} />
      ))}
    </View>
  );
}

function BudgetBanner({ banner, onPress }: { banner: Banner; onPress?: () => void }) {
  const { colors } = useAppTheme();
  const exceeded = banner.level === 'exceeded';
  const bg = exceeded ? colors.errorContainer : colors.tertiaryContainer;
  const fg = exceeded ? colors.onErrorContainer : colors.onTertiaryContainer;

  // Slides in once when it first appears (UX §6). The key includes the level, so crossing from
  // amber to red animates again.
  const [appear] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(appear, { toValue: 1, duration: 280, useNativeDriver: true }).start();
  }, [appear]);

  return (
    <Animated.View
      style={{
        opacity: appear,
        transform: [
          { translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) },
        ],
      }}
    >
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        accessibilityRole={onPress ? 'button' : 'alert'}
        accessibilityHint={onPress ? 'Opens budgets' : undefined}
        style={[styles.banner, { backgroundColor: bg }]}
      >
        <MaterialCommunityIcons
          name={exceeded ? 'alert-octagon-outline' : 'alert-outline'}
          size={20}
          color={fg}
        />
        <Text variant="bodyMedium" style={[styles.text, { color: fg }]}>
          {banner.text}
        </Text>
        {onPress ? <MaterialCommunityIcons name="chevron-right" size={20} color={fg} /> : null}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.card,
  },
  text: { flex: 1 },
});
