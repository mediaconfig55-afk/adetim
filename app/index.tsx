import React, { useEffect, useCallback } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  withDelay,
  withSpring,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppStore } from '../src/stores/appStore';
import { useTranslation } from 'react-i18next';

const { width, height } = Dimensions.get('window');

export default function SplashIndex() {
  const router = useRouter();
  const settings = useAppStore((s) => s.settings);
  const { t } = useTranslation();

  const logoScale = useSharedValue(0.3);
  const logoOpacity = useSharedValue(0);
  const titleOpacity = useSharedValue(0);
  const titleTranslateY = useSharedValue(20);
  const subtitleOpacity = useSharedValue(0);
  const ringScale = useSharedValue(0);
  const ringOpacity = useSharedValue(0);
  const ring2Scale = useSharedValue(0);
  const ring2Opacity = useSharedValue(0);
  const glowOpacity = useSharedValue(0);
  const particleScale = useSharedValue(0);

  const navigate = useCallback(() => {
    if (settings.onboardingComplete) {
      router.replace('/(tabs)');
    } else {
      router.replace('/onboarding');
    }
  }, [settings.onboardingComplete]);

  useEffect(() => {
    // Logo animasyonu
    logoOpacity.value = withTiming(1, { duration: 600 });
    logoScale.value = withSpring(1, { damping: 12, stiffness: 100 });

    // Glow efekti
    glowOpacity.value = withDelay(200, withSequence(
      withTiming(0.8, { duration: 600 }),
      withTiming(0.3, { duration: 800 }),
      withTiming(0.6, { duration: 600 })
    ));

    // Parlayan halka 1
    ringScale.value = withDelay(300, withTiming(2.5, { duration: 1200, easing: Easing.out(Easing.ease) }));
    ringOpacity.value = withDelay(300, withSequence(
      withTiming(0.6, { duration: 400 }),
      withTiming(0, { duration: 800 })
    ));

    // Parlayan halka 2
    ring2Scale.value = withDelay(600, withTiming(3, { duration: 1200, easing: Easing.out(Easing.ease) }));
    ring2Opacity.value = withDelay(600, withSequence(
      withTiming(0.4, { duration: 400 }),
      withTiming(0, { duration: 800 })
    ));

    // Parçacık efekti
    particleScale.value = withDelay(400, withSpring(1, { damping: 8, stiffness: 60 }));

    // Başlık
    titleOpacity.value = withDelay(500, withTiming(1, { duration: 600 }));
    titleTranslateY.value = withDelay(500, withSpring(0, { damping: 15 }));

    // Alt başlık
    subtitleOpacity.value = withDelay(800, withTiming(1, { duration: 600 }));

    // Navigasyon
    const timer = setTimeout(() => {
      navigate();
    }, 2500);

    return () => clearTimeout(timer);
  }, []); // Sadece mount'ta bir kez çalışsın — navigate değişse bile timer resetlenmesin

  const logoAnimStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  const ringAnimStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value,
    transform: [{ scale: ringScale.value }],
  }));

  const ring2AnimStyle = useAnimatedStyle(() => ({
    opacity: ring2Opacity.value,
    transform: [{ scale: ring2Scale.value }],
  }));

  const titleAnimStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: titleTranslateY.value }],
  }));

  const subtitleAnimStyle = useAnimatedStyle(() => ({
    opacity: subtitleOpacity.value,
  }));

  const glowAnimStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  return (
    <LinearGradient
      colors={['#1A1525', '#2D1F3D', '#1A1525']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      {/* Dekoratif daireler */}
      <View style={[styles.decorCircle, styles.decorCircle1]} />
      <View style={[styles.decorCircle, styles.decorCircle2]} />
      <View style={[styles.decorCircle, styles.decorCircle3]} />

      {/* Rose glow */}
      <Animated.View style={[styles.glow, glowAnimStyle]} />

      <View style={styles.content}>
        {/* Parlayan halkalar */}
        <Animated.View style={[styles.ring, ringAnimStyle]} />
        <Animated.View style={[styles.ring, styles.ringGold, ring2AnimStyle]} />

        {/* Logo ikonu */}
        <Animated.View style={[styles.logoContainer, logoAnimStyle]}>
          <LinearGradient
            colors={['#E8446A', '#FF6B8A']}
            style={styles.logoGradient}
          >
            <View style={styles.logoInner}>
              <View style={styles.logoDropShape}>
                <View style={styles.logoDropInner} />
              </View>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* Başlık */}
        <Animated.Text style={[styles.title, titleAnimStyle]}>
          ADETİM
        </Animated.Text>

        {/* Alt başlık */}
        <Animated.Text style={[styles.subtitle, subtitleAnimStyle]}>
          {t('app.splash_subtitle')}
        </Animated.Text>
      </View>

      {/* Alt tasarım elemanı */}
      <View style={styles.bottomDecor}>
        <View style={styles.bottomDot} />
        <View style={[styles.bottomDot, styles.bottomDotActive]} />
        <View style={styles.bottomDot} />
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: '#E8446A',
    opacity: 0.15,
    shadowColor: '#E8446A',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 80,
  },
  decorCircle: {
    position: 'absolute',
    borderRadius: 9999,
  },
  decorCircle1: {
    width: 300,
    height: 300,
    top: -60,
    right: -80,
    backgroundColor: 'rgba(232, 68, 106, 0.06)',
  },
  decorCircle2: {
    width: 200,
    height: 200,
    bottom: 100,
    left: -60,
    backgroundColor: 'rgba(212, 167, 106, 0.06)',
  },
  decorCircle3: {
    width: 150,
    height: 150,
    top: height * 0.3,
    right: -30,
    backgroundColor: 'rgba(180, 122, 234, 0.06)',
  },
  ring: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 2,
    borderColor: 'rgba(232, 68, 106, 0.4)',
  },
  ringGold: {
    borderColor: 'rgba(212, 167, 106, 0.3)',
  },
  logoContainer: {
    width: 120,
    height: 120,
    borderRadius: 35,
    overflow: 'hidden',
    marginBottom: 24,
    shadowColor: '#E8446A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 15,
  },
  logoGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 3,
  },
  logoInner: {
    width: 96,
    height: 96,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoDropShape: {
    width: 40,
    height: 52,
    backgroundColor: '#E8446A',
    borderRadius: 20,
    borderTopLeftRadius: 4,
    transform: [{ rotate: '45deg' }],
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoDropInner: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    transform: [{ rotate: '-45deg' }],
  },
  title: {
    fontSize: 42,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 4,
    textShadowColor: 'rgba(232, 68, 106, 0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },
  subtitle: {
    fontSize: 15,
    color: 'rgba(212, 167, 106, 0.9)',
    marginTop: 8,
    letterSpacing: 2,
    fontWeight: '500',
  },
  bottomDecor: {
    position: 'absolute',
    bottom: 60,
    flexDirection: 'row',
    gap: 8,
  },
  bottomDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(212, 167, 106, 0.2)',
  },
  bottomDotActive: {
    backgroundColor: '#D4A76A',
    width: 24,
  },
});
