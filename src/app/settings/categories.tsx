import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Button, FAB, IconButton, SegmentedButtons, Text } from 'react-native-paper';

import { CategoryIcon } from '@/components/CategoryIcon';
import { EmptyState } from '@/components/EmptyState';
import type { CategoryWithCounts } from '@/db/repositories/categories';
import { duplicateGroups } from '@/domain/categories';
import {
  saveCategoryOrder,
  removeCategoryMovingEntries,
  useCategoryList,
  type CategoryKind,
} from '@/features/categories/categoryActions';
import { showSnackbar } from '@/store/snackbar';
import { radius, screenPadding, spacing, useAppTheme } from '@/theme';

/** Settings → Categories (UX_FLOWS 4.7): Money | Time lists, reorder, archived, add. */
export default function CategoriesScreen() {
  const { colors } = useAppTheme();
  const params = useLocalSearchParams<{ kind?: CategoryKind }>();
  const [kind, setKind] = useState<CategoryKind>(params.kind === 'time' ? 'time' : 'money');
  const { active, archived } = useCategoryList(kind);
  // Same name made on two phones while offline (DATA_MODEL §3): offer to merge into the oldest
  const duplicates = duplicateGroups([...active, ...archived]);
  const [reorderIds, setReorderIds] = useState<string[] | null>(null);
  const reordering = reorderIds !== null;

  const ordered = reordering
    ? reorderIds.map((id) => active.find((c) => c.id === id)).filter((c) => c !== undefined)
    : active;

  function move(index: number, delta: -1 | 1) {
    setReorderIds((ids) => {
      if (!ids) return ids;
      const next = [...ids];
      const target = index + delta;
      if (target < 0 || target >= next.length) return ids;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          title: 'Categories',
          headerRight: () =>
            active.length > 1 ? (
              <Button
                compact
                onPress={() => {
                  if (reordering) {
                    saveCategoryOrder(reorderIds);
                    setReorderIds(null);
                  } else setReorderIds(active.map((c) => c.id));
                }}
              >
                {reordering ? 'Done' : 'Reorder'}
              </Button>
            ) : null,
        }}
      />
      <View style={styles.switch}>
        <SegmentedButtons
          value={kind}
          onValueChange={(value) => {
            setReorderIds(null);
            setKind(value as CategoryKind);
          }}
          buttons={[
            { value: 'money', label: 'Money', icon: 'wallet-outline' },
            { value: 'time', label: 'Time', icon: 'clock-outline' },
          ]}
        />
      </View>

      {active.length === 0 && archived.length === 0 ? (
        <EmptyState
          tone={kind === 'time' ? 'time' : 'money'}
          icon="shape-outline"
          title="No categories yet"
          message="Categories group your entries, like Food or Sleep. Add your first one."
        />
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {duplicates.map(([keep, ...copies]) => (
            <View
              key={keep!.id}
              style={[styles.dupe, { backgroundColor: colors.tertiaryContainer }]}
            >
              <MaterialCommunityIcons
                name="content-duplicate"
                size={20}
                color={colors.onTertiaryContainer}
              />
              <Text
                variant="bodyMedium"
                style={[styles.flex, { color: colors.onTertiaryContainer }]}
              >
                {`You have ${copies.length + 1} categories named ${keep!.name}, probably from two phones. Merge them to keep one.`}
              </Text>
              <Button
                compact
                textColor={colors.onTertiaryContainer}
                onPress={() => {
                  // Moves every entry and quick item into the oldest, then removes the copies
                  for (const copy of copies) removeCategoryMovingEntries(copy.id, keep!.id);
                  showSnackbar({ text: `Merged into ${keep!.name}` });
                }}
              >
                Merge
              </Button>
            </View>
          ))}
          <Text variant="bodySmall" style={[styles.hint, { color: colors.onSurfaceVariant }]}>
            {reordering
              ? 'Move categories up or down. The add screen shows them in this order.'
              : kind === 'money'
                ? 'Where your money goes. Tap one to edit it and its quick items.'
                : 'Where your hours go. Tap one to edit it and its quick items.'}
          </Text>
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.outlineVariant },
            ]}
          >
            {ordered.map((category, index) => (
              <CategoryRow
                key={category.id}
                category={category}
                last={index === ordered.length - 1}
                reorder={
                  reordering
                    ? {
                        canUp: index > 0,
                        canDown: index < ordered.length - 1,
                        up: () => move(index, -1),
                        down: () => move(index, 1),
                      }
                    : undefined
                }
              />
            ))}
          </View>

          {archived.length > 0 && !reordering ? (
            <>
              <Text
                variant="labelLarge"
                style={[styles.section, { color: colors.onSurfaceVariant }]}
              >
                ARCHIVED
              </Text>
              <Text variant="bodySmall" style={[styles.hint, { color: colors.onSurfaceVariant }]}>
                Hidden when adding entries. Their history stays in your insights.
              </Text>
              <View
                style={[
                  styles.card,
                  { backgroundColor: colors.surface, borderColor: colors.outlineVariant },
                ]}
              >
                {archived.map((category, index) => (
                  <CategoryRow
                    key={category.id}
                    category={category}
                    last={index === archived.length - 1}
                  />
                ))}
              </View>
            </>
          ) : null}
        </ScrollView>
      )}

      {reordering ? null : (
        <FAB
          icon="plus"
          label="New category"
          style={[
            styles.fab,
            { backgroundColor: kind === 'time' ? colors.secondary : colors.primary },
          ]}
          color={kind === 'time' ? colors.onSecondary : colors.onPrimary}
          onPress={() =>
            router.push({ pathname: '/settings/category/[id]', params: { id: 'new', kind } })
          }
        />
      )}
    </View>
  );
}

