import { forwardRef } from 'react';
import { StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';
import { Chip, HelperText, IconButton, Text } from 'react-native-paper';

import { partsToMinutes } from '@/domain/categories';
import { formatDuration } from '@/domain/money';
import { DURATION_CHIPS, minutesToFields, stepDuration } from '@/domain/time';
import { amountStyle, radius, spacing, useAppTheme } from '@/theme';

type Props = {
  hours: string;
  minutes: string;
  onChange: (value: { hours: string; minutes: string }) => void;
  error?: string | null;
  autoFocus?: boolean;
  /** Accent for steppers and the focused field (time = secondary). */
  accent?: string;
};

const digits = (text: string) => text.replace(/\D/g, '').slice(0, 2);

/**
 * Duration entry (UX_FLOWS DurationInput): hours and minutes fields with −/+ steppers (1 hour and
 * 5 minutes), plus quick chips that set 15m / 30m / 1h / 2h. Values are field text; convert with
 * partsToMinutes.
 */
export const DurationInput = forwardRef<TextInputInstance, Props>(function DurationInput(
  { hours, minutes, onChange, error, autoFocus, accent },
  ref,
) {
  const { colors } = useAppTheme();
  const tint = accent ?? colors.secondary;
  const total = partsToMinutes(hours, minutes);

  const field = (
    kind: 'hours' | 'minutes',
    value: string,
    step: number,
    unit: string,
    label: string,
  ) => (
    <View
      style={[
        styles.box,
        {
          backgroundColor: colors.surface,
          borderColor: error ? colors.error : colors.outlineVariant,
        },
      ]}
    >
      <IconButton
        icon="minus"
        size={20}
        iconColor={tint}
        accessibilityLabel={`${step === 60 ? 'One hour' : '5 minutes'} less`}
        onPress={() => onChange(stepDuration(hours, minutes, -step))}
      />
      <View style={styles.valueRow}>
        <TextInput
          ref={kind === 'hours' ? ref : undefined}
          value={value}
          onChangeText={(text) =>
            onChange(
              kind === 'hours'
                ? { hours: digits(text), minutes }
                : { hours, minutes: digits(text) },
            )
          }
          placeholder="0"
          placeholderTextColor={colors.outline}
          keyboardType="number-pad"
          autoFocus={autoFocus && kind === 'hours'}
          selectionColor={tint}
          cursorColor={tint}
          accessibilityLabel={label}
          maxLength={2}
          style={[styles.input, { color: colors.onSurface }]}
        />
        <Text variant="titleMedium" style={{ color: colors.onSurfaceVariant }}>
          {unit}
        </Text>
      </View>
      <IconButton
        icon="plus"
        size={20}
        iconColor={tint}
        accessibilityLabel={`${step === 60 ? 'One hour' : '5 minutes'} more`}
        onPress={() => onChange(stepDuration(hours, minutes, step))}
      />
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.fields}>
        {field('hours', hours, 60, 'h', 'Hours')}
        {field('minutes', minutes, 5, 'm', 'Minutes')}
      </View>
      <View style={styles.chips}>
        {DURATION_CHIPS.map((m) => (
          <Chip
            key={m}
            compact
            selected={total === m}
            showSelectedOverlay
            onPress={() => onChange(minutesToFields(m))}
            style={styles.chip}
          >
            {formatDuration(m)}
          </Chip>
        ))}
      </View>
      {error ? (
        <HelperText type="error" visible accessibilityLiveRegion="polite">
          {error}
        </HelperText>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  fields: { flexDirection: 'row', gap: spacing.sm },
  box: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: radius.card + 4,
    borderWidth: 1,
    minHeight: 76,
  },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 2 },
  input: { ...amountStyle, fontSize: 32, minWidth: 40, textAlign: 'center', paddingVertical: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { borderRadius: radius.card },
});
