import type MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

/** Curated icons, stored by name in categories.icon (ARCHITECTURE §4). Grouped for scanning. */
export const CATEGORY_ICONS: IconName[] = [
  // home and bills
  'home',
  'home-city',
  'lightning-bolt',
  'water',
  'wifi',
  'cellphone',
  'credit-card',
  'bank',
  // food
  'food',
  'coffee',
  'silverware-fork-knife',
  'pizza',
  'cart',
  'chef-hat',
  // travel
  'bus',
  'train-car',
  'car',
  'motorbike',
  'airplane',
  'gas-station',
  // life
  'shopping',
  'tshirt-crew',
  'gift',
  'heart-pulse',
  'pill',
  'dumbbell',
  'run',
  'paw',
  // fun and learning
  'glass-cocktail',
  'movie-open',
  'gamepad-variant',
  'music',
  'school',
  'book-open-variant',
  'laptop',
  'briefcase',
  'palette',
  'camera',
  // time
  'power-sleep',
  'share-variant',
  'account-group',
  'meditation',
  'broom',
  'baby-face-outline',
  'tag',
  'dots-horizontal',
];

/** Category colors: saturated mid tones that read on light and dark backgrounds. */
export const CATEGORY_COLORS = [
  '#059669',
  '#14B8A6',
  '#0EA5E9',
  '#3B82F6',
  '#6366F1',
  '#8B5CF6',
  '#A855F7',
  '#EC4899',
  '#F43F5E',
  '#EF4444',
  '#F97316',
  '#F59E0B',
  '#EAB308',
  '#84CC16',
  '#22C55E',
  '#64748B',
] as const;

export const DEFAULT_ICON: IconName = 'tag';
export const DEFAULT_COLOR = '#059669';

/** A translucent version of a hex color for tile backgrounds ("#0EA5E9" → "#0EA5E926"). */
export function tint(hex: string, alpha = 0.15): string {
  const a = Math.round(Math.min(Math.max(alpha, 0), 1) * 255)
    .toString(16)
    .padStart(2, '0');
  return /^#[0-9a-fA-F]{6}$/.test(hex) ? `${hex}${a}` : hex;
}
