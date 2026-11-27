import { router } from 'expo-router';
import { useState } from 'react';
import { HelperText, TextInput } from 'react-native-paper';

import { OnboardingFrame } from '@/components/OnboardingFrame';
import { TextField } from '@/components/TextField';
import { parseDefaultAmount } from '@/domain/categories';
import { formatAmountInput } from '@/domain/money';
import { completeOnboarding, saveIncomeQuietly } from '@/features/settings/settingsActions';
import { useAuth } from '@/store/auth';

/** Onboarding step 1: welcome and an optional monthly income (UX_FLOWS 4.10). */
export default function OnboardingIncome() {
  const name = useAuth((s) => s.displayName);
  const [value, setValue] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const result = parseDefaultAmount(value);

  return (
    <OnboardingFrame
      step={1}
      title={name ? `Welcome, ${name.split(' ')[0]}` : 'Welcome to Worthly'}
      subtitle="Three quick steps and you're ready. Everything here can be changed later in Settings."
      nextLabel={value.trim() ? 'Save and continue' : 'Continue'}
      onSkip={completeOnboarding}
      onNext={() => {
        setSubmitted(true);
        if (!result.ok) return;
        if (result.paise) saveIncomeQuietly(result.paise);
        router.push('/review');
      }}
    >
      <TextField
        label="Monthly income (optional)"
        value={value}
        onChangeText={(t) => setValue(formatAmountInput(t))}
        keyboardType="decimal-pad"
        left={<TextInput.Affix text="₹" />}
      />
      <HelperText type={submitted && !result.ok ? 'error' : 'info'} visible>
        {submitted && !result.ok
          ? result.error
          : 'Used only to show how much you spend and save each month. Only you can see it.'}
      </HelperText>
    </OnboardingFrame>
  );
}
