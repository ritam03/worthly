import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TAGLINE } from '@/components/BrandMark';
import { radius, screenPadding, spacing, useAppTheme } from '@/theme';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

const promises: { icon: IconName; text: string }[] = [
  { icon: 'lightning-bolt-outline', text: 'Log a spend or an hour in three taps' },
  { icon: 'wifi-off', text: 'Works offline. Syncs when you are back online' },
  { icon: 'shield-check-outline', text: 'Private by design. Only you can see your data' },
];

/** Brand-first welcome. The sign-in buttons are wired up in Slice 3. */
export default function WelcomeScreen() {
  const { colors } = useAppTheme();
  const onBrand = colors.onBrand;
  const muted = 'rgba(236, 253, 245, 0.72)';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.brand }]}>
      <View style={styles.hero}>
        <Image source={require('../../../assets/images/logo.png')} style={styles.logo} />
        <Text variant="displaySmall" style={{ color: onBrand }} accessibilityRole="header">
          Worthly
        </Text>
        <Text variant="titleMedium" style={[styles.tagline, { color: muted }]}>
          {TAGLINE}
        </Text>
      </View>

      <View style={styles.promises}>
        {promises.map((p) => (
          <View key={p.text} style={styles.promise}>
            <MaterialCommunityIcons name={p.icon} size={22} color={colors.gold} />
            <Text variant="bodyLarge" style={{ color: onBrand, flex: 1 }}>
              {p.text}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.actions}>
        <Button
          mode="contained"
          disabled
          buttonColor={onBrand}
          textColor={colors.brand}
          contentStyle={styles.buttonContent}
          style={styles.button}
        >
          Get started
        </Button>
        <Text variant="bodySmall" style={[styles.note, { color: muted }]}>
          Sign-in arrives in the next update.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: screenPadding + spacing.sm },
  hero: { flex: 1, justifyContent: 'center', alignItems: 'flex-start', gap: spacing.sm },
  logo: { width: 72, height: 72, marginBottom: spacing.lg },
  tagline: { maxWidth: 300 },
  promises: { gap: spacing.lg, marginBottom: spacing.xxl },
  promise: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  actions: { gap: spacing.md, paddingBottom: spacing.xl },
  button: { borderRadius: radius.card },
  buttonContent: { height: 52 },
  note: { textAlign: 'center' },
});
