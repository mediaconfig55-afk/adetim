import React from 'react';
import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, View, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppStore } from '../../src/stores/appStore';
import { getActiveTheme, LightTheme, DarkTheme, VIPColors, CyclePhaseColors } from '../../src/themes';

export default function TabLayout() {
  const { t } = useTranslation();
  const isDarkMode = useAppStore((s) => s.isDarkMode);
  const settings = useAppStore((s) => s.settings);
  const theme = getActiveTheme(isDarkMode, settings?.theme || 'default');
  const insets = useSafeAreaInsets();

  // Safe area bottom padding - ensures tab bar doesn't overlap with Android nav buttons
  const bottomPadding = Math.max(insets.bottom, Platform.OS === 'android' ? 8 : 0);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: theme.tabBar,
          borderTopColor: theme.tabBarBorder,
          borderTopWidth: 1,
          height: 64 + bottomPadding,
          paddingBottom: bottomPadding + 6,
          paddingTop: 8,
          elevation: 0,
          shadowOpacity: 0,
        },
        tabBarActiveTintColor: theme.tabBarActive,
        tabBarInactiveTintColor: theme.tabBarInactive,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          letterSpacing: 0.2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('tabs.home'),
          tabBarIcon: ({ color, focused }) => (
            <View style={focused ? [styles.activeIconContainer, { backgroundColor: theme.tabBarActive + '15' }] : undefined}>
              <MaterialCommunityIcons
                name={focused ? 'home' : 'home-outline'}
                size={24}
                color={color}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: t('tabs.calendar'),
          tabBarIcon: ({ color, focused }) => (
            <View style={focused ? [styles.activeIconContainer, { backgroundColor: theme.tabBarActive + '15' }] : undefined}>
              <MaterialCommunityIcons
                name={focused ? 'calendar-month' : 'calendar-month-outline'}
                size={24}
                color={color}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="log"
        options={{
          title: '',
          tabBarIcon: ({ color, focused }) => (
            <View style={styles.centerButton}>
              <View style={[
                styles.centerButtonInner, 
                { backgroundColor: theme.primary, shadowColor: theme.primary },
                focused && { backgroundColor: theme.primaryDark, transform: [{ scale: 1.05 }] }
              ]}>
                <MaterialCommunityIcons name="plus" size={26} color="#FFF" />
              </View>
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: t('tabs.stats'),
          tabBarIcon: ({ color, focused }) => (
            <View style={focused ? [styles.activeIconContainer, { backgroundColor: theme.tabBarActive + '15' }] : undefined}>
              <MaterialCommunityIcons
                name={focused ? 'chart-arc' : 'chart-line-variant'}
                size={24}
                color={color}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t('tabs.settings'),
          tabBarIcon: ({ color, focused }) => (
            <View style={focused ? [styles.activeIconContainer, { backgroundColor: theme.tabBarActive + '15' }] : undefined}>
              <MaterialCommunityIcons
                name={focused ? 'cog' : 'cog-outline'}
                size={24}
                color={color}
              />
            </View>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  activeIconContainer: {
    borderRadius: 12,
    padding: 4,
  },
  centerButton: {
    position: 'relative',
    top: -12,
  },
  centerButtonInner: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
});
