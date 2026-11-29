import { router } from 'expo-router';
import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type TextInputInstance,
} from 'react-native';
import { Button, Chip, Portal, Text, TextInput } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CategoryPill } from '@/components/CategoryPill';
import { DateChip } from '@/components/DateChip';
import { DurationInput } from '@/components/DurationInput';
import { FormMessage } from '@/components/FormMessage';
import { PrimaryButton } from '@/components/PrimaryButton';
import { TextField } from '@/components/TextField';
import type { QuickItem, TimeEntry } from '@/db/schema';
import { partsToMinutes } from '@/domain/categories';
import { relativeDayLabel, toDateString } from '@/domain/dates';
import { keepOrder, quickItemOffer } from '@/domain/entries';
import { formatDuration } from '@/domain/money';
import { ACTIVITY_MAX, DAY_MINUTES, minutesToFields, timeErrors } from '@/domain/time';
import { addQuickItem } from '@/features/categories/categoryActions';
import { QuickItemDialog } from '@/features/categories/QuickItemDialog';
import { useToday } from '@/features/useToday';
import { hapticSaved, hapticSelect } from '@/lib/haptics';
import { radius, screenPadding, spacing, useAppTheme } from '@/theme';

import { addTimeEntry, removeTimeEntry, saveTimeEntry, useTimeFormData } from './timeActions';

type Props = {
  /** Editing this entry; adding a new one when undefined. */
  entry?: TimeEntry;
  /** Shown above the form (the Money | Time switch when adding). */
  header?: React.ReactNode;
  /** The entry being edited was deleted (here or on another phone) while the form was open. */
  deletedElsewhere?: boolean;
};

/**
 * Add or edit a time entry (PRD US-T1, US-T2; UX_FLOWS 4.2 time version). Same shape as the
 * expense form: category → quick item → Save, with a duration instead of an amount.
 * Long-press Save to save and add another.
 */
