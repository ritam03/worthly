import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Chip, Dialog, Portal, RadioButton, Text } from 'react-native-paper';

import { CategoryIcon } from '@/components/CategoryIcon';
import { FormMessage } from '@/components/FormMessage';
import { PrimaryButton } from '@/components/PrimaryButton';
import { TextField } from '@/components/TextField';
import type { QuickItem } from '@/db/schema';
import { categoryNameError, quickItemSuggestions } from '@/domain/categories';
import { formatDuration, formatInr } from '@/domain/money';
import {
  addCategory,
  addQuickItem,
  removeCategory,
  removeCategoryMovingEntries,
  saveCategory,
  setCategoryArchived,
  useCategoryDetails,
  useCategoryNames,
  type CategoryKind,
} from '@/features/categories/categoryActions';
import { QuickItemDialog } from '@/features/categories/QuickItemDialog';
import { amountStyle, radius, screenPadding, spacing, useAppTheme } from '@/theme';
import {
  CATEGORY_COLORS,
  CATEGORY_ICONS,
  DEFAULT_COLOR,
  DEFAULT_ICON,
  tint,
} from '@/theme/categories';

/** Create or edit a category and its quick items (PRD US-C2, US-C3; UX_FLOWS 4.7). */
export default function CategoryEditorScreen() {
  const params = useLocalSearchParams<{ id: string; kind?: CategoryKind }>();
  // A fresh form per category: going from "new" to the saved category starts clean
  return <CategoryEditor key={params.id} id={params.id} kindParam={params.kind} />;
}

