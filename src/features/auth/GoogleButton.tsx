import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Divider, Text } from 'react-native-paper';

import { radius, spacing, useAppTheme } from '@/theme';

import { isGoogleSignInAvailable, signInWithGoogle } from './authService';

type Props = {
  onError: (message: string) => void;
  /** Colors for use on the dark brand background (Welcome). */
  onBrand?: { text: string; border: string };
  /** Draw an "or" divider above the button (only when the button is shown). */
  withDivider?: boolean;
};

/** "Continue with Google": rendered only when Google sign-in is enabled in Supabase. */
export function GoogleButton({ onError, onBrand, withDivider = false }: Props) {
  const { colors } = useAppTheme();
  const [available, setAvailable] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let mounted = true;
    void isGoogleSignInAvailable().then((ok) => mounted && setAvailable(ok));
    return () => {
      mounted = false;
    };
  }, []);

  if (!available) return null;
  const button = (
    <Button
      mode="outlined"
      icon={({ size, color }) => <MaterialCommunityIcons name="google" size={size} color={color} />}
      loading={busy}
      disabled={busy}
      textColor={onBrand?.text}
      style={[styles.button, onBrand && { borderColor: onBrand.border }]}
      contentStyle={styles.content}
      labelStyle={styles.label}
      onPress={async () => {
        setBusy(true);
        const result = await signInWithGoogle();
        setBusy(false);
        // Success: the auth gate moves on. Closing the browser is not an error.
        if (!result.ok && !('cancelled' in result)) onError(result.message);
      }}
    >
      Continue with Google
    </Button>
  );
  if (!withDivider) return button;
  return (
    <>
      <View style={styles.or}>
        <Divider style={styles.flex} />
        <Text variant="labelMedium" style={{ color: colors.onSurfaceVariant }}>
          or
        </Text>
        <Divider style={styles.flex} />
      </View>
      {button}
    </>
  );
}

const styles = StyleSheet.create({
  button: { borderRadius: radius.card },
  content: { height: 52 },
  label: { fontSize: 16, letterSpacing: 0.2 },
  or: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
});
