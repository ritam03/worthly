import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Chip, HelperText, Text, TextInput } from 'react-native-paper';

import { OnboardingFrame } from '@/components/OnboardingFrame';
import { TextField } from '@/components/TextField';
import { parseDefaultAmount, quickItemSuggestions } from '@/domain/categories';
import { formatAmountInput, formatDuration, formatInr } from '@/domain/money';
import { saveBudget } from '@/features/budgets/budgetActions';
import { addQuickItem, useCategoryList } from '@/features/categories/categoryActions';
import { completeOnboarding } from '@/features/settings/settingsActions';
import { hapticSelect } from '@/lib/haptics';
import { spacing, useAppTheme } from '@/theme';

/**
 * Onboarding step 3: an optional overall monthly budget and one-tap quick items for the default
 * categories ("Add Chai ₹15?", UX_FLOWS 4.10). Nothing is seeded without a tap (DATA_MODEL §7).
 */
export default function OnboardingFirstBudget() {
  const { colors } = useAppTheme();
  const money = useCategoryList('money').active;
  const time = useCategoryList('time').active;
  const [budget, setBudget] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [added, setAdded] = useState<Set<string>>(new Set());
  const result = parseDefaultAmount(budget);

  // Up to two suggestions per category, money first
  const offers = [
    ...money.map((c) => ({ c, kind: 'money' as const })),
    ...time.map((c) => ({ c, kind: 'time' as const })),
  ].flatMap(({ c, kind }) =>
    quickItemSuggestions(kind, c.name, [])
      .slice(0, 2)
      .map((s) => {
        const value = s.amountPaise
          ? formatInr(s.amountPaise)
          : s.durationMinutes
            ? formatDuration(s.durationMinutes)
            : '';
        return {
          key: `${c.id}:${s.name}`,
          categoryId: c.id,
          categoryName: c.name,
          label: value ? `${s.name} ${value}` : s.name,
          suggestion: s,
          kind,
        };
      }),
  );

  return (
    <OnboardingFrame
      step={3}
      title="A budget and a few shortcuts"
      subtitle="Both optional. A budget gives you a calm note at 90%. Quick items make logging one tap."
      nextLabel="Start using Worthly"
      onSkip={completeOnboarding}
      onNext={() => {
        setSubmitted(true);
        if (!result.ok) return;
        if (result.paise) saveBudget(null, result.paise);
        completeOnboarding();
      }}
    >
      <TextField
        label="Overall monthly budget (optional)"
        value={budget}
        onChangeText={(t) => setBudget(formatAmountInput(t))}
        keyboardType="decimal-pad"
        left={<TextInput.Affix text="₹" />}
      />
      {submitted && !result.ok ? (
        <HelperText type="error" visible>
          {result.error}
        </HelperText>
      ) : null}

      {offers.length > 0 ? (
        <>
          <Text variant="titleSmall" style={styles.heading}>
            Tap to add quick items
          </Text>
          <View style={styles.chips}>
            {offers.map((o) => {
              const done = added.has(o.key);
              return (
                <Chip
                  key={o.key}
                  icon={done ? 'check' : 'plus'}
                  selected={done}
                  disabled={done}
                  showSelectedCheck={false}
                  accessibilityLabel={`${done ? 'Added' : 'Add'} ${o.label} to ${o.categoryName}`}
                  onPress={() => {
                    hapticSelect();
                    addQuickItem({
                      categoryId: o.categoryId,
                      name: o.suggestion.name,
                      defaultAmountPaise:
                        o.kind === 'money' ? (o.suggestion.amountPaise ?? null) : null,
                      defaultDurationMinutes:
                        o.kind === 'time' ? (o.suggestion.durationMinutes ?? null) : null,
                    });
                    setAdded(new Set(added).add(o.key));
                  }}
                >
                  {o.label}
                </Chip>
              );
            })}
          </View>
          <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
            Edit or add more anytime in Settings, under Categories & quick items.
          </Text>
        </>
      ) : null}
    </OnboardingFrame>
  );
}

const styles = StyleSheet.create({
  heading: { marginTop: spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