type Reorder = { canUp: boolean; canDown: boolean; up: () => void; down: () => void };

function CategoryRow({
  category,
  last,
  reorder,
}: {
  category: CategoryWithCounts;
  last: boolean;
  reorder?: Reorder;
}) {
  const { colors } = useAppTheme();
  const subtitle = category.isArchived
    ? 'Archived'
    : category.quickItemCount === 0
      ? 'No quick items yet'
      : `${category.quickItemCount} quick ${category.quickItemCount === 1 ? 'item' : 'items'}`;

  return (
    <Pressable
      disabled={!!reorder}
      onPress={() =>
        router.push({ pathname: '/settings/category/[id]', params: { id: category.id } })
      }
      android_ripple={{ color: colors.surfaceVariant }}
      style={[
        styles.row,
        !last && {
          borderBottomColor: colors.outlineVariant,
          borderBottomWidth: StyleSheet.hairlineWidth,
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${category.name}, ${subtitle}`}
    >
      <CategoryIcon icon={category.icon} color={category.color} muted={category.isArchived} />
      <View style={styles.rowText}>
        <Text variant="titleSmall" numberOfLines={1}>
          {category.name}
        </Text>
        <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
          {subtitle}
        </Text>
      </View>
      {reorder ? (
        <View style={styles.arrows}>
          <IconButton
            icon="chevron-up"
            disabled={!reorder.canUp}
            onPress={reorder.up}
            accessibilityLabel={`Move ${category.name} up`}
          />
          <IconButton
            icon="chevron-down"
            disabled={!reorder.canDown}
            onPress={reorder.down}
            accessibilityLabel={`Move ${category.name} down`}
          />
        </View>
      ) : (
        <MaterialCommunityIcons name="chevron-right" size={22} color={colors.outline} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  dupe: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.card,
  },
  flex: { flex: 1 },
  switch: { paddingHorizontal: screenPadding, paddingTop: spacing.sm, paddingBottom: spacing.md },
  list: { paddingHorizontal: screenPadding, paddingBottom: 120, gap: spacing.sm },
  hint: { marginHorizontal: spacing.xs },
  section: { marginTop: spacing.lg, marginLeft: spacing.xs, letterSpacing: 0.8 },
  card: {
    borderRadius: radius.card + 4,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    minHeight: 64,
    paddingVertical: spacing.sm,
  },
  rowText: { flex: 1, gap: 2 },
  arrows: { flexDirection: 'row' },
  fab: { position: 'absolute', right: spacing.lg, bottom: spacing.xl, borderRadius: radius.fab },
});
