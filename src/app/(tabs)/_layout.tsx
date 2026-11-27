import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ErrorBoundaryProps } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import { StyleSheet } from 'react-native';

import { CrashScreen } from '@/components/CrashScreen';
import { fontFamily, useAppTheme } from '@/theme';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

/** Filled icon when the tab is active, outlined when not. */
const tabs: { name: string; title: string; icon: IconName; activeIcon: IconName }[] = [
  { name: 'index', title: 'Home', icon: 'home-variant-outline', activeIcon: 'home-variant' },
  { name: 'money', title: 'Money', icon: 'wallet-outline', activeIcon: 'wallet' },
  { name: 'time', title: 'Time', icon: 'clock-outline', activeIcon: 'clock' },
  { name: 'insights', title: 'Insights', icon: 'chart-arc', activeIcon: 'chart-donut' },
  { name: 'settings', title: 'Settings', icon: 'cog-outline', activeIcon: 'cog' },
];

/** A crash in any screen below shows a calm retry screen instead of a raw error. */
export function ErrorBoundary(props: ErrorBoundaryProps) {
  return <CrashScreen {...props} />;
}

export default function TabLayout() {
  const theme = useAppTheme();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.outlineVariant,
          borderTopWidth: StyleSheet.hairlineWidth,
          elevation: 0,
        },
        tabBarLabelStyle: { fontFamily: fontFamily.medium, fontSize: 11, letterSpacing: 0.2 },
        // Headers blend into the screen (no shadow), with a large, left-aligned title.
        headerStyle: { backgroundColor: theme.colors.background },
        headerShadowVisible: false,
        headerTitleAlign: 'left',
        headerTitleStyle: { fontFamily: fontFamily.semibold, fontSize: 22, letterSpacing: -0.3 },
        headerTintColor: theme.colors.onSurface,
      }}
    >
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            // Home draws its own greeting header
            headerShown: tab.name !== 'index',
            tabBarIcon: ({ color, size, focused }) => (
              // React Navigation types `color` as any ColorValue (it can be null); the icon
              // only accepts a string, and tab tint colors are always strings here.
              <MaterialCommunityIcons
                name={focused ? tab.activeIcon : tab.icon}
                color={typeof color === 'string' ? color : undefined}
                size={size}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
