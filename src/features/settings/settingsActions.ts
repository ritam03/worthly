/** User settings for screens (DATA_MODEL user_settings). Only src/db touches SQLite. */
import { db } from '@/db/client';
import { getUserSettings, updateUserSettings } from '@/db/repositories/userSettings';
import { formatInr } from '@/domain/money';
import { useLiveData } from '@/features/useLiveData';
import { useAuth } from '@/store/auth';
import { showSnackbar } from '@/store/snackbar';

/** Monthly income in paise, or null when not set (PRD US-M4). */
export function useMonthlyIncome(): number | null {
  const userId = useAuth((s) => s.userId);
  return useLiveData(() =>
    userId ? (getUserSettings(db, userId)?.monthlyIncomePaise ?? null) : null,
  );
}

export function saveMonthlyIncome(paise: number | null) {
  const userId = useAuth.getState().userId;
  if (!userId) throw new Error('Not signed in');
  updateUserSettings(db, userId, { monthlyIncomePaise: paise });
  showSnackbar({
    text: paise ? `Monthly income set to ${formatInr(paise)}` : 'Monthly income removed',
  });
}

/**
 * Whether this account finished (or skipped) onboarding (UX_FLOWS 4.10). Synced, so a second
 * phone does not ask again. `enabled` is false until the database is ready and a user is signed
 * in; then it reports true so nothing is gated.
 */
export function useOnboardingDone(enabled: boolean): boolean {
  const userId = useAuth((s) => s.userId);
  return useLiveData(() =>
    enabled && userId ? (getUserSettings(db, userId)?.onboardingCompleted ?? false) : true,
  );
}

export function completeOnboarding() {
  const userId = useAuth.getState().userId;
  if (!userId) return;
  updateUserSettings(db, userId, { onboardingCompleted: true });
}

/** Income from onboarding: saved quietly (the step itself says what happens). */
export function saveIncomeQuietly(paise: number | null) {
  const userId = useAuth.getState().userId;
  if (!userId) return;
  updateUserSettings(db, userId, { monthlyIncomePaise: paise });
}
