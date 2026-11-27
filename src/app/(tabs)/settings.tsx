import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { formatDistanceToNow } from 'date-fns';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Dialog, List, Portal, RadioButton, Text, TextInput } from 'react-native-paper';

import { BrandMark, TAGLINE } from '@/components/BrandMark';
import { FormMessage } from '@/components/FormMessage';
import { formatInr } from '@/domain/money';
import { syncLabel } from '@/domain/syncLabel';
import { deleteAccount, signOut } from '@/features/auth/authService';
import { shareExport } from '@/features/settings/exportData';
import { IncomeDialog } from '@/features/settings/IncomeDialog';
import { useMonthlyIncome } from '@/features/settings/settingsActions';
import { getSyncCounts, isOnline, syncNow } from '@/features/sync-status/syncService';
import { useAuth } from '@/store/auth';
import { showSnackbar } from '@/store/snackbar';
import { useSyncStatus } from '@/store/syncStatus';
import { useThemePreference, type ThemePreference } from '@/store/themePreference';
import { radius, screenPadding, spacing, useAppTheme, type AppTheme } from '@/theme';

export default function SettingsScreen() {
  const theme = useAppTheme();
  const { colors } = theme;
  const { displayName, email } = useAuth();
  const sync = useSyncStatus();
  const label = syncLabel(sync.badge, sync.pending, sync.needsAttention);
  const version = Constants.expoConfig?.version ?? '';

  const [syncing, setSyncing] = useState(false);
  const [signOutPending, setSignOutPending] = useState<number | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [incomeOpen, setIncomeOpen] = useState(false);
  const income = useMonthlyIncome();
  const themePref = useThemePreference();
  const [themeOpen, setThemeOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  async function requestSignOut() {
    const { pending, needsAttention } = getSyncCounts();
    const unsynced = pending + needsAttention;
    if (unsynced > 0)
      setSignOutPending(unsynced); // PRD D9: warn before discarding
    else await signOut();
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <Card theme={theme}>
        <View style={styles.profile}>
          <View style={[styles.avatar, { backgroundColor: colors.primaryContainer }]}>
            <Text variant="titleLarge" style={{ color: colors.onPrimaryContainer }}>
              {(displayName ?? email ?? '?').trim().charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.profileText}>
            <Text variant="titleMedium">{displayName ?? 'Your account'}</Text>
            <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
              {email}
            </Text>
          </View>
        </View>
      </Card>

      <SectionTitle text="Personalize" />
      <Card theme={theme} padded={false}>
        <List.Item
          title="Categories & quick items"
          description="Money and time categories, icons, presets"
          left={(p) => <List.Icon {...p} icon="shape-outline" />}
          right={(p) => <List.Icon {...p} icon="chevron-right" />}
          onPress={() => router.push('/settings/categories')}
        />
        <List.Item
          title="Budgets"
          description="Monthly limits per category and overall"
          left={(p) => <List.Icon {...p} icon="chart-donut-variant" />}
          right={(p) => <List.Icon {...p} icon="chevron-right" />}
          onPress={() => router.push('/settings/budgets')}
        />
        <List.Item
          title="Monthly income"
          description={income ? `${formatInr(income)} a month` : 'Not set · see how much you save'}
          left={(p) => <List.Icon {...p} icon="cash-plus" />}
          right={(p) => <List.Icon {...p} icon="chevron-right" />}
          onPress={() => setIncomeOpen(true)}
        />
      </Card>

      <SectionTitle text="App" />
      <Card theme={theme} padded={false}>
        <List.Item
          title="Theme"
          description={THEME_LABELS[themePref.preference]}
          left={(p) => <List.Icon {...p} icon="theme-light-dark" />}
          right={(p) => <List.Icon {...p} icon="chevron-right" />}
          onPress={() => setThemeOpen(true)}
        />
        <List.Item
          title="Privacy policy"
          description="What Worthly stores and how to export or delete it"
          left={(p) => <List.Icon {...p} icon="shield-lock-outline" />}
          right={(p) => <List.Icon {...p} icon="chevron-right" />}
          onPress={() => router.push('/settings/privacy')}
        />
        <List.Item
          title="Export data (CSV)"
          description="Every expense and time entry, for Sheets or Excel"
          disabled={exporting}
          left={(p) => <List.Icon {...p} icon="file-export-outline" />}
          onPress={async () => {
            setExporting(true);
            const result = await shareExport();
            setExporting(false);
            if (!result.ok) showSnackbar({ text: result.message });
          }}
        />
      </Card>

      <SectionTitle text="Sync" />
      <Card theme={theme}>
        <View style={styles.syncRow}>
          <MaterialCommunityIcons
            name={label.icon as never}
            size={24}
            color={sync.badge === 'attention' ? colors.warning : colors.primary}
          />
          <View style={styles.flex}>
            <Text variant="titleSmall">{label.title}</Text>
            {label.detail ? (
              <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                {label.detail}
              </Text>
            ) : null}
            {sync.lastSyncedAt ? (
              <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                Last synced {formatDistanceToNow(new Date(sync.lastSyncedAt), { addSuffix: true })}
              </Text>
            ) : null}
          </View>
        </View>
        <Button
          mode="contained-tonal"
          icon="sync"
          loading={syncing}
          disabled={syncing}
          style={styles.syncButton}
          onPress={async () => {
            setSyncing(true);
            await syncNow();
            setSyncing(false);
          }}
        >
          Sync now
        </Button>
      </Card>

      <SectionTitle text="Account" />
      <Card theme={theme} padded={false}>
        <List.Item
          title="Sign out"
          description="Your data stays safe in the cloud"
          left={(p) => <List.Icon {...p} icon="logout" />}
          onPress={requestSignOut}
        />
        <List.Item
          title="Delete account"
          titleStyle={{ color: colors.error }}
          description="Permanently erase your account and data"
          left={(p) => <List.Icon {...p} icon="delete-outline" color={colors.error} />}
          onPress={() => setDeleteOpen(true)}
        />
      </Card>

      <View style={styles.about}>
        <BrandMark size={28} withWordmark />
        <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
          {TAGLINE}
        </Text>
        <Text variant="labelSmall" style={{ color: colors.outline }}>
          Version {version}
        </Text>
      </View>

      <Portal>
        <Dialog visible={signOutPending !== null} onDismiss={() => setSignOutPending(null)}>
          <Dialog.Icon icon="cloud-alert-outline" />
          <Dialog.Title style={styles.center}>Sign out anyway?</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              You have {signOutPending} {signOutPending === 1 ? 'change' : 'changes'} not yet
              synced. Signing out removes them from this phone.
            </Text>
          </Dialog.Content>
          <Dialog.Actions style={styles.dialogActions}>
            {isOnline() ? (
              <Button
                mode="contained"
                onPress={async () => {
                  setSignOutPending(null);
                  await syncNow();
                }}
              >
                Sync now
              </Button>
            ) : null}
            <Button onPress={() => setSignOutPending(null)}>Cancel</Button>
            <Button
              textColor={colors.error}
              onPress={async () => {
                setSignOutPending(null);
                await signOut();
              }}
            >
              Sign out and discard
            </Button>
          </Dialog.Actions>
        </Dialog>
        <DeleteAccountDialog visible={deleteOpen} onClose={() => setDeleteOpen(false)} />
        <Dialog visible={themeOpen} onDismiss={() => setThemeOpen(false)}>
          <Dialog.Title>Theme</Dialog.Title>
          <Dialog.Content>
            <RadioButton.Group
              value={themePref.preference}
              onValueChange={(value) => {
                themePref.setPreference(value as ThemePreference);
                setThemeOpen(false);
              }}
            >
              {(Object.keys(THEME_LABELS) as ThemePreference[]).map((value) => (
                <RadioButton.Item key={value} value={value} label={THEME_LABELS[value]} />
              ))}
            </RadioButton.Group>
          </Dialog.Content>
        </Dialog>
        <IncomeDialog visible={incomeOpen} onClose={() => setIncomeOpen(false)} current={income} />
      </Portal>
    </ScrollView>
  );
}

const THEME_LABELS: Record<ThemePreference, string> = {
  system: 'Same as phone',
  light: 'Light',
  dark: 'Dark',
};

/** Deliberate, two-step confirmation: type DELETE (US-A6). */
function DeleteAccountDialog({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useAppTheme();
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const close = () => {
    setTyped('');
    setError(null);
    onClose();
  };

  return (
    <Dialog visible={visible} onDismiss={busy ? undefined : close}>
      <Dialog.Icon icon="alert-outline" color={colors.error} />
      <Dialog.Title style={styles.center}>Delete your account?</Dialog.Title>
      <Dialog.Content style={styles.dialogContent}>
        <Text variant="bodyMedium">
          This permanently erases your account and every expense, time entry, budget and category,
          on all your phones. It cannot be undone.
        </Text>
        <FormMessage message={error} />
        <TextInput
          mode="outlined"
          label='Type "DELETE" to confirm'
          value={typed}
          onChangeText={setTyped}
          autoCapitalize="characters"
          autoCorrect={false}
        />
      </Dialog.Content>
      <Dialog.Actions>
        <Button onPress={close} disabled={busy}>
          Cancel
        </Button>
        <Button
          textColor={colors.error}
          loading={busy}
          disabled={typed.trim() !== 'DELETE' || busy}
          onPress={async () => {
            setBusy(true);
            setError(null);
            const result = await deleteAccount();
            setBusy(false);
            if (!result.ok) setError(result.message);
            else close();
          }}
        >
          Delete forever
        </Button>
      </Dialog.Actions>
    </Dialog>
  );
}

function SectionTitle({ text }: { text: string }) {
  const { colors } = useAppTheme();
  return (
    <Text variant="labelLarge" style={[styles.sectionTitle, { color: colors.onSurfaceVariant }]}>
      {text.toUpperCase()}
    </Text>
  );
}

function Card({
  children,
  theme,
  padded = true,
}: {
  children: React.ReactNode;
  theme: AppTheme;
  padded?: boolean;
}) {
  return (
    <View
      style={[
        styles.card,
        padded && styles.cardPadded,
        { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: screenPadding, paddingBottom: spacing.xxl * 2, gap: spacing.sm },
  card: {
    borderRadius: radius.card + 4,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  cardPadded: { padding: spacing.lg },
  profile: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileText: { flex: 1, gap: 2 },
  sectionTitle: { marginTop: spacing.lg, marginLeft: spacing.xs, letterSpacing: 0.8 },
  syncRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  flex: { flex: 1, gap: 2 },
  syncButton: { marginTop: spacing.lg, borderRadius: radius.card },
  about: { alignItems: 'center', gap: spacing.xs, marginTop: spacing.xxl },
  center: { textAlign: 'center' },
  dialogContent: { gap: spacing.md },
  dialogActions: { flexWrap: 'wrap', justifyContent: 'flex-end' },
});
