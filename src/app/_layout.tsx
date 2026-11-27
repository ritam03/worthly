import { useFonts } from 'expo-font';
import { Stack, ThemeProvider, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppSnackbar } from '@/components/AppSnackbar';
import { CrashScreen } from '@/components/CrashScreen';
import { EmptyState } from '@/components/EmptyState';
import { useDatabaseMigrations } from '@/db/client';
import { startAuthListener } from '@/features/auth/authService';
import { useOnboardingDone } from '@/features/settings/settingsActions';
import { startSyncService, syncNow } from '@/features/sync-status/syncService';
import { useAuth } from '@/store/auth';
import { useSyncStatus } from '@/store/syncStatus';
import { applyStoredTheme } from '@/store/themePreference';
import { fontAssets, navDarkTheme, navLightTheme, paperDarkTheme, paperLightTheme } from '@/theme';

// Keep the splash screen up until fonts, the database and the session are ready.
SplashScreen.preventAutoHideAsync();
// System, Light or Dark, as chosen in Settings
applyStoredTheme();

/** A crash in any screen below shows a calm retry screen instead of a raw error. */
export function ErrorBoundary(props: ErrorBoundaryProps) {
  return <CrashScreen {...props} />;
}

export default function RootLayout() {
  const isDark = useColorScheme() === 'dark';
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const migrations = useDatabaseMigrations();
  const authStatus = useAuth((s) => s.status);
  const initialSyncDone = useSyncStatus((s) => s.initialSyncDone);

  // On a font error we still continue: the app falls back to the system font.
  const fontsReady = fontsLoaded || fontError !== null;
  const dbReady = migrations.success;
  const dbFailed = migrations.error !== undefined;
  const ready = fontsReady && ((dbReady && authStatus !== 'loading') || dbFailed);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  useEffect(() => {
    if (!dbReady) return;
    startSyncService();
    // The first download starts the moment a user signs in.
    startAuthListener(() => void syncNow());
  }, [dbReady]);

  const signedIn = authStatus === 'signed-in';
  const appReady = signedIn && initialSyncDone;
  // Hooks run every render: this one reads nothing until the database and the user are ready
  const onboarded = useOnboardingDone(dbReady && appReady);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <PaperProvider theme={isDark ? paperDarkTheme : paperLightTheme}>
          <ThemeProvider value={isDark ? navDarkTheme : navLightTheme}>
            {/* 'auto' picks dark icons on a light theme and light icons on a dark theme */}
            <StatusBar style="auto" />
            {dbReady ? (
              // Auth gate: each group only exists while its guard is true; Expo Router
              // redirects automatically when the user signs in or out.
              <Stack screenOptions={{ headerShadowVisible: false }}>
                {/* First time on the account: three skippable steps (UX_FLOWS 4.10) */}
                <Stack.Protected guard={appReady && !onboarded}>
                  <Stack.Screen name="(onboarding)" options={{ headerShown: false }} />
                </Stack.Protected>
                <Stack.Protected guard={appReady && onboarded}>
                  <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                  <Stack.Screen
                    name="add/money"
                    options={{ presentation: 'modal', title: 'New entry' }}
                  />
                  <Stack.Screen
                    name="add/time"
                    options={{ presentation: 'modal', title: 'New entry' }}
                  />
                  <Stack.Screen
                    name="expense/[id]"
                    options={{ presentation: 'modal', title: 'Edit expense' }}
                  />
                  <Stack.Screen
                    name="time-entry/[id]"
                    options={{ presentation: 'modal', title: 'Edit time entry' }}
                  />
                  <Stack.Screen name="settings/categories" options={{ title: 'Categories' }} />
                  <Stack.Screen name="settings/budgets" options={{ title: 'Budgets' }} />
                  <Stack.Screen name="settings/privacy" options={{ title: 'Privacy policy' }} />
                </Stack.Protected>
                {/* The category editor serves both Settings and onboarding step 2 */}
                <Stack.Protected guard={appReady}>
                  <Stack.Screen name="settings/category/[id]" options={{ title: 'Category' }} />
                </Stack.Protected>
                <Stack.Protected guard={signedIn && !initialSyncDone}>
                  <Stack.Screen name="setup" options={{ headerShown: false }} />
                </Stack.Protected>
                <Stack.Protected guard={!signedIn}>
                  <Stack.Screen name="(auth)" options={{ headerShown: false }} />
                </Stack.Protected>
                {/* Google sign-in redirect target: reachable in every state */}
                <Stack.Screen name="auth-callback" options={{ headerShown: false }} />
              </Stack>
            ) : (
              <EmptyState
                tone="brand"
                icon="database-alert-outline"
                title="We couldn't open your data"
                message="Your entries are safe on this phone. Please close Worthly and open it again. If this keeps happening, reinstalling the latest version will fix it."
              />
            )}
            {/* App-wide "Saved ₹120 · Food" / Undo, above every screen */}
            <AppSnackbar />
          </ThemeProvider>
        </PaperProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
