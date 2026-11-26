/** Spacing scale (UX_FLOWS.md section 3): 4, 8, 12, 16, 24, 32. */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

/** Side padding for every screen. */
export const screenPadding = spacing.lg;

export const radius = {
  card: 12,
  fab: 24,
} as const;

/** Minimum tap target size in dp. */
export const minTapTarget = 48;
