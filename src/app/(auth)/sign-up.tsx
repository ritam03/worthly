import { router } from 'expo-router';
import { useRef, useState } from 'react';
import type { TextInputInstance } from 'react-native';
import { Text } from 'react-native-paper';

import { AuthScreen } from '@/components/AuthScreen';
import { FormMessage } from '@/components/FormMessage';
import { PasswordStrengthMeter } from '@/components/PasswordStrengthMeter';
import { PrimaryButton } from '@/components/PrimaryButton';
import { TextField } from '@/components/TextField';
import { isValidEmail, normalizeEmail, passwordStrength } from '@/domain/auth';
import { signUp } from '@/features/auth/authService';
import { useAppTheme } from '@/theme';

export default function SignUpScreen() {
  const { colors } = useAppTheme();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const nameError = submitted && !name.trim() ? 'Tell us what to call you' : null;
  const emailError = submitted && !isValidEmail(email) ? 'Enter a valid email address' : null;
  const strength = passwordStrength(password);
  const passwordError =
    submitted && !strength.acceptable ? (strength.hint ?? 'Choose a password') : null;

  async function submit() {
    setSubmitted(true);
    setError(null);
    if (!name.trim() || !isValidEmail(email) || !strength.acceptable) return;
    setBusy(true);
    const result = await signUp(name, email, password);
    setBusy(false);
    if (!result.ok) return setError(result.message);
    router.push({
      pathname: '/verify',
      params: { email: normalizeEmail(email), purpose: 'signup' },
    });
  }

  return (
    <AuthScreen
      title="Create your account"
      subtitle="Your money and time, in one calm place. It takes less than a minute."
      footer={
        <PrimaryButton variant="text" onPress={() => router.replace('/sign-in')}>
          Already have an account? Sign in
        </PrimaryButton>
      }
    >
      <FormMessage message={error} />
      <TextField
        label="Your name"
        value={name}
        onChangeText={setName}
        error={nameError}
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        returnKeyType="next"
        onSubmitEditing={() => emailRef.current?.focus()}
        maxLength={60}
      />
      <TextField
        ref={emailRef}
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
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      <PasswordStrengthMeter password={password} />
      <PrimaryButton onPress={submit} loading={busy} disabled={busy}>
        Create account
      </PrimaryButton>
      <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant, textAlign: 'center' }}>
        We’ll email you a 6-digit code to confirm it’s you.
      </Text>
    </AuthScreen>
  );
}
