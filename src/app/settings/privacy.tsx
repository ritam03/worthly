import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { PRIVACY_POLICY } from '@/features/settings/privacyPolicy';
import { screenPadding, spacing, useAppTheme } from '@/theme';

/** The privacy policy, readable offline in the app (UX_FLOWS 4.8, SYNC_AND_SECURITY §13). */
export default function PrivacyScreen() {
  const { colors } = useAppTheme();
  const policy = PRIVACY_POLICY;
  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <Text variant="labelLarge" style={{ color: colors.onSurfaceVariant }}>
        {`Last updated: ${policy.updated}`}
      </Text>
      <Text variant="bodyLarge">{policy.intro}</Text>
      {policy.sections.map((section) => (
        <View key={section.title} style={styles.section}>
          <Text variant="titleMedium" accessibilityRole="header">
            {section.title}
          </Text>
          {section.paragraphs?.map((p) => (
            <Text key={p} variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
              {p}
            </Text>
          ))}
          {section.bullets?.map((b) => (
            <View key={b} style={styles.bullet}>
              <Text variant="bodyMedium" style={{ color: colors.primary }}>
                •
              </Text>
              <Text variant="bodyMedium" style={[styles.flex, { color: colors.onSurfaceVariant }]}>
                {b}
              </Text>
            </View>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: screenPadding, gap: spacing.md, paddingBottom: spacing.xxl * 2 },
  section: { gap: spacing.sm, marginTop: spacing.sm },
  bullet: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
});
