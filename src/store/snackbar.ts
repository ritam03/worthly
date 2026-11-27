import { create } from 'zustand';

export type SnackbarMessage = {
  /** "Saved ₹120 · Food" (UX_FLOWS principle 6). */
  text: string;
  /** Usually "Undo". */
  actionLabel?: string;
  onAction?: () => void;
};

type SnackbarState = {
  current: (SnackbarMessage & { key: number }) | null;
  show: (message: SnackbarMessage) => void;
  hide: () => void;
};

let nextKey = 1;

/**
 * One app-wide snackbar, shown by <AppSnackbar /> in the root layout. Living outside any screen
 * lets "Saved" and "Undo" stay visible after the add sheet closes.
 */
export const useSnackbar = create<SnackbarState>((set) => ({
  current: null,
  show: (message) => set({ current: { ...message, key: nextKey++ } }),
  hide: () => set({ current: null }),
}));

export const showSnackbar = (message: SnackbarMessage) => useSnackbar.getState().show(message);
