import { Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { navDarkTheme, navLightTheme, paperDarkTheme, paperLightTheme } from '@/theme';

export default function RootLayout() {
  const isDark = useColorScheme() === 'dark';

  return (
    <SafeAreaProvider>
      <PaperProvider theme={isDark ? paperDarkTheme : paperLightTheme}>
        <ThemeProvider value={isDark ? navDarkTheme : navLightTheme}>
          {/* 'auto' picks dark icons on a light theme and light icons on a dark theme */}
          <StatusBar style="auto" />
          <Stack>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="add/money" options={{ presentation: 'modal', title: 'Add' }} />
            <Stack.Screen name="add/time" options={{ presentation: 'modal', title: 'Add' }} />
            <Stack.Screen name="(auth)/welcome" options={{ title: 'Welcome' }} />
          </Stack>
        </ThemeProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
