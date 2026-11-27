import 'expo-sqlite/localStorage/install';

import { create } from 'zustand';

export type AddMode = 'money' | 'time';

const KEY = 'worthly.lastAddMode';

function readStored(): AddMode {
  try {
    return localStorage.getItem(KEY) === 'time' ? 'time' : 'money';
  } catch {
    return 'money';
  }
}

/**
 * The tab the add sheet opened on last (Money or Time), so + opens it again (PROGRESS open
 * question 4). A device preference: kept in expo-sqlite's localStorage, never synced.
 */
export const useAddMode = create<{ mode: AddMode; setMode: (mode: AddMode) => void }>((set) => ({
  mode: readStored(),
  setMode: (mode) => {
    try {
      localStorage.setItem(KEY, mode);
    } catch {
      // Not saved for next launch; still remembered for this session
    }
    set({ mode });
  },
}));

/** Route of the add sheet for a mode. */
export const addRoute = (mode: AddMode) => (mode === 'time' ? '/add/time' : '/add/money');
