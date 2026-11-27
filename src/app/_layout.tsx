import { useFonts } from 'expo-font';
import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { fontAssets, navDarkTheme, navLightTheme, paperDarkTheme, paperLightTheme } from '@/theme';

// Keep the splash screen up until Inter has loaded, so text never flashes in the system font.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const isDark = useColorScheme() === 'dark';
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const ready = fontsLoaded || fontError !== null;

  useEffect(() => {
    // On a font error we still continue: the app falls back to the system font.
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <PaperProvider theme={isDark ? paperDarkTheme : paperLightTheme}>
        <ThemeProvider value={isDark ? navDarkTheme : navLightTheme}>
          {/* 'auto' picks dark icons on a light theme and light icons on a dark theme */}
          <StatusBar style="auto" />
          <Stack screenOptions={{ headerShadowVisible: false }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen
              name="add/money"
              options={{ presentation: 'modal', title: 'New entry' }}
            />
            <Stack.Screen name="add/time" options={{ presentation: 'modal', title: 'New entry' }} />
            <Stack.Screen name="(auth)/welcome" options={{ headerShown: false }} />
          </Stack>
        </ThemeProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
