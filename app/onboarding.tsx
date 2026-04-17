import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  FlatList,
  TouchableOpacity,
  ViewToken,
  Platform,
  TextInput,
  KeyboardAvoidingView,
  Keyboard,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import Animated, {
  SharedValue,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  withSequence,
  withRepeat,
  interpolate,
  Extrapolation,
  FadeInDown,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppStore } from '../src/stores/appStore';

const { width, height } = Dimensions.get('window');

interface SlideData {
  id: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  iconColor: string;
  accentColor: string;
  gradient: [string, string, string];
  darkGradient: [string, string];
  decorIcons: (keyof typeof MaterialCommunityIcons.glyphMap)[];
}

const slides: SlideData[] = [
  {
    id: 'cycle',
    icon: 'calendar-heart',
    iconColor: '#E8446A',
    accentColor: '#D4A76A',
    gradient: ['#1A1525', '#2D1F3D', '#1A1525'],
    darkGradient: ['#E8446A', '#FF6B8A'],
    decorIcons: ['heart-pulse', 'flower-tulip', 'star-four-points'],
  },
  {
    id: 'health',
    icon: 'clipboard-pulse',
    iconColor: '#26D9B0',
    accentColor: '#5EEBC8',
    gradient: ['#0D1A1A', '#152D2D', '#0D1A1A'],
    darkGradient: ['#26D9B0', '#5EEBC8'],
    decorIcons: ['thermometer', 'weight', 'pill'],
  },
  {
    id: 'stats',
    icon: 'chart-arc',
    iconColor: '#B47AEA',
    accentColor: '#D4A76A',
    gradient: ['#1A152D', '#251F40', '#1A152D'],
    darkGradient: ['#B47AEA', '#D4A0FF'],
    decorIcons: ['chart-line', 'file-document', 'brain'],
  },
  {
    id: 'security',
    icon: 'shield-lock',
    iconColor: '#5B8DEF',
    accentColor: '#D4A76A',
    gradient: ['#0D1525', '#152040', '#0D1525'],
    darkGradient: ['#5B8DEF', '#8AB4FF'],
    decorIcons: ['fingerprint', 'lock', 'cloud-lock'],
  },
];

