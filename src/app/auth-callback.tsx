import { Redirect } from 'expo-router';

/**
 * Landing spot for the Google sign-in redirect (worthly://auth-callback?code=...). The browser
 * session hands the code to signInWithGoogle(); this route only makes sure the deep link never
 * shows "page not found". The auth gate then picks the right screen.
 */
export default function AuthCallback() {
  return <Redirect href="/" />;
}
