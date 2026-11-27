import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandMark } from '@/components/BrandMark';
import { FormMessage } from '@/components/FormMessage';
import { PrimaryButton } from '@/components/PrimaryButton';
import { signOut } from '@/features/auth/authService';
import { syncNow } from '@/features/sync-status/syncService';
import { useAuth } from '@/store/auth';
import { useSyncStatus } from '@/store/syncStatus';
import { screenPadding, spacing, useAppTheme } from '@/theme';

/**
 * First sign-in on this phone: download everything before showing Home (PRD D9,
 * SYNC_AND_SECURITY §7). The auth gate leaves this screen as soon as the first sync succeeds.
 */
export default function SetupScreen() {
  const { colors } = useAppTheme();
  const name = useAuth((s) => s.displayName);
  const { badge, lastError } = useSyncStatus();
  const [retrying, setRetrying] = useState(false);
  const failed = badge !== 'syncing' && (lastError !== null || badge === 'offline');

  useEffect(() => {
    void syncNow();
  }, []);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.center}>
        <BrandMark size={64} />
        <Text variant="headlineSmall" style={styles.text} accessibilityRole="header">
          {name ? `Welcome, ${name.split(' ')[0]}` : 'Welcome to Worthly'}
        </Text>
        <Text variant="bodyLarge" style={[styles.text, { color: colors.onSurfaceVariant }]}>
          {failed
            ? 'We could not reach the cloud to set up your data.'
            : 'Setting up your data. This only happens once on each phone.'}
        </Text>
        {failed ? null : (
          <ActivityIndicator size="large" color={colors.primary} style={styles.spinner} />
        )}
      </View>
      {failed ? (
        <View style={styles.actions}>
          <FormMessage
            message={
              badge === 'offline'
                ? "You're offline. Connect to the internet to finish setting up."
                : 'Something went wrong while downloading. Your account is safe.'
            }
          />
          <PrimaryButton
            loading={retrying}
            disabled={retrying}
            onPress={async () => {
              setRetrying(true);
              await syncNow();
              setRetrying(false);
            }}
          >
            Try again
          </PrimaryButton>
          <PrimaryButton variant="text" onPress={() => void signOut()}>
            Sign out
          </PrimaryButton>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: screenPadding + spacing.sm },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  text: { textAlign: 'center', maxWidth: 320 },
  spinner: { marginTop: spacing.lg },
  actions: { gap: spacing.md, paddingBottom: spacing.lg },
});