// ─── Slayt bileşeni ───
function AnimatedSlide({ item, index, scrollX }: {
  item: SlideData;
  index: number;
  scrollX: SharedValue<number>;
}) {
  const { t } = useTranslation();
  const titleKeys = ['slide1_title', 'slide2_title', 'slide3_title', 'slide4_title'];
  const descKeys = ['slide1_desc', 'slide2_desc', 'slide3_desc', 'slide4_desc'];

  const pulseValue = useSharedValue(1);

  useEffect(() => {
    pulseValue.value = withRepeat(
      withSequence(
        withTiming(1.05, { duration: 1500 }),
        withTiming(1, { duration: 1500 })
      ),
      -1,
      true
    );
  }, []);

  const animatedIcon = useAnimatedStyle(() => {
    const inputRange = [(index - 1) * width, index * width, (index + 1) * width];
    const scale = interpolate(
      scrollX.value,
      inputRange,
      [0.5, 1, 0.5],
      Extrapolation.CLAMP
    );
    const rotate = interpolate(
      scrollX.value,
      inputRange,
      [-20, 0, 20],
      Extrapolation.CLAMP
    );
    return {
      transform: [{ scale: scale * pulseValue.value }, { rotate: `${rotate}deg` }],
    };
  });

  const animatedContent = useAnimatedStyle(() => {
    const inputRange = [(index - 1) * width, index * width, (index + 1) * width];
    const translateY = interpolate(
      scrollX.value,
      inputRange,
      [60, 0, 60],
      Extrapolation.CLAMP
    );
    const opacity = interpolate(
      scrollX.value,
      inputRange,
      [0, 1, 0],
      Extrapolation.CLAMP
    );
    return {
      transform: [{ translateY }],
      opacity,
    };
  });

  const floatingIcon1 = useAnimatedStyle(() => {
    const inputRange = [(index - 1) * width, index * width, (index + 1) * width];
    const translateX = interpolate(scrollX.value, inputRange, [-80, 0, 80], Extrapolation.CLAMP);
    const translateY = interpolate(scrollX.value, inputRange, [40, 0, -40], Extrapolation.CLAMP);
    const opacity = interpolate(scrollX.value, inputRange, [0, 0.3, 0], Extrapolation.CLAMP);
    return { transform: [{ translateX }, { translateY }], opacity };
  });

  const floatingIcon2 = useAnimatedStyle(() => {
    const inputRange = [(index - 1) * width, index * width, (index + 1) * width];
    const translateX = interpolate(scrollX.value, inputRange, [60, 0, -60], Extrapolation.CLAMP);
    const translateY = interpolate(scrollX.value, inputRange, [-30, 0, 30], Extrapolation.CLAMP);
    const opacity = interpolate(scrollX.value, inputRange, [0, 0.2, 0], Extrapolation.CLAMP);
    return { transform: [{ translateX }, { translateY }], opacity };
  });

  const floatingIcon3 = useAnimatedStyle(() => {
    const inputRange = [(index - 1) * width, index * width, (index + 1) * width];
    const translateX = interpolate(scrollX.value, inputRange, [-40, 0, 40], Extrapolation.CLAMP);
    const opacity = interpolate(scrollX.value, inputRange, [0, 0.15, 0], Extrapolation.CLAMP);
    return { transform: [{ translateX }], opacity };
  });

  const settings = useAppStore(s => s.settings);

  return (
    <View style={[styles.slide, { width }]}>
      <LinearGradient colors={item.gradient} style={styles.slideGradient}>
        {/* Glow efekti */}
        <View style={[styles.glowCircle, { backgroundColor: item.iconColor }]} />

        {/* Floating dekoratif ikonlar */}
        <Animated.View style={[styles.floatingIcon, styles.floatingPos1, floatingIcon1]}>
          <MaterialCommunityIcons name={item.decorIcons[0]} size={32} color={item.iconColor} />
        </Animated.View>
        <Animated.View style={[styles.floatingIcon, styles.floatingPos2, floatingIcon2]}>
          <MaterialCommunityIcons name={item.decorIcons[1]} size={28} color={item.accentColor} />
        </Animated.View>
        <Animated.View style={[styles.floatingIcon, styles.floatingPos3, floatingIcon3]}>
          <MaterialCommunityIcons name={item.decorIcons[2]} size={24} color={item.iconColor} />
        </Animated.View>

        {/* Ana ikon */}
        <View style={styles.iconSection}>
          <Animated.View style={[styles.iconCircleOuter, { borderColor: item.iconColor + '20' }, animatedIcon]}>
            <View style={[styles.iconCircleMiddle, { borderColor: item.iconColor + '30' }]}>
              <LinearGradient
                colors={item.darkGradient}
                style={styles.iconCircleInner}
              >
                <MaterialCommunityIcons name={item.icon} size={56} color="#FFFFFF" />
              </LinearGradient>
            </View>
          </Animated.View>
        </View>

        {/* İçerik */}
        <Animated.View style={[styles.contentSection, animatedContent]}>
          <Text style={[styles.slideTitle, { color: '#FFFFFF' }]}>
            {settings?.userName && index === 0 ? `Merhaba ${settings.userName},\n` : ''}{t(`onboarding.${titleKeys[index]}`)}
          </Text>
          <View style={[styles.titleUnderline, { backgroundColor: item.iconColor }]} />
          <Text style={styles.slideDesc}>
            {t(`onboarding.${descKeys[index]}`)}
          </Text>
        </Animated.View>
      </LinearGradient>
    </View>
  );
}