function CategoryEditor({ id, kindParam }: { id: string; kindParam?: CategoryKind }) {
  const { colors } = useAppTheme();
  const isNew = id === 'new';
  const details = useCategoryDetails(isNew ? undefined : id);
  const category = details?.category;
  const kind: CategoryKind = category?.kind ?? (kindParam === 'time' ? 'time' : 'money');
  const names = useCategoryNames(kind);

  // The database read is synchronous, so the category is already here on the first render.
  // Later live updates do not overwrite what the user is typing.
  const [name, setName] = useState(category?.name ?? '');
  const [icon, setIcon] = useState<string>(category?.icon ?? DEFAULT_ICON);
  const [color, setColor] = useState<string>(
    category?.color ?? (kind === 'time' ? '#6366F1' : DEFAULT_COLOR),
  );
  const [submitted, setSubmitted] = useState(false);
  const [itemDialog, setItemDialog] = useState<{ item?: QuickItem } | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // Deleted elsewhere (or a bad link): leave
  if (!isNew && !details) {
    return (
      <View style={[styles.flex, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: 'Category' }} />
      </View>
    );
  }

  const nameError = submitted ? categoryNameError(name, names, category?.id) : null;
  const changed =
    isNew ||
    (category && (name !== category.name || icon !== category.icon || color !== category.color));
  const accent = kind === 'time' ? colors.secondary : colors.primary;

  function save() {
    setSubmitted(true);
    if (categoryNameError(name, names, category?.id)) return;
    if (isNew) {
      const created = addCategory({ kind, name, icon, color });
      // Stay on the new category so its quick items can be added right away
      router.replace({ pathname: '/settings/category/[id]', params: { id: created.id } });
    } else if (category) {
      saveCategory(category.id, { name, icon, color });
      router.back();
    }
  }

  const suggestions = category
    ? quickItemSuggestions(
        kind,
        category.name,
        (details?.quickItems ?? []).map((q) => q.name),
      )
    : [];

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: isNew ? `New ${kind} category` : 'Edit category' }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.preview}>
          <CategoryIcon icon={icon} color={color} size={72} />
          <Text variant="titleLarge" numberOfLines={1}>
            {name.trim() || 'New category'}
          </Text>
          {category?.isArchived ? (
            <Text variant="labelMedium" style={{ color: colors.onSurfaceVariant }}>
              Archived
            </Text>
          ) : null}
        </View>

        <TextField
          label="Name"
          value={name}
          onChangeText={setName}
          error={nameError}
          autoCapitalize="words"
          maxLength={40}
          autoFocus={isNew}
        />

        <SectionTitle text="Icon" />
        <View style={styles.iconGrid}>
          {CATEGORY_ICONS.map((option) => {
            const selected = option === icon;
            return (
              <Pressable
                key={option}
                onPress={() => setIcon(option)}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={option.replace(/-/g, ' ')}
                style={[
                  styles.iconCell,
                  {
                    backgroundColor: selected ? tint(color, 0.18) : colors.surface,
                    borderColor: selected ? color : colors.outlineVariant,
                    borderWidth: selected ? 2 : StyleSheet.hairlineWidth,
                  },
                ]}
              >
                <MaterialCommunityIcons
                  name={option}
                  size={22}
                  color={selected ? color : colors.onSurfaceVariant}
                />
              </Pressable>
            );
          })}
        </View>

        <SectionTitle text="Color" />
        <View style={styles.colorRow}>
          {CATEGORY_COLORS.map((option) => {
            const selected = option.toLowerCase() === color.toLowerCase();
            return (
              <Pressable
                key={option}
                onPress={() => setColor(option)}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`Color ${option}`}
                style={[
                  styles.swatch,
                  {
                    backgroundColor: option,
                    borderColor: selected ? colors.onSurface : 'transparent',
                  },
                ]}
              >
                {selected ? (
                  <MaterialCommunityIcons name="check" size={18} color="#FFFFFF" />
                ) : null}
              </Pressable>
            );
          })}
        </View>

        <PrimaryButton
          onPress={save}
          disabled={!changed}
          buttonColor={accent}
          textColor={kind === 'time' ? colors.onSecondary : colors.onPrimary}
          style={styles.save}
        >
          {isNew ? 'Create category' : 'Save changes'}
        </PrimaryButton>

        {category && details ? (
          <>
            <SectionTitle text="Quick items" />
            <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
              {kind === 'money'
                ? 'One-tap presets when adding an expense, like Chai ₹15.'
                : 'One-tap presets when logging time, like Lunch 45m.'}
            </Text>
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.outlineVariant },
              ]}
            >
              {details.quickItems.map((item, index) => (
                <Pressable
                  key={item.id}
                  onPress={() => setItemDialog({ item })}
                  android_ripple={{ color: colors.surfaceVariant }}
                  style={[
                    styles.itemRow,
                    index < details.quickItems.length - 1 && {
                      borderBottomColor: colors.outlineVariant,
                      borderBottomWidth: StyleSheet.hairlineWidth,
                    },
                  ]}
                  accessibilityRole="button"
                >
                  <Text variant="bodyLarge" style={styles.flex} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text
                    variant="bodyMedium"
                    style={[amountStyle, { color: colors.onSurfaceVariant }]}
                  >
                    {kind === 'money'
                      ? item.defaultAmountPaise
                        ? formatInr(item.defaultAmountPaise)
                        : 'Any amount'
                      : item.defaultDurationMinutes
                        ? formatDuration(item.defaultDurationMinutes)
                        : 'Any time'}
                  </Text>
                  <MaterialCommunityIcons name="pencil-outline" size={18} color={colors.outline} />
                </Pressable>
              ))}
              <Pressable
                onPress={() => setItemDialog({})}
                android_ripple={{ color: colors.surfaceVariant }}
                style={styles.itemRow}
                accessibilityRole="button"
              >
                <MaterialCommunityIcons name="plus" size={20} color={accent} />
                <Text variant="labelLarge" style={{ color: accent }}>
                  Add quick item
                </Text>
              </Pressable>
            </View>

            {suggestions.length > 0 ? (
              <View style={styles.suggestions}>
                <Text variant="labelMedium" style={{ color: colors.onSurfaceVariant }}>
                  Suggestions
                </Text>
                <View style={styles.chips}>
                  {suggestions.map((s) => (
                    <Chip
                      key={s.name}
                      icon="plus"
                      compact
                      onPress={() =>
                        addQuickItem({
                          categoryId: category.id,
                          name: s.name,
                          defaultAmountPaise: s.amountPaise ?? null,
                          defaultDurationMinutes: s.durationMinutes ?? null,
                        })
                      }
                    >
                      {s.name}
                      {s.amountPaise ? ` ${formatInr(s.amountPaise)}` : ''}
                      {s.durationMinutes ? ` ${formatDuration(s.durationMinutes)}` : ''}
                    </Chip>
                  ))}
                </View>
              </View>
            ) : null}

            <SectionTitle text="Manage" />
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.outlineVariant },
              ]}
            >
              <ActionRow
                icon={category.isArchived ? 'archive-arrow-up-outline' : 'archive-outline'}
                title={category.isArchived ? 'Unarchive' : 'Archive'}
                subtitle={
                  category.isArchived
                    ? 'Show it again when adding entries'
                    : 'Hide it when adding entries. History stays.'
                }
                onPress={() => {
                  setCategoryArchived(category.id, !category.isArchived);
                  router.back();
                }}
              />
              <ActionRow
                icon="delete-outline"
                title="Delete category"
                subtitle={
                  details.entryCount === 0
                    ? 'It has no entries'
                    : `Its ${details.entryCount} ${details.entryCount === 1 ? 'entry moves' : 'entries move'} to another category`
                }
                danger
                last
                onPress={() => setDeleteOpen(true)}
              />
            </View>
          </>
        ) : null}
      </ScrollView>

      {category && details ? (
        <Portal>
          <QuickItemDialog
            visible={itemDialog !== null}
            onClose={() => setItemDialog(null)}
            kind={kind}
            categoryId={category.id}
            categoryName={category.name}
            item={itemDialog?.item}
            siblings={details.quickItems}
          />
          <DeleteCategoryDialog
            visible={deleteOpen}
            onClose={() => setDeleteOpen(false)}
            categoryId={category.id}
            categoryName={category.name}
            entryCount={details.entryCount}
            targets={details.moveTargets}
            isArchived={category.isArchived}
          />
        </Portal>
      ) : null}
    </View>
  );
}

