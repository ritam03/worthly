import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Tabs } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';

import { useAppTheme } from '@/theme';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

const tabs: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'Home', icon: 'home-variant' },
  { name: 'money', title: 'Money', icon: 'cash' },
  { name: 'time', title: 'Time', icon: 'clock-outline' },
  { name: 'insights', title: 'Insights', icon: 'chart-donut' },
  { name: 'settings', title: 'Settings', icon: 'cog-outline' },
];

export default function TabLayout() {
  const theme = useAppTheme();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
        tabBarStyle: { backgroundColor: theme.colors.surface },
        headerStyle: { backgroundColor: theme.colors.surface },
        headerTintColor: theme.colors.onSurface,
      }}
    >
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color, size }) => (
              // React Navigation types `color` as any ColorValue (it can be null); the icon
              // only accepts a string, and tab tint colors are always strings here.
              <MaterialCommunityIcons
                name={tab.icon}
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
