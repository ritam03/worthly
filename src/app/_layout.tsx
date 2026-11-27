import { useFonts } from 'expo-font';
import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/EmptyState';
import { useDatabaseMigrations } from '@/db/client';
import { startSyncService } from '@/features/sync-status/syncService';
import { fontAssets, navDarkTheme, navLightTheme, paperDarkTheme, paperLightTheme } from '@/theme';

// Keep the splash screen up until fonts and the database are ready, so nothing flashes.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const isDark = useColorScheme() === 'dark';
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const migrations = useDatabaseMigrations();
  // On a font error we still continue: the app falls back to the system font.
  const fontsReady = fontsLoaded || fontError !== null;
  const dbReady = migrations.success;
  const ready = fontsReady && (dbReady || migrations.error !== undefined);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  useEffect(() => {
    if (dbReady) startSyncService();
  }, [dbReady]);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <PaperProvider theme={isDark ? paperDarkTheme : paperLightTheme}>
        <ThemeProvider value={isDark ? navDarkTheme : navLightTheme}>
          {/* 'auto' picks dark icons on a light theme and light icons on a dark theme */}
          <StatusBar style="auto" />
          {dbReady ? (
            <Stack screenOptions={{ headerShadowVisible: false }}>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen
                name="add/money"
                options={{ presentation: 'modal', title: 'New entry' }}
              />
              <Stack.Screen
                name="add/time"
                options={{ presentation: 'modal', title: 'New entry' }}
              />
              <Stack.Screen name="(auth)/welcome" options={{ headerShown: false }} />
            </Stack>
          ) : (
            <EmptyState
              tone="brand"
              icon="database-alert-outline"
              title="We couldn't open your data"
              message="Your entries are safe on this phone. Please close Worthly and open it again. If this keeps happening, reinstalling the latest version will fix it."
            />
          )}
        </ThemeProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
