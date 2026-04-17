import React, { useEffect, useState, useRef } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { AppState, AppStateStatus } from 'react-native';
import { useAppStore } from '../src/stores/appStore';
import LockScreen from '../src/components/LockScreen';
import i18n from '../src/i18n';

SplashScreen.preventAutoHideAsync();

// Kullanıcı kaç saniyeden fazla arka planda kalırsa kilit devreye girsin
const LOCK_AFTER_BACKGROUND_MS = 30_000; // 30 saniye

export default function RootLayout() {
  const loadData = useAppStore((s) => s.loadData);
  const isDarkMode = useAppStore((s) => s.isDarkMode);
  const settings = useAppStore((s) => s.settings);
  const isUnlocked = useAppStore((s) => s.isUnlocked);
  const setUnlocked = useAppStore((s) => s.setUnlocked);

  const [isReady, setIsReady] = useState(false);
  const appState = useRef(AppState.currentState);
  // Arka plana geçiş zamanını tut
  const backgroundedAt = useRef<number | null>(null);

  useEffect(() => {
    async function init() {
      try {
        await loadData();
        // Kayıtlı dil tercihini geri yükle
        const savedLang = useAppStore.getState().settings.language;
        if (savedLang && savedLang !== i18n.language) {
          await i18n.changeLanguage(savedLang);
        }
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

    // Başlangıç kilit durumu
    if (settings.isPinEnabled || settings.biometricEnabled) {
      setUnlocked(false);
    } else {
      setUnlocked(true);
    }

    const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      const prev = appState.current;

      // Arka plana geçince zamanı kaydet
      if (prev === 'active' && nextAppState.match(/inactive|background/)) {
        backgroundedAt.current = Date.now();
      }

      // Ön plana dönerken — sadece 30s+ geçtiyse kilitle
      if (prev.match(/inactive|background/) && nextAppState === 'active') {
        const elapsed = backgroundedAt.current
          ? Date.now() - backgroundedAt.current
          : Infinity;

        if (elapsed >= LOCK_AFTER_BACKGROUND_MS) {
          if (settings.isPinEnabled || settings.biometricEnabled) {
            setUnlocked(false);
          }
        }
        backgroundedAt.current = null;
      }

      appState.current = nextAppState;
    });

    return () => {
      subscription.remove();
    };
  }, [settings.isPinEnabled, settings.biometricEnabled, isReady]);

  if (!isReady) return null;

  // Güvenlik Flickering Önleme: Kilitliyken Stack'i (ana uygulamayı) hiç render etme.
  if (!isUnlocked && (settings.isPinEnabled || settings.biometricEnabled)) {
    return (
      <>
        <StatusBar style={isDarkMode ? 'light' : 'dark'} />
        <LockScreen
          onUnlock={() => setUnlocked(true)}
          isBiometricEnabled={settings.biometricEnabled}
        />
      </>
    );
  }

  return (
    <>
      <StatusBar style={isDarkMode ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="setup" />
        <Stack.Screen name="(tabs)" />
      </Stack>
    </>
  );
}
