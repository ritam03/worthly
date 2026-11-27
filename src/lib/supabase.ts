/**
 * The one Supabase client. Imported ONLY by src/sync (data tables) and src/features/auth
 * (Auth API), per the layer rules in CLAUDE.md.
 */
import 'react-native-url-polyfill/auto';
import './webCrypto'; // SHA-256 PKCE for Google sign-in
import 'expo-sqlite/localStorage/install';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

import { readEnv } from './env';

let client: SupabaseClient | null | undefined;

/** The client, or null when `.env` is not configured (the app then works local-only). */
export function getSupabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  const env = readEnv();
  client = env
    ? createClient(env.supabaseUrl, env.supabasePublishableKey, {
        auth: {
          // Session persisted on the device (expo-sqlite's localStorage), so users stay signed in
          storage: localStorage,
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
          // PKCE: an OAuth redirect carries a one-time code that only this app can exchange
          flowType: 'pkce',
        },
      })
    : null;

  // Refresh tokens only while the app is in the foreground
  if (client) {
    const supabase = client;
    AppState.addEventListener('change', (state) => {
      if (state === 'active') supabase.auth.startAutoRefresh();
      else supabase.auth.stopAutoRefresh();
    });
  }
  return client;
}
