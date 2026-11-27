import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { AuthScreen } from '@/components/AuthScreen';
import { CodeInput } from '@/components/CodeInput';
import { FormMessage } from '@/components/FormMessage';
import { PasswordStrengthMeter } from '@/components/PasswordStrengthMeter';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ResendButton } from '@/components/ResendButton';
import { TextField } from '@/components/TextField';
import { CODE_LENGTH, passwordStrength } from '@/domain/auth';
import { resetPassword, sendPasswordResetCode } from '@/features/auth/authService';
import { fontFamily, spacing, useAppTheme } from '@/theme';

/** Code from the reset email + a new password. Success signs the user in. */
export default function ResetPasswordScreen() {
  const { colors } = useAppTheme();
  const { email = '' } = useLocalSearchParams<{ email: string }>();
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const strength = passwordStrength(password);
  const passwordError =
    submitted && !strength.acceptable ? (strength.hint ?? 'Choose a new password') : null;

  async function submit() {
    setSubmitted(true);
    setError(null);
    if (code.length !== CODE_LENGTH) return setError('Enter the 6-digit code from the email.');
    if (!strength.acceptable) return;
    setBusy(true);
    const result = await resetPassword(email, code, password);
    setBusy(false);
    if (!result.ok) setError(result.message);
  }

  return (
    <AuthScreen
      title="Choose a new password"
      subtitle={
        <>
          If an account exists for{' '}
          <Text
            variant="bodyLarge"
            style={{ color: colors.onSurface, fontFamily: fontFamily.semibold }}
          >
            {email}
          </Text>
          , a 6-digit code is on its way. It expires in 10 minutes.
        </>
      }
    >
      <FormMessage message={error} />
      <CodeInput value={code} onChange={setCode} error={!!error && code.length < CODE_LENGTH} />
      <View style={styles.row}>
        <ResendButton
          onResend={async () => {
            const result = await sendPasswordResetCode(email);
            if (!result.ok) setError(result.message);
            return result.ok;
          }}
        />
      </View>
      <TextField
        label="New password"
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
        Save and sign in
      </PrimaryButton>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  row: { alignItems: 'center', marginTop: -spacing.sm },
});