export function TimeEntryForm({ entry, header, deletedElsewhere = false }: Props) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const editing = entry !== undefined;
  const hoursRef = useRef<TextInputInstance>(null);
  const initial = minutesToFields(entry?.durationMinutes ?? 0);

  const [categoryId, setCategoryId] = useState<string | null>(entry?.categoryId ?? null);
  const [hours, setHours] = useState(initial.hours);
  const [minutes, setMinutes] = useState(initial.minutes);
  const [activity, setActivity] = useState(entry?.activity ?? '');
  const [entryDate, setEntryDate] = useState(entry?.entryDate ?? toDateString(new Date()));
  const [quickItemId, setQuickItemId] = useState<string | null>(null);
  const [saveAsQuickItem, setSaveAsQuickItem] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [newQuickItemOpen, setNewQuickItemOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const gone = deletedElsewhere && !deleting;

  const data = useTimeFormData(categoryId, entryDate, entry?.id);
  const { quickItems, dayMinutesOthers } = data;
  // Chips keep the order they had when the sheet opened: re-sorting them by usage after Save
  // or Delete, while the sheet closes, crashed the Android app (see keepOrder).
  const [chipOrder] = useState(() => data.categories.map((c) => c.id));
  const categories = keepOrder(data.categories, chipOrder);
  const category = categories.find((c) => c.id === categoryId);
  const today = useToday();
  const errors = timeErrors({ hours, minutes, categoryId, entryDate }, today);
  const shown = submitted ? errors : {};
  const total = partsToMinutes(hours, minutes);
  const valid = total !== null && errors.duration === undefined;
  const dayAfter = dayMinutesOthers + (valid ? total : 0);

  const offerName =
    !editing && !quickItemId && category && valid
      ? quickItemOffer(
          activity,
          quickItems.map((q) => q.name),
        )
      : null;

  const changed =
    !editing ||
    categoryId !== entry.categoryId ||
    total !== entry.durationMinutes ||
    activity.trim() !== (entry.activity ?? '') ||
    entryDate !== entry.entryDate;

  function setDuration(value: { hours: string; minutes: string }) {
    setHours(value.hours);
    setMinutes(value.minutes);
    setSubmitted(false);
  }

  function pickCategory(id: string) {
    if (id === categoryId) return;
    setCategoryId(id);
    setQuickItemId(null);
    setSaveAsQuickItem(false);
  }

  function pickQuickItem(item: QuickItem) {
    hapticSelect();
    setQuickItemId(item.id);
    setActivity(item.name);
    if (item.defaultDurationMinutes) setDuration(minutesToFields(item.defaultDurationMinutes));
    else hoursRef.current?.focus(); // no default: the duration is the next thing to enter
  }

  /** Returns true when saved. */
  function save(): boolean {
    setSubmitted(true);
    if (Object.keys(errors).length > 0 || !category || total === null) return false;
    hapticSaved();

    if (editing) {
      saveTimeEntry(entry.id, {
        categoryId: category.id,
        durationMinutes: total,
        activity,
        entryDate,
      });
      return true;
    }
    if (saveAsQuickItem && offerName) {
      addQuickItem({ categoryId: category.id, name: offerName, defaultDurationMinutes: total });
    }
    addTimeEntry({
      categoryId: category.id,
      categoryName: category.name,
      durationMinutes: total,
      activity,
      entryDate,
    });
    return true;
  }

  function saveAndClose() {
    if (save()) router.back();
  }

  /** Long-press: keep the category and day, clear the rest, stay open. */
  function saveAndAddAnother() {
    if (editing || !save()) return;
    setDuration({ hours: '', minutes: '' });
    setActivity('');
    setQuickItemId(null);
    setSaveAsQuickItem(false);
    hoursRef.current?.focus();
  }

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {header}
        <FormMessage
          tone="info"
          message={gone ? 'This entry was deleted on another phone.' : null}
        />

        <SectionLabel text="Category" />
        {categories.length === 0 ? (
          <View style={[styles.emptyCats, { borderColor: colors.outlineVariant }]}>
            <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
              You have no time categories yet.
            </Text>
            <Button
              compact
              textColor={colors.secondary}
              onPress={() => router.push('/settings/categories')}
            >
              Add a category
            </Button>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.chipRow}
            style={styles.bleed}
          >
            {categories.map((c) => (
              <CategoryPill
                key={c.id}
                category={c}
                selected={c.id === categoryId}
                onPress={() => pickCategory(c.id)}
              />
            ))}
          </ScrollView>
        )}
        {shown.category ? (
          <Text variant="bodySmall" style={{ color: colors.error }}>
            {shown.category}
          </Text>
        ) : null}

        {category ? (
          <>
            <SectionLabel text={`Quick items in ${category.name}`} />
            <View style={styles.quickRow}>
              {quickItems.map((item) => (
                <Chip
                  key={item.id}
                  selected={item.id === quickItemId}
                  showSelectedOverlay
                  onPress={() => pickQuickItem(item)}
                  style={styles.quickChip}
                >
                  {item.defaultDurationMinutes
                    ? `${item.name} ${formatDuration(item.defaultDurationMinutes)}`
                    : item.name}
                </Chip>
              ))}
              <Chip
                icon="plus"
                mode="outlined"
                onPress={() => setNewQuickItemOpen(true)}
                style={styles.quickChip}
              >
                New
              </Chip>
            </View>
          </>
        ) : null}

        <SectionLabel text="How long" />
        <DurationInput
          ref={hoursRef}
          hours={hours}
          minutes={minutes}
          onChange={setDuration}
          error={shown.duration}
          autoFocus={!editing}
          accent={colors.secondary}
        />

        <TextField
          label="Activity (optional)"
          value={activity}
          onChangeText={setActivity}
          maxLength={ACTIVITY_MAX}
          autoCapitalize="sentences"
          left={<TextInput.Icon icon="text-short" />}
        />

        <View style={styles.dateRow}>
          <DateChip
            value={entryDate}
            onChange={setEntryDate}
            error={shown.date}
            accent={colors.secondary}
          />
        </View>

        {/* Soft 24h check (US-T4): informs, never blocks */}
        <FormMessage
          tone="info"
          message={
            valid && dayAfter > DAY_MINUTES
              ? `This makes ${relativeDayLabel(entryDate, today)} ${formatDuration(dayAfter)}, more than 24 hours. You can still save it.`
              : null
          }
        />

        {offerName && total !== null ? (
          <Chip
            icon={saveAsQuickItem ? 'check' : 'lightning-bolt-outline'}
            selected={saveAsQuickItem}
            showSelectedCheck={false}
            mode="outlined"
            onPress={() => setSaveAsQuickItem((v) => !v)}
            style={styles.offer}
            accessibilityLabel={`Also save ${offerName} ${formatDuration(total)} as a quick item`}
          >
            {`Save “${offerName} ${formatDuration(total)}” as a quick item`}
          </Chip>
        ) : null}
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            paddingBottom: insets.bottom + spacing.md,
            borderTopColor: colors.outlineVariant,
            backgroundColor: colors.background,
          },
        ]}
      >
        {editing ? (
          <Button
            textColor={colors.error}
            icon="delete-outline"
            disabled={gone}
            onPress={() => {
              setDeleting(true);
              removeTimeEntry(entry);
              router.back();
            }}
          >
            Delete
          </Button>
        ) : null}
        <PrimaryButton
          onPress={saveAndClose}
          onLongPress={editing ? undefined : saveAndAddAnother}
          disabled={!changed || gone}
          buttonColor={colors.secondary}
          textColor={colors.onSecondary}
          style={styles.flex}
          accessibilityHint={editing ? undefined : 'Long press to save and add another'}
        >
          {editing ? 'Save changes' : 'Save'}
        </PrimaryButton>
      </View>

      {category ? (
        <Portal>
          <QuickItemDialog
            visible={newQuickItemOpen}
            onClose={() => setNewQuickItemOpen(false)}
            kind="time"
            categoryId={category.id}
            categoryName={category.name}
            siblings={quickItems}
          />
        </Portal>
      ) : null}
    </KeyboardAvoidingView>
  );
}

function SectionLabel({ text }: { text: string }) {
  const { colors } = useAppTheme();
  return (
    <Text variant="labelLarge" style={[styles.label, { color: colors.onSurfaceVariant }]}>
      {text}
    </Text>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: screenPadding, gap: spacing.sm, paddingBottom: spacing.xl },
  label: { marginTop: spacing.md },
  bleed: { marginHorizontal: -screenPadding },
  chipRow: { gap: spacing.sm, paddingHorizontal: screenPadding },
  quickRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  quickChip: { borderRadius: radius.card },
  emptyCats: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.card,
    padding: spacing.md,
    gap: spacing.xs,
    alignItems: 'flex-start',
  },
  dateRow: { flexDirection: 'row', alignItems: 'flex-start', marginTop: spacing.xs },
  offer: { alignSelf: 'flex-start', marginTop: spacing.sm },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: screenPadding,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
