import { eq } from 'drizzle-orm';

import { notifyLocalWrite } from '../changes';
import { created, touched } from '../clock';
import { userSettings, type UserSettings } from '../schema';
import type { AppDb } from '../types';

export type UserSettingsPatch = Partial<
  Pick<UserSettings, 'displayName' | 'monthlyIncomePaise' | 'onboardingCompleted'>
>;

/** One row per user, keyed by user_id (DATA_MODEL.md section 6). */
export function getUserSettings(db: AppDb, userId: string): UserSettings | undefined {
  return db.select().from(userSettings).where(eq(userSettings.userId, userId)).get();
}

/** Creates the row if it is missing (the server also creates one at sign-up). */
export function updateUserSettings(
  db: AppDb,
  userId: string,
  patch: UserSettingsPatch,
): UserSettings {
  const row = db
    .insert(userSettings)
    .values({ userId, ...patch, ...created() })
    .onConflictDoUpdate({ target: userSettings.userId, set: { ...patch, ...touched() } })
    .returning()
    .get();
  notifyLocalWrite();
  return row;
}
