import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { AuthScreen } from '@/components/AuthScreen';
import { CodeInput } from '@/components/CodeInput';
import { FormMessage } from '@/components/FormMessage';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ResendButton } from '@/components/ResendButton';
import { CODE_LENGTH } from '@/domain/auth';
import { resendSignUpCode, verifySignUpCode } from '@/features/auth/authService';
import { fontFamily, spacing, useAppTheme } from '@/theme';

/** Step 2 of sign-up: the 6-digit code from the email. Success signs the user in. */
export default function VerifyScreen() {
  const { colors } = useAppTheme();
  const { email = '' } = useLocalSearchParams<{ email: string }>();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function verify(value = code) {
    if (value.length !== CODE_LENGTH || busy) return;
    setBusy(true);
    setError(null);
    const result = await verifySignUpCode(email, value);
    setBusy(false);
    // On success the auth gate moves on to "Setting up your data" by itself.
    if (!result.ok) {
      setError(result.message);
      setCode('');
    }
  }

  return (
    <AuthScreen
      title="Check your email"
      subtitle={
        <>
          We sent a 6-digit code to{' '}
          <Text
            variant="bodyLarge"
            style={{ color: colors.onSurface, fontFamily: fontFamily.semibold }}
          >
            {email}
          </Text>
          . It expires in 10 minutes.
        </>
      }
      footer={
        <PrimaryButton variant="text" onPress={() => router.replace('/sign-in')}>
          Already confirmed? Sign in
        </PrimaryButton>
      }
    >
      <FormMessage message={error} />
      <FormMessage message={info} tone="info" />
      <CodeInput value={code} onChange={setCode} onComplete={verify} error={!!error} />
      <PrimaryButton
        onPress={() => verify()}
        loading={busy}
        disabled={busy || code.length !== CODE_LENGTH}
      >
        Confirm
      </PrimaryButton>
      <View style={styles.row}>
        <ResendButton
          onResend={async () => {
            setError(null);
            const result = await resendSignUpCode(email);
            if (!result.ok) setError(result.message);
            else setInfo('A new code is on its way. Check your spam folder too.');
            return result.ok;
          }}
        />
      </View>
      <Text variant="bodySmall" style={[styles.note, { color: colors.onSurfaceVariant }]}>
        No email after a minute? Check spam or promotions. If this email already has an account, no
        code is sent: sign in instead.
      </Text>
      {/* An earlier Google sign-in creates the account without a password, so sign-up sends
          nothing (no account enumeration). Point those users to the two ways in. */}
      <Text variant="bodySmall" style={[styles.note, { color: colors.onSurfaceVariant }]}>
        Used Google with this email before? Sign in with Google, or reset your password to add one.
      </Text>
      <View style={styles.links}>
        <PrimaryButton variant="text" compact onPress={() => router.replace('/sign-in')}>
          Sign in
        </PrimaryButton>
        <PrimaryButton
          variant="text"
          compact
          onPress={() => router.replace({ pathname: '/forgot-password', params: { email } })}
        >
          Reset password
        </PrimaryButton>
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  row: { alignItems: 'center', marginTop: -spacing.sm },
  note: { textAlign: 'center' },
  links: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm },
});
