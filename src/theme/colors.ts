/**
 * Worthly color tokens (UX_FLOWS.md section 3, refined for contrast, see PROGRESS.md).
 *
 * Every Material 3 role is set explicitly. Paper's defaults are purple, so any role left out
 * would leak an off-brand color into components such as SegmentedButtons or Chips.
 *
 * Light: emerald-700 primary (white text ≈ 5.5:1), indigo-600 secondary (≈ 6.3:1), gold tertiary
 * for premium accents. Dark: same hues, lighter, on deep slate.
 */
export const lightColors = {
  primary: '#047857',
  onPrimary: '#FFFFFF',
  primaryContainer: '#D1FAE5',
  onPrimaryContainer: '#022C22',
  secondary: '#4F46E5',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#E0E7FF',
  onSecondaryContainer: '#1E1B4B',
  tertiary: '#A16207',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#FEF3C7',
  onTertiaryContainer: '#451A03',
  error: '#DC2626',
  onError: '#FFFFFF',
  errorContainer: '#FEE2E2',
  onErrorContainer: '#7F1D1D',
  warning: '#F59E0B',
  onWarning: '#0F172A',
  success: '#16A34A',
  onSuccess: '#FFFFFF',
  background: '#F8FAFC',
  onBackground: '#0F172A',
  surface: '#FFFFFF',
  onSurface: '#0F172A',
  surfaceVariant: '#F1F5F9',
  onSurfaceVariant: '#475569',
  outline: '#CBD5E1',
  outlineVariant: '#E2E8F0',
  inverseSurface: '#0F172A',
  inverseOnSurface: '#F1F5F9',
  inversePrimary: '#6EE7B7',
  /** Brand: deep emerald used by the icon, splash and hero surfaces. */
  brand: '#022C22',
  onBrand: '#ECFDF5',
  /** Brand: the gold "coin" accent from the logo. */
  gold: '#E0A82E',
} as const;

export type ColorTokens = { [K in keyof typeof lightColors]: string };

export const darkColors: ColorTokens = {
  primary: '#34D399',
  onPrimary: '#022C22',
  primaryContainer: '#065F46',
  onPrimaryContainer: '#D1FAE5',
  secondary: '#A5B4FC',
  onSecondary: '#1E1B4B',
  secondaryContainer: '#3730A3',
  onSecondaryContainer: '#E0E7FF',
  tertiary: '#FCD34D',
  onTertiary: '#451A03',
  tertiaryContainer: '#78350F',
  onTertiaryContainer: '#FEF3C7',
  error: '#F87171',
  onError: '#450A0A',
  errorContainer: '#7F1D1D',
  onErrorContainer: '#FEE2E2',
  warning: '#FBBF24',
  onWarning: '#0F172A',
  success: '#4ADE80',
  onSuccess: '#052E16',
  background: '#0B1120',
  onBackground: '#F1F5F9',
  surface: '#131C2E',
  onSurface: '#F1F5F9',
  surfaceVariant: '#1E293B',
  onSurfaceVariant: '#94A3B8',
  outline: '#475569',
  outlineVariant: '#263244',
  inverseSurface: '#F1F5F9',
  inverseOnSurface: '#0F172A',
  inversePrimary: '#047857',
  brand: '#022C22',
  onBrand: '#ECFDF5',
  gold: '#F2C14E',
};
