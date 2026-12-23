// LEX-94: bottom tabs from the Figma prototype: Library, Dictionary, Practice, Profile.
// Library (index) opens first after login.
import { Tabs } from 'expo-router/js-tabs';
import { StyleSheet, Text } from 'react-native';

import { colors } from '@/constants/colors';
import { en } from '@/i18n/en';

function TabIcon({ emoji, focused }: { emoji: string; focused: boolean }) {
  return <Text style={[styles.icon, !focused && styles.iconInactive]}>{emoji}</Text>;
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarLabelStyle: { fontSize: 12 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: en.tabs.library, tabBarIcon: ({ focused }) => <TabIcon emoji="📖" focused={focused} /> }}
      />
      <Tabs.Screen
        name="dictionary"
        options={{ title: en.tabs.dictionary, tabBarIcon: ({ focused }) => <TabIcon emoji="🔖" focused={focused} /> }}
      />
      <Tabs.Screen
        name="practice"
        options={{ title: en.tabs.practice, tabBarIcon: ({ focused }) => <TabIcon emoji="🧠" focused={focused} /> }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: en.tabs.profile, tabBarIcon: ({ focused }) => <TabIcon emoji="👤" focused={focused} /> }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  icon: { fontSize: 20 },
  iconInactive: { opacity: 0.45 },
});
