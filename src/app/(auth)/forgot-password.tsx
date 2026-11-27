import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { AuthScreen } from '@/components/AuthScreen';
import { FormMessage } from '@/components/FormMessage';
import { PrimaryButton } from '@/components/PrimaryButton';
import { TextField } from '@/components/TextField';
import { isValidEmail, normalizeEmail } from '@/domain/auth';
import { sendPasswordResetCode } from '@/features/auth/authService';

export default function ForgotPasswordScreen() {
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const emailError = submitted && !isValidEmail(email) ? 'Enter a valid email address' : null;

  async function submit() {
    setSubmitted(true);
    setError(null);
    if (!isValidEmail(email)) return;
    setBusy(true);
    const result = await sendPasswordResetCode(email);
    setBusy(false);
    // Same next step whether or not the email has an account (no account enumeration).
    if (!result.ok) return setError(result.message);
    router.push({ pathname: '/reset-password', params: { email: normalizeEmail(email) } });
  }

  return (
    <AuthScreen
      title="Reset your password"
      subtitle="Enter your account email. We will send a 6-digit code to set a new password."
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
        returnKeyType="send"
        onSubmitEditing={submit}
        autoFocus
      />
      <PrimaryButton onPress={submit} loading={busy} disabled={busy}>
        Send code
      </PrimaryButton>
    </AuthScreen>
  );
}
