import { create } from 'zustand';

/**
 * Who is using the app. `loading` until the stored session has been read (the splash stays up).
 * The session itself lives in Supabase's storage; this is the UI's view of it.
 */
export type AuthStatus = 'loading' | 'signed-out' | 'signed-in';

export type AuthState = {
  status: AuthStatus;
  userId: string | null;
  email: string | null;
  displayName: string | null;
  /** Local-only mode: no Supabase config in this build (dev without `.env`). */
  localOnly: boolean;
  set: (patch: Partial<Omit<AuthState, 'set'>>) => void;
};

export const useAuth = create<AuthState>((set) => ({
  status: 'loading',
  userId: null,
  email: null,
  displayName: null,
  localOnly: false,
  set: (patch) => set(patch),
}));
