import 'expo-sqlite/localStorage/install';

import { Appearance, Platform } from 'react-native';
import { create } from 'zustand';

export type ThemePreference = 'system' | 'light' | 'dark';

const KEY = 'worthly.theme';

function readStored(): ThemePreference {
  try {
    const value = localStorage.getItem(KEY);
    return value === 'light' || value === 'dark' ? value : 'system';
  } catch {
    return 'system';
  }
}

/** Overrides the app's color scheme; 'unspecified' follows the phone (PRD 5.8 default). */
function apply(preference: ThemePreference) {
  // Only on the phone: build tools load this file on the web/server side too, where
  // setColorScheme does not exist (it broke the first EAS build at import time)
  if (Platform.OS === 'web' || typeof Appearance.setColorScheme !== 'function') return;
  Appearance.setColorScheme(preference === 'system' ? 'unspecified' : preference);
}

/**
 * Theme: System (default), Light or Dark (UX_FLOWS 4.8). A device preference kept in
 * expo-sqlite's localStorage, not synced. Applied through Appearance, so useColorScheme(),
 * the status bar and native dialogs all follow it.
 */
export const useThemePreference = create<{
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
}>((set) => ({
  preference: readStored(),
  setPreference: (preference) => {
    try {
      localStorage.setItem(KEY, preference);
    } catch {
      // Not saved for next launch; still applied now
    }
    apply(preference);
    set({ preference });
  },
}));

/** Applies the saved preference at startup (before the first screen draws). */
export function applyStoredTheme() {
  apply(useThemePreference.getState().preference);
}