// ─── Dot bileşeni (hook kurallarına uygun ayrı bileşen) ───
function AnimatedDot({ slideData, index, scrollX, isActive }: {
  slideData: SlideData;
  index: number;
  scrollX: SharedValue<number>;
  isActive: boolean;
}) {
  const dotStyle = useAnimatedStyle(() => {
    const inputRange = [(index - 1) * width, index * width, (index + 1) * width];
    const dotWidth = interpolate(
      scrollX.value,
      inputRange,
      [8, 32, 8],
      Extrapolation.CLAMP
    );
    const opacity = interpolate(
      scrollX.value,
      inputRange,
      [0.3, 1, 0.3],
      Extrapolation.CLAMP
    );
    return {
      width: dotWidth,
      opacity,
      backgroundColor: isActive ? '#D4A76A' : slideData.iconColor,
    };
  });

  return <Animated.View style={[styles.dot, dotStyle]} />;
}

// ─── İsim giriş adımı (ayrı bileşen - kendi hook setine sahip) ───
function NameStep({ onComplete }: { onComplete: (name: string) => void }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [userName, setUserName] = useState('');

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <LinearGradient colors={['#1A1525', '#2D1F3D', '#1A1525']} style={[styles.slideGradient, { paddingTop: insets.top }]}>
        <Animated.View entering={FadeInDown.delay(200)} style={{ alignItems: 'center' }}>
          <View style={styles.nameIconContainer}>
            <MaterialCommunityIcons name="star-face" size={60} color="#D4A76A" />
          </View>
          <Text style={[styles.slideTitle, { color: '#FFFFFF' }]}>{t('onboarding.nice_to_meet_you')}</Text>
          <Text style={[styles.slideDesc, { marginBottom: 30 }]}>{t('onboarding.how_should_we_call_you')}</Text>
          <TextInput
            style={styles.nameInput}
            placeholder={t('onboarding.name_placeholder')}
            placeholderTextColor="rgba(255,255,255,0.4)"
            value={userName}
            onChangeText={setUserName}
            autoFocus
          />
          <TouchableOpacity
            onPress={() => {
              Keyboard.dismiss();
              onComplete(userName.trim());
            }}
            activeOpacity={0.8}
            style={[styles.nextButtonWrapper, { marginTop: 30, width: '100%' }]}
          >
            <LinearGradient colors={['#E8446A', '#FF6B8A']} style={styles.nextButton}>
              <Text style={styles.nextButtonText}>{t('onboarding.continue')}</Text>
              <MaterialCommunityIcons name="arrow-right" size={20} color="#FFF" />
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
}

