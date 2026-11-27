import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, IconButton, SegmentedButtons, Text, TouchableRipple } from 'react-native-paper';

import { CategoryIcon } from '@/components/CategoryIcon';
import { OnboardingFrame } from '@/components/OnboardingFrame';
import {
  setCategoryArchived,
  useCategoryList,
  type CategoryKind,
} from '@/features/categories/categoryActions';
import { completeOnboarding } from '@/features/settings/settingsActions';
import { showSnackbar } from '@/store/snackbar';
import { radius, spacing, useAppTheme } from '@/theme';

/** Onboarding step 2: review the default categories, rename, remove or add (UX_FLOWS 4.10). */
export default function OnboardingReview() {
  const { colors } = useAppTheme();
  const [kind, setKind] = useState<CategoryKind>('money');
  const { active } = useCategoryList(kind);

  return (
    <OnboardingFrame
      step={2}
      title="Your categories"
      subtitle="We started you with common ones. Tap one to rename or recolor it, and remove what you won't use."
      nextLabel="Looks good"
      onSkip={completeOnboarding}
      onNext={() => router.push('/first-budget')}
    >
      <SegmentedButtons
        value={kind}
        onValueChange={(v) => setKind(v as CategoryKind)}
        buttons={[
          { value: 'money', label: 'Money', icon: 'cash' },
          { value: 'time', label: 'Time', icon: 'clock-outline' },
        ]}
      />
      <View
        style={[
          styles.card,
          { borderColor: colors.outlineVariant, backgroundColor: colors.surface },
        ]}
      >
        {active.length === 0 ? (
          <Text variant="bodyMedium" style={[styles.empty, { color: colors.onSurfaceVariant }]}>
            No categories yet. Add one below.
          </Text>
        ) : (
          active.map((c) => (
            <TouchableRipple
              key={c.id}
              onPress={() =>
                router.push({ pathname: '/settings/category/[id]', params: { id: c.id } })
              }
              accessibilityRole="button"
              accessibilityLabel={`${c.name}. Edit`}
            >
              <View style={styles.row}>
                <CategoryIcon icon={c.icon} color={c.color} size={36} />
                <Text variant="bodyLarge" style={styles.flex} numberOfLines={1}>
                  {c.name}
                </Text>
                <IconButton
                  icon="close"
                  accessibilityLabel={`Remove ${c.name}`}
                  onPress={() => {
                    // Archive, not delete: nothing is lost and it can come back (US-C2)
                    setCategoryArchived(c.id, true);
                    showSnackbar({
                      text: `${c.name} removed`,
                      actionLabel: 'Undo',
                      onAction: () => setCategoryArchived(c.id, false),
                    });
                  }}
                />
              </View>
            </TouchableRipple>
          ))
        )}
      </View>
      <Button
        icon="plus"
        mode="outlined"
        style={styles.add}
        onPress={() =>
          router.push({ pathname: '/settings/category/[id]', params: { id: 'new', kind } })
        }
      >
        {kind === 'money' ? 'Add a money category' : 'Add a time category'}
      </Button>
    </OnboardingFrame>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.card + 4,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingLeft: spacing.lg,
    minHeight: 56,
  },
  flex: { flex: 1 },
  empty: { padding: spacing.lg },
  add: { borderRadius: radius.card, alignSelf: 'flex-start' },
});
