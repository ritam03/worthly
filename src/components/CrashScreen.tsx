import type { ErrorBoundaryProps } from 'expo-router';
import { useColorScheme } from 'react-native';
import { PaperProvider } from 'react-native-paper';

import { paperDarkTheme, paperLightTheme } from '@/theme';

import { EmptyState } from './EmptyState';

/**
 * Shown when a screen crashes (Expo Router ErrorBoundary): a calm message and a retry, never a
 * raw error (UX_FLOWS §5). Data is safe: entries are already saved in the phone's database.
 * Brings its own theme provider, since the crash may have happened above the app's providers.
 */
export function CrashScreen({ retry }: ErrorBoundaryProps) {
  const dark = useColorScheme() === 'dark';
  return (
    <PaperProvider theme={dark ? paperDarkTheme : paperLightTheme}>
      <EmptyState
        tone="brand"
        icon="lifebuoy"
        title="Something went wrong here"
        message="Your entries are safe on this phone. Try again, and if it keeps happening, close and reopen Worthly."
        actionLabel="Try again"
        onAction={() => void retry()}
      />
    </PaperProvider>
  );
}
