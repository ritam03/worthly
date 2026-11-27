import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { radius, screenPadding, spacing, useAppTheme } from '@/theme';

import { PrimaryButton } from './PrimaryButton';

type Props = {
  step: 1 | 2 | 3;
  title: string;
  subtitle: string;
  children: ReactNode;
  nextLabel: string;
  onNext: () => void;
  /** Ends onboarding from any step (it is always skippable). */
  onSkip: () => void;
};

const STEPS = 3;

/** Shared frame for the three onboarding steps: progress, title, content, Next and Skip. */
export function OnboardingFrame({
  step,
  title,
  subtitle,
  children,
  nextLabel,
  onNext,
  onSkip,
}: Props) {
  const { colors } = useAppTheme();
  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.top}>
          <View
            style={styles.progress}
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={`Step ${step} of ${STEPS}`}
          >
            {Array.from({ length: STEPS }, (_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  { backgroundColor: i < step ? colors.primary : colors.surfaceVariant },
                ]}
              />
            ))}
          </View>
          <Button compact onPress={onSkip}>
            Skip setup
          </Button>
        </View>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text variant="labelLarge" style={{ color: colors.onSurfaceVariant }}>
            {`Step ${step} of ${STEPS}`}
          </Text>
          <Text variant="headlineMedium" accessibilityRole="header">
            {title}
          </Text>
          <Text variant="bodyLarge" style={{ color: colors.onSurfaceVariant }}>
            {subtitle}
          </Text>
          <View style={styles.body}>{children}</View>
        </ScrollView>
        <View style={styles.footer}>
          <PrimaryButton onPress={onNext}>{nextLabel}</PrimaryButton>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: screenPadding,
    paddingRight: spacing.sm,
    paddingTop: spacing.sm,
  },
  progress: { flexDirection: 'row', gap: spacing.xs },
  dot: { width: 28, height: 6, borderRadius: radius.card },
  content: { padding: screenPadding, gap: spacing.sm, paddingBottom: spacing.xl },
  body: { marginTop: spacing.lg, gap: spacing.md },
  footer: { padding: screenPadding, paddingBottom: spacing.lg },
});
