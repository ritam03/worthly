import { DarkTheme as NavDarkTheme, DefaultTheme as NavLightTheme } from 'expo-router';
import { MD3DarkTheme, MD3LightTheme, useTheme, type MD3Theme } from 'react-native-paper';

import { darkColors, lightColors, type ColorTokens } from './colors';
import { fontFamily, paperFonts } from './typography';

export * from './colors';
export * from './spacing';
export * from './typography';

/** Paper theme plus Worthly's extra colors (Paper has no warning/success/brand slots). */
export type AppTheme = MD3Theme & {
  colors: MD3Theme['colors'] & {
    warning: string;
    onWarning: string;
    success: string;
    onSuccess: string;
    brand: string;
    onBrand: string;
    gold: string;
  };
};

function buildPaperTheme(base: MD3Theme, c: ColorTokens, dark: boolean): AppTheme {
  return {
    ...base,
    dark,
    roundness: 4, // Paper multiplies this: buttons and cards get soft 12–16dp corners
    fonts: paperFonts,
    colors: {
      ...base.colors,
      ...c,
      // Material 3 tints raised surfaces; we use quiet, brand-tinted steps instead of purple.
      elevation: dark
        ? {
            level0: 'transparent',
            level1: '#162033',
            level2: '#1A2539',
            level3: '#1E2A3F',
            level4: '#202C42',
            level5: '#233046',
          }
        : {
            level0: 'transparent',
            level1: '#FFFFFF',
            level2: '#F6FAF8',
            level3: '#F1F7F4',
            level4: '#EEF6F2',
            level5: '#EAF4EF',
          },
    },
  };
}

export const paperLightTheme = buildPaperTheme(MD3LightTheme, lightColors, false);
export const paperDarkTheme = buildPaperTheme(MD3DarkTheme, darkColors, true);

/** Navigation theme (headers, tab bar, screen background) built from the Paper theme. */
function buildNavTheme(base: typeof NavLightTheme, t: AppTheme): typeof NavLightTheme {
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: t.colors.primary,
      background: t.colors.background,
      card: t.colors.surface,
      text: t.colors.onSurface,
      border: t.colors.outlineVariant,
      notification: t.colors.error,
    },
    fonts: {
      regular: { fontFamily: fontFamily.regular, fontWeight: 'normal' },
      medium: { fontFamily: fontFamily.medium, fontWeight: 'normal' },
      bold: { fontFamily: fontFamily.semibold, fontWeight: 'normal' },
      heavy: { fontFamily: fontFamily.bold, fontWeight: 'normal' },
    },
  };
}

export const navLightTheme = buildNavTheme(NavLightTheme, paperLightTheme);
export const navDarkTheme = buildNavTheme(NavDarkTheme, paperDarkTheme);

/** Typed version of Paper's useTheme, so `theme.colors.warning` is known to TypeScript. */
export const useAppTheme = () => useTheme<AppTheme>();
