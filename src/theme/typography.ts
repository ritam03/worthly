import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import type { TextStyle } from 'react-native';
import { configureFonts } from 'react-native-paper';

/**
 * Inter, loaded at startup with `useFonts` (works in Expo Go; the expo-font config plugin
 * does not). Each weight is its own family, so styles pick a family instead of a fontWeight
 * (Android would otherwise fake the weight).
 */
export const fontAssets = { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold };

export const fontFamily = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

type Variant = { fontFamily: string; fontSize: number; lineHeight: number; letterSpacing: number };
const v = (family: string, fontSize: number, lineHeight: number, letterSpacing = 0): Variant => ({
  fontFamily: family,
  fontSize,
  lineHeight,
  letterSpacing,
});

/** Material 3 type scale in Inter. Big text is tightened slightly, which reads as more refined. */
export const paperFonts = configureFonts({
  config: {
    displayLarge: { ...v(fontFamily.bold, 57, 64, -1.2), fontWeight: 'normal' },
    displayMedium: { ...v(fontFamily.bold, 45, 52, -0.9), fontWeight: 'normal' },
    displaySmall: { ...v(fontFamily.bold, 36, 44, -0.6), fontWeight: 'normal' },
    headlineLarge: { ...v(fontFamily.semibold, 32, 40, -0.5), fontWeight: 'normal' },
    headlineMedium: { ...v(fontFamily.semibold, 28, 36, -0.4), fontWeight: 'normal' },
    headlineSmall: { ...v(fontFamily.semibold, 24, 32, -0.3), fontWeight: 'normal' },
    titleLarge: { ...v(fontFamily.semibold, 22, 28, -0.2), fontWeight: 'normal' },
    titleMedium: { ...v(fontFamily.semibold, 16, 24, 0), fontWeight: 'normal' },
    titleSmall: { ...v(fontFamily.medium, 14, 20, 0.1), fontWeight: 'normal' },
    labelLarge: { ...v(fontFamily.medium, 14, 20, 0.1), fontWeight: 'normal' },
    labelMedium: { ...v(fontFamily.medium, 12, 16, 0.4), fontWeight: 'normal' },
    labelSmall: { ...v(fontFamily.medium, 11, 16, 0.5), fontWeight: 'normal' },
    bodyLarge: { ...v(fontFamily.regular, 16, 24, 0.1), fontWeight: 'normal' },
    bodyMedium: { ...v(fontFamily.regular, 14, 20, 0.15), fontWeight: 'normal' },
    bodySmall: { ...v(fontFamily.regular, 12, 16, 0.3), fontWeight: 'normal' },
  },
});

/** Amounts and durations: tabular figures so columns of numbers line up. */
export const amountStyle: TextStyle = {
  fontFamily: fontFamily.semibold,
  fontVariant: ['tabular-nums'],
  letterSpacing: -0.3,
};
