import { Image, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { spacing, useAppTheme } from '@/theme';

/** The one-line promise, used on Welcome, About and store listings. */
export const TAGLINE = 'Make every rupee and every hour count.';

type Props = {
  /** Logo tile size in dp. */
  size?: number;
  /** Show "Worthly" next to the tile. */
  withWordmark?: boolean;
};

/** Worthly logo tile (rising W ending in a gold coin), optionally with the wordmark. */
export function BrandMark({ size = 40, withWordmark = false }: Props) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.row} accessibilityRole="image" accessibilityLabel="Worthly">
      <Image
        source={require('../../assets/images/logo.png')}
        style={{ width: size, height: size }}
        resizeMode="contain"
      />
      {withWordmark ? (
        <Text
          variant="headlineSmall"
          style={[
            styles.wordmark,
            { fontSize: size * 0.6, lineHeight: size * 0.8, color: colors.onSurface },
          ]}
        >
          Worthly
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  wordmark: { letterSpacing: -0.6 },
});