/**
 * US-C2: deleting never loses history. With entries, choose a category to move them to, or
 * archive instead. Without entries, a simple confirmation.
 */
function DeleteCategoryDialog({
  visible,
  onClose,
  categoryId,
  categoryName,
  entryCount,
  targets,
  isArchived,
}: {
  visible: boolean;
  onClose: () => void;
  categoryId: string;
  categoryName: string;
  entryCount: number;
  targets: { id: string; name: string; icon: string; color: string }[];
  isArchived: boolean;
}) {
  const { colors } = useAppTheme();
  const [targetId, setTargetId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const hasEntries = entryCount > 0;
  const entries = `${entryCount} ${entryCount === 1 ? 'entry' : 'entries'}`;

  function finish(action: () => void) {
    try {
      action();
      onClose();
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    }
  }

  return (
    <Dialog visible={visible} onDismiss={onClose}>
      <Dialog.Icon icon="delete-outline" color={colors.error} />
      <Dialog.Title style={styles.center}>Delete {categoryName}?</Dialog.Title>
      <Dialog.Content style={styles.dialogContent}>
        <FormMessage message={error} />
        {hasEntries ? (
          <>
            <Text variant="bodyMedium">
              {categoryName} has {entries}. Move {entryCount === 1 ? 'it' : 'them'} to:
            </Text>
            {targets.length === 0 ? (
              <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                There is no other category to move them to. Archive it instead, or create another
                category first.
              </Text>
            ) : (
              <ScrollView style={styles.targetList}>
                <RadioButton.Group value={targetId ?? ''} onValueChange={setTargetId}>
                  {targets.map((t) => (
                    <Pressable
                      key={t.id}
                      onPress={() => setTargetId(t.id)}
                      style={styles.targetRow}
                    >
                      <RadioButton value={t.id} />
                      <CategoryIcon icon={t.icon} color={t.color} size={28} />
                      <Text variant="bodyLarge" numberOfLines={1} style={styles.flex}>
                        {t.name}
                      </Text>
                    </Pressable>
                  ))}
                </RadioButton.Group>
              </ScrollView>
            )}
          </>
        ) : (
          <Text variant="bodyMedium">
            It has no entries. Its quick items and budget are removed too.
          </Text>
        )}
      </Dialog.Content>
      <Dialog.Actions style={styles.dialogActions}>
        <Button onPress={onClose}>Cancel</Button>
        {hasEntries && !isArchived ? (
          <Button onPress={() => finish(() => setCategoryArchived(categoryId, true))}>
            Archive instead
          </Button>
        ) : null}
        <Button
          textColor={colors.error}
          disabled={hasEntries && !targetId}
          onPress={() =>
            finish(() =>
              hasEntries && targetId
                ? removeCategoryMovingEntries(categoryId, targetId)
                : removeCategory(categoryId),
            )
          }
        >
          {hasEntries ? 'Move and delete' : 'Delete'}
        </Button>
      </Dialog.Actions>
    </Dialog>
  );
}

function ActionRow({
  icon,
  title,
  subtitle,
  onPress,
  danger = false,
  last = false,
}: {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  title: string;
  subtitle: string;
  onPress: () => void;
  danger?: boolean;
  last?: boolean;
}) {
  const { colors } = useAppTheme();
  const color = danger ? colors.error : colors.onSurface;
  return (
    <Pressable
      onPress={onPress}
      android_ripple={{ color: colors.surfaceVariant }}
      style={[
        styles.actionRow,
        !last && {
          borderBottomColor: colors.outlineVariant,
          borderBottomWidth: StyleSheet.hairlineWidth,
        },
      ]}
      accessibilityRole="button"
    >
      <MaterialCommunityIcons name={icon} size={22} color={color} />
      <View style={styles.flex}>
        <Text variant="titleSmall" style={{ color }}>
          {title}
        </Text>
        <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
          {subtitle}
        </Text>
      </View>
    </Pressable>
  );
}

function SectionTitle({ text }: { text: string }) {
  const { colors } = useAppTheme();
  return (
    <Text variant="labelLarge" style={[styles.section, { color: colors.onSurfaceVariant }]}>
      {text.toUpperCase()}
    </Text>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: screenPadding, paddingBottom: spacing.xxl * 2, gap: spacing.md },
  preview: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg },
  section: { marginTop: spacing.lg, letterSpacing: 0.8 },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  iconCell: {
    width: 48,
    height: 48,
    borderRadius: radius.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  swatch: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  save: { marginTop: spacing.lg },
  card: {
    borderRadius: radius.card + 4,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    minHeight: 52,
  },
  suggestions: { gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 60,
  },
  center: { textAlign: 'center' },
  dialogContent: { gap: spacing.md },
  dialogActions: { flexWrap: 'wrap', justifyContent: 'flex-end' },
  targetList: { maxHeight: 260 },
  targetRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 48 },
});
