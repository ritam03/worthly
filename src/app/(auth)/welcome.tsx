import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TAGLINE } from '@/components/BrandMark';
import { GoogleButton } from '@/features/auth/GoogleButton';
import { useAuth } from '@/store/auth';
import { radius, screenPadding, spacing, useAppTheme } from '@/theme';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

const promises: { icon: IconName; text: string }[] = [
  { icon: 'lightning-bolt-outline', text: 'Log a spend or an hour in three taps' },
  { icon: 'wifi-off', text: 'Works offline. Syncs when you are back online' },
  { icon: 'shield-check-outline', text: 'Private by design. Only you can see your data' },
];

/** Brand-first welcome: the first screen a signed-out user sees. */
export default function WelcomeScreen() {
  const { colors } = useAppTheme();
  const localOnly = useAuth((s) => s.localOnly);
  const [googleError, setGoogleError] = useState<string | null>(null);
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
        <GoogleButton
          onError={setGoogleError}
          onBrand={{ text: onBrand, border: 'rgba(236, 253, 245, 0.35)' }}
        />
        {googleError ? (
          <Text variant="bodySmall" style={[styles.note, { color: colors.gold }]}>
            {googleError}
          </Text>
        ) : null}
        <Button
          mode="contained"
          buttonColor={onBrand}
          textColor={colors.brand}
          contentStyle={styles.buttonContent}
          labelStyle={styles.label}
          style={styles.button}
          onPress={() => router.push('/sign-up')}
        >
          Create your account
        </Button>
        <Button
          mode="outlined"
          textColor={onBrand}
          contentStyle={styles.buttonContent}
          labelStyle={styles.label}
          style={[styles.button, { borderColor: 'rgba(236, 253, 245, 0.35)' }]}
          onPress={() => router.push('/sign-in')}
        >
          I already have an account
        </Button>
        {localOnly ? (
          <Text variant="bodySmall" style={[styles.note, { color: muted }]}>
            Cloud sign-in is not configured in this build (.env missing).
          </Text>
        ) : null}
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
  label: { fontSize: 16, letterSpacing: 0.2 },
  note: { textAlign: 'center' },
});
