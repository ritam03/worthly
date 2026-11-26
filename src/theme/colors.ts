/**
 * Worthly color tokens (UX_FLOWS.md section 3).
 * Light values come straight from the design system. Dark values use the same
 * hues, slightly lighter and less saturated so they read well on a dark background.
 */
export const lightColors = {
  primary: '#059669', // emerald: money, primary buttons
  secondary: '#6366F1', // indigo: time features
  warning: '#F59E0B', // budget at 90%
  danger: '#DC2626', // budget exceeded, destructive actions
  success: '#16A34A', // synced, saved
  surface: '#FFFFFF',
  background: '#F8FAFC',
  onSurface: '#0F172A',
} as const;

export const darkColors = {
  primary: '#34D399',
  secondary: '#818CF8',
  warning: '#FBBF24',
  danger: '#F87171',
  success: '#4ADE80',
  surface: '#1E293B',
  background: '#0F172A',
  onSurface: '#F1F5F9',
} as const;

export type ColorTokens = { [K in keyof typeof lightColors]: string };
