import { Stack } from 'expo-router';

/** Always start at step 1 (the group has no index route, so it must be named). */
export const unstable_settings = { initialRouteName: 'income' };

/** Onboarding (UX_FLOWS 4.10): income → categories → first budget and quick items. */
export default function OnboardingLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="income" />
      <Stack.Screen name="review" />
      <Stack.Screen name="first-budget" />
    </Stack>
  );
}
