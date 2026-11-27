import { router, useCanGoBack } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { IconButton, Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandMark } from '@/components/BrandMark';
import { screenPadding, spacing, useAppTheme } from '@/theme';

type Props = {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  /** Pinned under the form (e.g. "Already have an account? Sign in"). */
  footer?: ReactNode;
  showBack?: boolean;
};

/** Shared frame for sign-in, sign-up, code and reset screens: calm, keyboard-aware, one column. */
export function AuthScreen({ title, subtitle, children, footer, showBack = true }: Props) {
  const { colors } = useAppTheme();
  const canGoBack = useCanGoBack();
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.topBar}>
          {showBack && canGoBack ? (
            <IconButton icon="arrow-left" accessibilityLabel="Back" onPress={() => router.back()} />
          ) : (
            <View style={styles.topSpacer} />
          )}
        </View>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <BrandMark size={44} />
          <View style={styles.heading}>
            <Text variant="headlineMedium" accessibilityRole="header">
              {title}
            </Text>
            {subtitle ? (
              <Text variant="bodyLarge" style={{ color: colors.onSurfaceVariant }}>
                {subtitle}
              </Text>
            ) : null}
          </View>
          <View style={styles.form}>{children}</View>
        </ScrollView>
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  topBar: { height: 56, justifyContent: 'center', paddingHorizontal: spacing.xs },
  topSpacer: { height: 48 },
  content: { paddingHorizontal: screenPadding + spacing.sm, paddingBottom: spacing.xxl },
  heading: { gap: spacing.sm, marginTop: spacing.xl, marginBottom: spacing.xl },
  form: { gap: spacing.lg },
  footer: {
    alignItems: 'center',
    paddingHorizontal: screenPadding,
    paddingBottom: spacing.lg,
  },
});
