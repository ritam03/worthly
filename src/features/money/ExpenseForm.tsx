import { router } from 'expo-router';
import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type TextInputInstance,
} from 'react-native';
import { Button, Chip, Portal, Text, TextInput } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AmountInput } from '@/components/AmountInput';
import { CategoryIcon } from '@/components/CategoryIcon';
import { DateChip } from '@/components/DateChip';
import { FormMessage } from '@/components/FormMessage';
import { PrimaryButton } from '@/components/PrimaryButton';
import { TextField } from '@/components/TextField';
import type { Category, Expense, QuickItem } from '@/db/schema';
import { toDateString } from '@/domain/dates';
import { expenseErrors, NOTE_MAX, quickItemOffer } from '@/domain/expenses';
import { formatInr, paiseToInput, parseRupeesToPaise } from '@/domain/money';
import { addQuickItem } from '@/features/categories/categoryActions';
import { QuickItemDialog } from '@/features/categories/QuickItemDialog';
import { useToday } from '@/features/useToday';
import { radius, screenPadding, spacing, useAppTheme } from '@/theme';
import { tint } from '@/theme/categories';

import { addExpense, removeExpense, saveExpense, useExpenseFormData } from './expenseActions';

type Props = {
  /** Editing this expense; adding a new one when undefined. */
  expense?: Expense;
  /** Shown above the form (the Money | Time switch when adding). */
  header?: React.ReactNode;
  /** The expense being edited was deleted (here or on another phone) while the form was open. */
  deletedElsewhere?: boolean;
};

/**
 * Add or edit an expense (PRD US-M1, US-M2; UX_FLOWS 4.2). The common path is three taps:
 * category → quick item → Save. Long-press Save to save and add another.
 */
export function ExpenseForm({ expense, header, deletedElsewhere = false }: Props) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const editing = expense !== undefined;
  const amountRef = useRef<TextInputInstance>(null);

  const [categoryId, setCategoryId] = useState<string | null>(expense?.categoryId ?? null);
  const [amount, setAmount] = useState(expense ? paiseToInput(expense.amountPaise) : '');
  const [note, setNote] = useState(expense?.note ?? '');
  const [entryDate, setEntryDate] = useState(expense?.entryDate ?? toDateString(new Date()));
  const [quickItemId, setQuickItemId] = useState<string | null>(null);
  const [saveAsQuickItem, setSaveAsQuickItem] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [newQuickItemOpen, setNewQuickItemOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const gone = deletedElsewhere && !deleting;

  const { categories, quickItems } = useExpenseFormData(categoryId);
  const category = categories.find((c) => c.id === categoryId);
  const today = useToday();
  const errors = expenseErrors({ amount, categoryId, entryDate }, today);
  const shown = submitted ? errors : {};
  const paise = parseRupeesToPaise(amount);

  const offerName =
    !editing && !quickItemId && category && paise !== null
      ? quickItemOffer(
          note,
          quickItems.map((q) => q.name),
        )
      : null;

  const changed =
    !editing ||
    categoryId !== expense.categoryId ||
    paise !== expense.amountPaise ||
    note.trim() !== (expense.note ?? '') ||
    entryDate !== expense.entryDate;

  function pickCategory(id: string) {
    if (id === categoryId) return;
    setCategoryId(id);
    setQuickItemId(null);
    setSaveAsQuickItem(false);
  }

  function pickQuickItem(item: QuickItem) {
    setQuickItemId(item.id);
    setNote(item.name);
    if (item.defaultAmountPaise) setAmount(paiseToInput(item.defaultAmountPaise));
    else amountRef.current?.focus(); // no default: the amount is the next thing to type
  }

  /** Returns true when saved. */
  function save(): boolean {
    setSubmitted(true);
    if (Object.keys(errors).length > 0 || !category || paise === null) return false;

    if (editing) {
      saveExpense(expense.id, { categoryId: category.id, amountPaise: paise, note, entryDate });
      return true;
    }
    if (saveAsQuickItem && offerName) {
      addQuickItem({ categoryId: category.id, name: offerName, defaultAmountPaise: paise });
    }
    addExpense({
      categoryId: category.id,
      categoryName: category.name,
      amountPaise: paise,
      note,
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
    setAmount('');
    setNote('');
    setQuickItemId(null);
    setSaveAsQuickItem(false);
    setSubmitted(false);
    amountRef.current?.focus();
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
          message={gone ? 'This expense was deleted on another phone.' : null}
        />

        <SectionLabel text="Category" />
        {categories.length === 0 ? (
          <View style={[styles.emptyCats, { borderColor: colors.outlineVariant }]}>
            <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
              You have no money categories yet.
            </Text>
            <Button compact onPress={() => router.push('/settings/categories')}>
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
                  {item.defaultAmountPaise
                    ? `${item.name} ${formatInr(item.defaultAmountPaise)}`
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

        <SectionLabel text="Amount" />
        <AmountInput
          ref={amountRef}
          value={amount}
          onChange={(value) => {
            setAmount(value);
            setSubmitted(false);
          }}
          error={shown.amount}
          autoFocus={!editing}
        />

        <TextField
          label="Note (optional)"
          value={note}
          onChangeText={setNote}
          maxLength={NOTE_MAX}
          autoCapitalize="sentences"
          left={<TextInput.Icon icon="note-text-outline" />}
        />

        <View style={styles.dateRow}>
          <DateChip value={entryDate} onChange={setEntryDate} error={shown.date} />
        </View>

        {offerName && paise !== null ? (
          <Chip
            icon={saveAsQuickItem ? 'check' : 'lightning-bolt-outline'}
            selected={saveAsQuickItem}
            showSelectedCheck={false}
            mode="outlined"
            onPress={() => setSaveAsQuickItem((v) => !v)}
            style={styles.offer}
            accessibilityLabel={`Also save ${offerName} ${formatInr(paise)} as a quick item`}
          >
            {`Save “${offerName} ${formatInr(paise)}” as a quick item`}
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
              removeExpense(expense);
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
            kind="money"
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

/** A category choice in the add sheet: its icon tile and name, tinted when selected. */
function CategoryPill({
  category,
  selected,
  onPress,
}: {
  category: Category;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={category.name}
      style={[
        styles.pill,
        {
          backgroundColor: selected ? tint(category.color, 0.14) : colors.surface,
          borderColor: selected ? category.color : colors.outlineVariant,
          borderWidth: selected ? 1.5 : StyleSheet.hairlineWidth,
        },
      ]}
    >
      <CategoryIcon icon={category.icon} color={category.color} size={30} />
      <Text variant="labelLarge" numberOfLines={1} style={{ color: colors.onSurface }}>
        {category.name}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: screenPadding, gap: spacing.sm, paddingBottom: spacing.xl },
  label: { marginTop: spacing.md },
  bleed: { marginHorizontal: -screenPadding },
  chipRow: { gap: spacing.sm, paddingHorizontal: screenPadding },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 48,
    paddingLeft: spacing.sm,
    paddingRight: spacing.lg,
    borderRadius: radius.fab,
  },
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
