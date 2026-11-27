import { Stack } from 'expo-router';

/** Signed-out users always land on Welcome first. */
export const unstable_settings = { initialRouteName: 'welcome' };

/** Signed-out screens. Each draws its own header (AuthScreen), so the stack has none. */
export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }} />;
}