// ─── Slayt adımı (ayrı bileşen - kendi hook setine sahip) ───
function SlidesStep() {
  const router = useRouter();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const scrollX = useSharedValue(0);

  const progressWidth = useSharedValue(25);

  useEffect(() => {
    progressWidth.value = withSpring(((currentIndex + 1) / slides.length) * 100, {
      damping: 15,
      stiffness: 100,
    });
  }, [currentIndex]);

  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    if (viewableItems.length > 0 && viewableItems[0].index != null) {
      setCurrentIndex(viewableItems[0].index);
    }
  }).current;

  const viewabilityConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

  const handleNext = () => {
    if (currentIndex < slides.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1, animated: true });
    } else {
      router.replace('/setup');
    }
  };

  const handleSkip = () => {
    router.replace('/setup');
  };

  const progressAnimStyle = useAnimatedStyle(() => ({
    width: `${progressWidth.value}%`,
  }));

  return (
    <View style={styles.container}>
      {/* Progress bar */}
      <View style={[styles.progressContainer, { paddingTop: insets.top + 16 }]}>
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, progressAnimStyle]} />
        </View>
      </View>

      {/* Skip butonu */}
      {currentIndex < slides.length - 1 && (
        <TouchableOpacity
          style={[styles.skipButton, { top: insets.top + 12 }]}
          onPress={handleSkip}
          activeOpacity={0.7}
        >
          <Text style={styles.skipText}>{t('onboarding.skip')}</Text>
        </TouchableOpacity>
      )}

      {/* Slaytlar */}
      <FlatList
        ref={flatListRef}
        data={slides}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        keyExtractor={(item) => item.id}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        onScroll={(e) => {
          scrollX.value = e.nativeEvent.contentOffset.x;
        }}
        scrollEventThrottle={16}
        renderItem={({ item, index }) => (
          <AnimatedSlide item={item} index={index} scrollX={scrollX} />
        )}
      />

      {/* Alt kısım */}
      <View style={[styles.bottomSection, { paddingBottom: insets.bottom + 24 }]}>
        {/* Dot göstergesi */}
        <View style={styles.dotsContainer}>
          {slides.map((slide, i) => (
            <AnimatedDot
              key={slide.id}
              slideData={slide}
              index={i}
              scrollX={scrollX}
              isActive={i === currentIndex}
            />
          ))}
        </View>

        {/* Buton */}
        <TouchableOpacity
          onPress={handleNext}
          activeOpacity={0.8}
          style={styles.nextButtonWrapper}
        >
          <LinearGradient
            colors={slides[currentIndex].darkGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.nextButton}
          >
            <Text style={styles.nextButtonText}>
              {currentIndex === slides.length - 1
                ? t('onboarding.get_started')
                : t('onboarding.next')}
            </Text>
            <View style={styles.nextButtonIcon}>
              <MaterialCommunityIcons
                name={currentIndex === slides.length - 1 ? 'check' : 'arrow-right'}
                size={20}
                color="#FFF"
              />
            </View>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ─── Ana bileşen (state'e göre alt bileşeni render eder) ───
export default function OnboardingScreen() {
  const [showNameStep, setShowNameStep] = useState(true);
  const updateSettings = useAppStore(s => s.updateSettings);

  const handleNameComplete = (name: string) => {
    if (name) {
      try {
        updateSettings({ userName: name });
      } catch (e) {
        console.error('Failed to update name:', e);
      }
    }
    setTimeout(() => {
      setShowNameStep(false);
    }, 150);
  };

  if (showNameStep) {
    return <NameStep onComplete={handleNameComplete} />;
  }

  return <SlidesStep />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1A1525',
  },
  progressContainer: {
    paddingHorizontal: 24,
    paddingBottom: 8,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 5,
  },
  progressTrack: {
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#D4A76A',
    borderRadius: 2,
  },
  skipButton: {
    position: 'absolute',
    right: 24,
    zIndex: 10,
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 20,
  },
  skipText: {
    fontSize: 14,
    color: 'rgba(212, 167, 106, 0.8)',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  slide: {
    flex: 1,
  },
  slideGradient: {
    flex: 1,
    paddingHorizontal: 32,
    justifyContent: 'center',
  },
  glowCircle: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    opacity: 0.06,
    alignSelf: 'center',
    top: height * 0.2,
  },
  floatingIcon: {
    position: 'absolute',
  },
  floatingPos1: {
    top: height * 0.15,
    right: 40,
  },
  floatingPos2: {
    top: height * 0.28,
    left: 30,
  },
  floatingPos3: {
    bottom: height * 0.38,
    right: 50,
  },
  iconSection: {
    alignItems: 'center',
    marginBottom: 48,
  },
  iconCircleOuter: {
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconCircleMiddle: {
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconCircleInner: {
    width: 110,
    height: 110,
    borderRadius: 55,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 10,
  },
  contentSection: {
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  slideTitle: {
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 12,
    letterSpacing: 1,
  },
  titleUnderline: {
    width: 40,
    height: 3,
    borderRadius: 2,
    marginBottom: 16,
  },
  slideDesc: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
    lineHeight: 24,
    fontWeight: '400',
    maxWidth: 320,
    letterSpacing: 0.3,
  },
  bottomSection: {
    paddingHorizontal: 32,
    gap: 24,
    backgroundColor: '#1A1525',
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  nextButtonWrapper: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#E8446A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 10,
  },
  nextButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  nextButtonIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  nameInput: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    padding: 20,
    fontSize: 22,
    color: '#FFF',
    textAlign: 'center',
    borderWidth: 1,
    borderColor: 'rgba(212, 167, 106, 0.3)',
  },
  nameIconContainer: {
    width: 100, height: 100, borderRadius: 30,
    backgroundColor: 'rgba(212, 167, 106, 0.1)',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 20,
  },
});
