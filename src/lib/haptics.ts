/**
 * Light haptic feedback (UX_FLOWS §6): a success tap on Save, a selection tick on quick items.
 * Fire-and-forget: a phone without haptics (or with them turned off) simply feels nothing.
 */
import * as Haptics from 'expo-haptics';

export function hapticSaved(): void {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}

export function hapticSelect(): void {
  Haptics.selectionAsync().catch(() => {});
}
