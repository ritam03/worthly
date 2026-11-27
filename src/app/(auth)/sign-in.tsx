import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { TextInputInstance } from 'react-native';

import { AuthScreen } from '@/components/AuthScreen';
import { FormMessage } from '@/components/FormMessage';
import { PrimaryButton } from '@/components/PrimaryButton';
import { TextField } from '@/components/TextField';
import { isValidEmail, normalizeEmail } from '@/domain/auth';
import { resendSignUpCode, signIn } from '@/features/auth/authService';
import { GoogleButton } from '@/features/auth/GoogleButton';
import { spacing } from '@/theme';

export default function SignInScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const emailError = submitted && !isValidEmail(email) ? 'Enter a valid email address' : null;
  const passwordError = submitted && !password ? 'Enter your password' : null;

  async function submit() {
    setSubmitted(true);
    setError(null);
    if (!isValidEmail(email) || !password) return;
    setBusy(true);
    const result = await signIn(email, password);
    if (!result.ok && result.code === 'email_not_confirmed') {
      // Never confirmed: send a fresh code and finish sign-up.
      await resendSignUpCode(email);
      setBusy(false);
      router.push({ pathname: '/verify', params: { email: normalizeEmail(email) } });
      return;
    }
    setBusy(false);
    // On success the auth gate takes over.
    if (!result.ok) setError(result.message);
  }

  return (
    <AuthScreen
      title="Welcome back"
      subtitle="Sign in to pick up right where you left off, on any phone."
      footer={
        <PrimaryButton variant="text" onPress={() => router.replace('/sign-up')}>
          New to Worthly? Create an account
        </PrimaryButton>
      }
    >
      <FormMessage message={error} />
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={emailError}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <TextField
        ref={passwordRef}
        label="Password"
        value={password}
        onChangeText={setPassword}
        error={passwordError}
        password
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      <View style={styles.forgot}>
        <PrimaryButton
          variant="text"
          compact
          contentStyle={styles.compact}
          onPress={() =>
            router.push({ pathname: '/forgot-password', params: { email: normalizeEmail(email) } })
          }
        >
          Forgot password?
        </PrimaryButton>
      </View>
      <PrimaryButton onPress={submit} loading={busy} disabled={busy}>
        Sign in
      </PrimaryButton>
      <GoogleButton onError={setError} withDivider />
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  forgot: { alignItems: 'flex-end', marginTop: -spacing.md },
  compact: { height: 40 },
});
