import { DarkTheme as NavDarkTheme, DefaultTheme as NavLightTheme } from 'expo-router';
import { MD3DarkTheme, MD3LightTheme, useTheme, type MD3Theme } from 'react-native-paper';

import { darkColors, lightColors, type ColorTokens } from './colors';

export * from './colors';
export * from './spacing';

/** Paper theme plus Worthly's extra status colors (Paper has no warning/success slot). */
export type AppTheme = MD3Theme & {
  colors: MD3Theme['colors'] & {
    warning: string;
    onWarning: string;
    success: string;
    onSuccess: string;
  };
};

function buildPaperTheme(base: MD3Theme, c: ColorTokens, dark: boolean): AppTheme {
  const onAccent = dark ? '#0F172A' : '#FFFFFF';
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: c.primary,
      onPrimary: onAccent,
      secondary: c.secondary,
      onSecondary: onAccent,
      error: c.danger,
      onError: onAccent,
      background: c.background,
      onBackground: c.onSurface,
      surface: c.surface,
      onSurface: c.onSurface,
      warning: c.warning,
      onWarning: '#0F172A',
      success: c.success,
      onSuccess: onAccent,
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
  };
}

export const navLightTheme = buildNavTheme(NavLightTheme, paperLightTheme);
export const navDarkTheme = buildNavTheme(NavDarkTheme, paperDarkTheme);

/** Typed version of Paper's useTheme, so `theme.colors.warning` is known to TypeScript. */
export const useAppTheme = () => useTheme<AppTheme>();
