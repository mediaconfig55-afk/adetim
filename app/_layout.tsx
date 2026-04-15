import React, { useEffect, useState, useRef } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { AppState, AppStateStatus } from 'react-native';
import { useAppStore } from '../src/stores/appStore';
import LockScreen from '../src/components/LockScreen';
import '../src/i18n';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const loadData = useAppStore((s) => s.loadData);
  const isDarkMode = useAppStore((s) => s.isDarkMode);
  const settings = useAppStore((s) => s.settings);
  const isUnlocked = useAppStore((s) => s.isUnlocked);
  const setUnlocked = useAppStore((s) => s.setUnlocked);
  
  const [isReady, setIsReady] = useState(false);
  const appState = useRef(AppState.currentState);

  useEffect(() => {
    async function init() {
      try {
        await loadData();
      } catch (e) {
        console.error('Failed to load data:', e);
      } finally {
        setIsReady(true);
        await SplashScreen.hideAsync();
      }
    }
    init();
  }, []);

  useEffect(() => {
    if (!isReady) return;

    // Set initial lock state based on settings
    if (settings.isPinEnabled || settings.biometricEnabled) {
      setUnlocked(false);
    } else {
      setUnlocked(true);
    }

    const subscription = AppState.addEventListener('change', nextAppState => {
      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === 'active'
      ) {
        if (settings.isPinEnabled || settings.biometricEnabled) {
          setUnlocked(false);
        }
      }
      appState.current = nextAppState;
    });

    return () => {
      subscription.remove();
    };
  }, [settings.isPinEnabled, settings.biometricEnabled, isReady]);

  if (!isReady) return null;

  return (
    <>
      <StatusBar style={isDarkMode ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="setup" />
        <Stack.Screen name="(tabs)" />
      </Stack>

      {isReady && !isUnlocked && (settings.isPinEnabled || settings.biometricEnabled) && (
        <LockScreen 
          onUnlock={() => setUnlocked(true)}
          isBiometricEnabled={settings.biometricEnabled}
        />
      )}
    </>
  );
}
