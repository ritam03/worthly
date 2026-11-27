/**
 * The only app code that calls the Supabase Auth API (CLAUDE.md layer rules). Screens call these
 * functions; each returns { ok } or { ok: false, message } with a friendly message.
 */
import type { AuthError, Session, SupabaseClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import { db } from '@/db/client';
import {
  ensureLocalOwner,
  hasCompletedInitialSync,
  wipeLocalData,
} from '@/db/repositories/syncState';
import { authErrorMessage, normalizeEmail } from '@/domain/auth';
import { readEnv } from '@/lib/env';
import { getSupabase } from '@/lib/supabase';
import { resetSyncStatus, whenSyncIdle } from '@/features/sync-status/syncService';
import { useAuth } from '@/store/auth';
import { useSyncStatus } from '@/store/syncStatus';

export type AuthResult = { ok: true } | { ok: false; message: string; code?: string };

const fail = (error: AuthError | Error): AuthResult => {
  const e = error as AuthError;
  return { ok: false, message: authErrorMessage(e), code: e.code };
};

function client(): SupabaseClient {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Supabase is not configured (.env missing)');
  return supabase;
}

/** Runs an auth call and turns thrown network errors into friendly results too. */
async function attempt(fn: () => Promise<{ error: AuthError | null }>): Promise<AuthResult> {
  try {
    const { error } = await fn();
    return error ? fail(error) : { ok: true };
  } catch (error) {
    return fail(error as Error);
  }
}

/** Only confirmed users count as signed in (SYNC §7: no sync before verification). */
function applySession(session: Session | null) {
  const user = session?.user;
  if (!user || !user.email_confirmed_at) {
    useAuth.getState().set({ status: 'signed-out', userId: null, email: null, displayName: null });
    return;
  }
  // Claim this phone for the user BEFORE any screen can create data: if a different account
  // used it before, its local data is wiped now (SYNC_AND_SECURITY §7).
  ensureLocalOwner(db, user.id);
  useSyncStatus.getState().set({ initialSyncDone: hasCompletedInitialSync(db) });
  const meta = user.user_metadata ?? {};
  useAuth.getState().set({
    status: 'signed-in',
    userId: user.id,
    email: user.email ?? null,
    displayName: (meta.display_name ?? meta.full_name ?? meta.name ?? null) as string | null,
  });
}

let started = false;

/**
 * Reads the stored session (works offline: US-A2) and follows every later change.
 * `onSignedIn` lets the sync service start the first download right away.
 */
export function startAuthListener(onSignedIn: () => void): void {
  if (started) return;
  started = true;
  const supabase = getSupabase();
  if (!supabase) {
    useAuth.getState().set({ status: 'signed-out', localOnly: true });
    return;
  }
  supabase.auth
    .getSession()
    .then(({ data }) => applySession(data.session))
    .catch(() => applySession(null));
  supabase.auth.onAuthStateChange((event, session) => {
    // Keep this callback synchronous: Supabase awaits it, and awaiting auth calls here deadlocks.
    const wasSignedIn = useAuth.getState().status === 'signed-in';
    applySession(session);
    if (!wasSignedIn && useAuth.getState().status === 'signed-in') onSignedIn();
    if (event === 'SIGNED_OUT') resetSyncStatus();
  });
}

export function signUp(name: string, email: string, password: string): Promise<AuthResult> {
  return attempt(() =>
    client().auth.signUp({
      email: normalizeEmail(email),
      password,
      options: { data: { display_name: name.trim() } },
    }),
  );
}

/** Confirms a new account with the 6-digit code from the email. Signs the user in. */
export function verifySignUpCode(email: string, code: string): Promise<AuthResult> {
  return attempt(() =>
    client().auth.verifyOtp({ email: normalizeEmail(email), token: code, type: 'signup' }),
  );
}

export function resendSignUpCode(email: string): Promise<AuthResult> {
  return attempt(() => client().auth.resend({ type: 'signup', email: normalizeEmail(email) }));
}

export function signIn(email: string, password: string): Promise<AuthResult> {
  return attempt(() =>
    client().auth.signInWithPassword({ email: normalizeEmail(email), password }),
  );
}

/** Same result whether or not the email has an account (SYNC_AND_SECURITY §11). */
export function sendPasswordResetCode(email: string): Promise<AuthResult> {
  return attempt(() => client().auth.resetPasswordForEmail(normalizeEmail(email)));
}

/** Code from the reset email + new password. Verifying the code signs the user in. */
export async function resetPassword(
  email: string,
  code: string,
  newPassword: string,
): Promise<AuthResult> {
  const verified = await attempt(() =>
    client().auth.verifyOtp({ email: normalizeEmail(email), token: code, type: 'recovery' }),
  );
  if (!verified.ok) return verified;
  return attempt(() => client().auth.updateUser({ password: newPassword }));
}

/**
 * Signs out on this phone and clears its local data, so the next person cannot see it (PRD D9).
 * Works offline: the local session is removed even if the server cannot be reached.
 */
export async function signOut(): Promise<void> {
  try {
    await client().auth.signOut({ scope: 'local' });
  } finally {
    await whenSyncIdle(); // a download still in flight must not refill the wiped tables
    wipeLocalData(db);
    resetSyncStatus();
    applySession(null);
  }
}

/** Deletes the account and all cloud data (Edge Function), then this phone's data (US-A6). */
export async function deleteAccount(): Promise<AuthResult> {
  try {
    const { error } = await client().functions.invoke('delete-account', { method: 'POST' });
    if (error) return { ok: false, message: authErrorMessage(error as AuthError) };
  } catch (error) {
    return fail(error as Error);
  }
  await signOut();
  return { ok: true };
}

/**
 * Where Google sign-in returns to. While developing (app loaded from the Metro dev server, i.e.
 * Expo Go) it must be Expo Go's own exp:// link, because Expo Go cannot open worthly:// links.
 * Expo's createURL picked worthly:// there (it did not detect Expo Go), so the browser could
 * never hand the code back. A real build (APK) uses the app's own scheme.
 */
export function authRedirectUrl(): string {
  const devServerHost = __DEV__ ? Constants.expoConfig?.hostUri : undefined;
  if (devServerHost) return `exp://${devServerHost}/--/auth-callback`;
  return Linking.createURL('auth-callback', { scheme: 'worthly' });
}

let googleAvailable: Promise<boolean> | null = null;

/**
 * Whether "Continue with Google" is switched on in Supabase (public auth settings), so the button
 * only appears when it works. Cached for the app session; false when offline.
 */
export function isGoogleSignInAvailable(): Promise<boolean> {
  if (googleAvailable) return googleAvailable;
  const env = readEnv();
  if (!env) return Promise.resolve(false);
  googleAvailable = fetch(`${env.supabaseUrl}/auth/v1/settings`, {
    headers: { apikey: env.supabasePublishableKey },
  })
    .then((r) => r.json())
    .then((settings: { external?: { google?: boolean } }) => settings.external?.google === true)
    .catch(() => {
      googleAvailable = null; // try again next time
      return false;
    });
  return googleAvailable;
}

/**
 * Google sign-in through the browser (ADR-12): Supabase sends the user to Google, Google sends
 * them back to worthly://auth-callback (exp://.../--/auth-callback in Expo Go) with a one-time
 * code, and the app exchanges it for a session (PKCE). A new Google user gets an account; an
 * existing email is linked (Supabase identity linking). `cancelled` means the user closed it.
 */
export async function signInWithGoogle(): Promise<AuthResult | { ok: false; cancelled: true }> {
  try {
    const redirectTo = authRedirectUrl();
    const { data, error } = await client().auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, skipBrowserRedirect: true },
    });
    if (error || !data.url) return fail(error ?? new Error('No sign-in URL'));

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (__DEV__) console.log('[auth] Google sign-in:', result.type, 'redirect', redirectTo);
    if (result.type !== 'success') return { ok: false, cancelled: true };

    const params = new URL(result.url).searchParams;
    const code = params.get('code');
    if (!code) {
      const reason = params.get('error_description') ?? params.get('error') ?? 'No code returned';
      return fail(new Error(reason));
    }
    return attempt(() => client().auth.exchangeCodeForSession(code));
  } catch (error) {
    return fail(error as Error);
  }
}
