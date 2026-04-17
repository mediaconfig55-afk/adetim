import React, { useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Alert,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  FadeInDown,
  FadeInUp,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import { useAppStore } from '../../src/stores/appStore';
import { getActiveTheme, CyclePhaseColors } from '../../src/themes';
import {
  getCurrentCycleDay,
  daysUntilNextPeriod,
  daysUntilNextOvulation,
  getCyclePhase,
} from '../../src/services/CycleEngine';
import { MoodType, SymptomType } from '../../src/types/cycle';
import { todayStr, parseSafeDate } from '../../src/services/CycleEngine';
import { MOOD_EMOJIS, MOODS } from '../../src/constants/moods';
import { SYMPTOM_ICONS, SYMPTOM_LIST } from '../../src/constants/symptoms';
import { CYCLE_PHASES } from '../../src/constants/phases';
import * as Haptics from 'expo-haptics';

const { width } = Dimensions.get('window');

export default function HomeScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const settings = useAppStore((s) => s.settings);
  const isDarkMode = useAppStore((s) => s.isDarkMode);
  const cycles = useAppStore((s) => s.cycles);
  const setDailyLog = useAppStore((s) => s.setDailyLog);
  const getDailyLog = useAppStore((s) => s.getDailyLog);
  const startPeriod = useAppStore((s) => s.startPeriod);
  const endPeriod = useAppStore((s) => s.endPeriod);
  const theme = getActiveTheme(isDarkMode, settings?.theme || 'default');

  const lastPeriodDate = settings.lastPeriodDate || todayStr();
  const avgCycleLength = settings.defaultCycleLength;
  const avgPeriodLength = settings.defaultPeriodLength;
  const lutealPhase = settings.lutealPhaseLength;

  // Aktif adet var mı? (endDate olmayan VE periodLength atanmamış = kanama devam ediyor)
  const activeCycle = cycles.find((c) => !c.endDate);
  const isPeriodActive = !!cycles.find((c) => !c.endDate && !c.periodLength);

  const cycleDay = useMemo(
    () => getCurrentCycleDay(lastPeriodDate, avgCycleLength),
    [lastPeriodDate, avgCycleLength]
  );

  const daysUntilPeriod = useMemo(
    () => daysUntilNextPeriod(lastPeriodDate, avgCycleLength),
    [lastPeriodDate, avgCycleLength]
  );

  const daysUntilOvulation = useMemo(
    () => daysUntilNextOvulation(lastPeriodDate, avgCycleLength, lutealPhase),
    [lastPeriodDate, avgCycleLength, lutealPhase]
  );

  const currentPhase = useMemo(
    () => getCyclePhase(todayStr(), lastPeriodDate, avgPeriodLength, avgCycleLength, lutealPhase),
    [lastPeriodDate, avgPeriodLength, avgCycleLength, lutealPhase]
  );

  const phase = useMemo(() => {
    const config = CYCLE_PHASES[currentPhase];
    // HomeScreen-specific gradients
    const gradients: Record<string, [string, string]> = {
      menstrual: ['#FF2A5F', '#C03055'],
      follicular: ['#17EAD9', '#1BA88A'],
      ovulation: ['#6078EA', '#4070D0'],
      luteal: ['#B47AEA', '#8B5CC5'],
    };
    return {
      ...config,
      gradient: gradients[currentPhase] || gradients.menstrual,
      title: t(config.label),
    };
  }, [currentPhase, t]);
  const progress = cycleDay / avgCycleLength;

  const pulseAnim = useSharedValue(1);
  const rotateAnim = useSharedValue(0);

  useEffect(() => {
    pulseAnim.value = withRepeat(
      withSequence(
        withTiming(1.05, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
    rotateAnim.value = withRepeat(
      withTiming(360, { duration: 20000, easing: Easing.linear }),
      -1,
      false
    );
  }, []);

  const animatedPulse = useAnimatedStyle(() => ({
    transform: [{ scale: pulseAnim.value }],
  }));

  const animatedRotate = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotateAnim.value}deg` }],
  }));

  const getGreeting = () => {
    const hour = new Date().getHours();
    let text = '';
    if (hour < 12) text = t('home.good_morning');
    else if (hour < 18) text = t('home.good_afternoon');
    else text = t('home.good_evening');

    return settings?.userName ? `${text}, ${settings.userName} ✨` : `${text} ✨`;
  };

  const handleQuickLog = (type: string) => {
    try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); } catch (e) {}
    router.push(`/(tabs)/log?type=${type}`);
  };

  // ✅ DÜZELTME: cycleId artık aktif döngüye bağlanıyor
  const handleQuickFlow = () => {
    try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); } catch (e) {}
    const today = todayStr();
    const existingLog = getDailyLog(today);
    const currentFlow = existingLog?.flow || 0;
    const nextFlow = currentFlow >= 5 ? 0 : ((currentFlow + 1) as 0 | 1 | 2 | 3 | 4 | 5);

    setDailyLog(today, {
      id: today,
      date: today,
      flow: nextFlow,
      moods: existingLog?.moods || [],
      symptoms: existingLog?.symptoms || [],
      notes: existingLog?.notes || '',
      waterGlasses: existingLog?.waterGlasses,
      temperature: existingLog?.temperature,
      weight: existingLog?.weight,
      createdAt: existingLog?.createdAt || new Date().toISOString(),
      // cycleId store tarafında otomatik ekleniyor (setDailyLog içinde)
    });
  };

  const handleStartPeriod = () => {
    try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy); } catch (e) {}
    Alert.alert(
      t('home.start_period'),
      t('home.period_start_confirm'),
      [
        { text: t('home.no'), style: 'cancel' },
        {
          text: t('home.yes'),
          onPress: () => {
            startPeriod();
            try { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch (e) {}
          },
        },
      ]
    );
  };

  const handleEndPeriod = () => {
    try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); } catch (e) {}
    Alert.alert(
      t('home.end_period'),
      t('home.period_end_confirm'),
      [
        { text: t('home.no'), style: 'cancel' },
        {
          text: t('home.yes'),
          onPress: () => {
            endPeriod();
            try { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch (e) {}
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={[styles.contentContainer, { paddingBottom: 140 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* VIP Gradient Header */}
        <LinearGradient
          colors={
            isDarkMode
              ? ['#1A1525', '#2A2038', theme.background]
              : [phase.gradient[0] + '33', phase.gradient[1] + '11', theme.background]
          }
          locations={[0, 0.4, 0.8]}
          style={[styles.headerGradient, { paddingTop: insets.top + 20 }]}
        >
          <Animated.View entering={FadeInDown.delay(100)} style={styles.topBar}>
            <View>
              <Text style={[styles.dateText, { color: theme.textSecondary }]}>
                {parseSafeDate(todayStr()).toLocaleDateString(i18n.language, {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                })}
              </Text>
              <Text style={[styles.greeting, { color: theme.text }]}>{getGreeting()}</Text>
            </View>
            <TouchableOpacity
              onPress={() => router.push('/(tabs)/settings')}
              style={[styles.headerIconBtn, { backgroundColor: theme.surface }]}
            >
              <MaterialCommunityIcons name="cog-outline" size={24} color={theme.textSecondary} />
            </TouchableOpacity>
          </Animated.View>

          {/* Merkezi Dairesel İlerleme */}
          <Animated.View
            entering={FadeInUp.delay(200).springify().damping(18)}
            style={styles.ringWrapper}
          >
            <Animated.View
              style={[styles.glowRing, animatedPulse, { backgroundColor: phase.gradient[0] + '33' }]}
            />
            <Animated.View
              style={[styles.rotatingRing, animatedRotate, { borderTopColor: phase.color }]}
            />
            <LinearGradient
              colors={phase.gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.ringOuter}
            >
              <View style={[styles.ringInner, { backgroundColor: isDarkMode ? '#1A1829' : '#FFFFFF' }]}>
                <View style={styles.cycleDayContainer}>
                  <Text style={[styles.ringNumber, { color: phase.color }]}>{cycleDay}</Text>
                  <Text style={[styles.ringLabel, { color: theme.textSecondary }]}>
                    {t('home.cycle_day')}
                  </Text>
                </View>
                <View style={[styles.phaseChip, { backgroundColor: phase.color + '20' }]}>
                  <MaterialCommunityIcons name={phase.icon as any} size={14} color={phase.color} />
                  <Text style={[styles.phaseChipText, { color: phase.color }]}>{phase.title}</Text>
                </View>
              </View>
            </LinearGradient>
          </Animated.View>

          {/* Cam Kartlar */}
          <View style={styles.glassRow}>
            <Animated.View entering={FadeInDown.delay(300)} style={styles.glassCardWrapper}>
              <LinearGradient
                colors={[theme.surface + 'DD', theme.surface + '88']}
                style={[styles.glassCard, { borderColor: theme.border }]}
              >
                <View style={[styles.glassIcon, { backgroundColor: theme.primary + '20' }]}>
                  <MaterialCommunityIcons name="water-outline" size={22} color={theme.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[styles.glassValue, { color: theme.text }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {daysUntilPeriod}
                  </Text>
                  <Text style={[styles.glassLabel, { color: theme.textSecondary }]} numberOfLines={2}>
                    {t('home.days_until_period')}
                  </Text>
                </View>
              </LinearGradient>
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(400)} style={styles.glassCardWrapper}>
              <LinearGradient
                colors={[theme.surface + 'DD', theme.surface + '88']}
                style={[styles.glassCard, { borderColor: theme.border }]}
              >
                <View style={[styles.glassIcon, { backgroundColor: '#17EAD920' }]}>
                  <MaterialCommunityIcons name="heart-outline" size={22} color="#17EAD9" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[styles.glassValue, { color: theme.text }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {daysUntilOvulation}
                  </Text>
                  <Text style={[styles.glassLabel, { color: theme.textSecondary }]} numberOfLines={2}>
                    {t('home.days_until_ovulation')}
                  </Text>
                </View>
              </LinearGradient>
            </Animated.View>
          </View>
        </LinearGradient>

        <View style={styles.mainContent}>
          {/* ✅ YENİ: Döngü Başlat / Bitir Butonu */}
          <Animated.View entering={FadeInDown.delay(450)} style={styles.periodButtonRow}>
            {isPeriodActive ? (
              <TouchableOpacity
                style={[styles.periodButton, { backgroundColor: '#FF2A5F' }]}
                onPress={handleEndPeriod}
                activeOpacity={0.8}
              >
                <MaterialCommunityIcons name="water-off" size={20} color="#FFF" />
                <Text style={styles.periodButtonText}>{t('home.end_period')}</Text>
                <View style={[styles.periodActiveBadge, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                  <Text style={styles.periodActiveBadgeText}>{t('home.period_active')}</Text>
                </View>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.periodButton, { backgroundColor: theme.primary }]}
                onPress={handleStartPeriod}
                activeOpacity={0.8}
              >
                <MaterialCommunityIcons name="water" size={20} color="#FFF" />
                <Text style={styles.periodButtonText}>{t('home.start_period')}</Text>
              </TouchableOpacity>
            )}
          </Animated.View>

          {/* Hızlı Kayıt */}
          <Animated.View entering={FadeInDown.delay(500)}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('home.quick_log')}</Text>
            <View style={styles.quickGrid}>
              {[
                {
                  icon: 'water-plus' as const,
                  label: t('log.flow'),
                  color: theme.primary,
                  action: 'flow',
                  gradient: [theme.primary + '20', theme.primary + '05'] as [string, string],
                },
                {
                  icon: 'emoticon-happy-outline' as const,
                  label: t('log.mood'),
                  color: '#D4A76A',
                  action: 'mood',
                  gradient: ['#D4A76A20', '#D4A76A05'] as [string, string],
                },
                {
                  icon: 'clipboard-pulse-outline' as const,
                  label: t('log.symptoms'),
                  color: '#26D9B0',
                  action: 'symptoms',
                  gradient: ['#26D9B020', '#26D9B005'] as [string, string],
                },
                {
                  icon: 'fountain-pen' as const,
                  label: t('log.notes'),
                  color: '#B47AEA',
                  action: 'notes',
                  gradient: ['#B47AEA20', '#B47AEA05'] as [string, string],
                },
              ].map((item, i) => (
                <TouchableOpacity
                  key={i}
                  style={[
                    styles.quickBtnWrapper,
                    { backgroundColor: theme.surface, borderColor: theme.border },
                  ]}
                  activeOpacity={0.7}
                  onPress={() =>
                    item.action === 'flow' ? handleQuickFlow() : handleQuickLog(item.action)
                  }
                >
                  <LinearGradient colors={item.gradient} style={styles.quickIconBg}>
                    <MaterialCommunityIcons name={item.icon} size={26} color={item.color} />
                  </LinearGradient>
                  <Text
                    style={[styles.quickBtnLabel, { color: theme.text, flex: 1 }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </Animated.View>

          {/* Döngü İlerleme */}
          <Animated.View entering={FadeInDown.delay(600)} style={{ marginTop: 30 }}>
            <View
              style={[styles.timelineCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              <View style={styles.timelineHeader}>
                <View style={styles.timelineTitleRow}>
                  <MaterialCommunityIcons name="history" size={20} color={theme.textSecondary} />
                  <Text style={[styles.timelineTitle, { color: theme.text }]}>
                    {t('home.cycle_timeline')}
                  </Text>
                </View>
                <Text style={[styles.timelinePercent, { color: phase.color }]}>
                  {Math.round(progress * 100)}%
                </Text>
              </View>

              <View style={styles.progressBarWrapper}>
                <View
                  style={[
                    styles.progressBarBg,
                    { backgroundColor: isDarkMode ? '#2A2038' : '#F0F0F0' },
                  ]}
                >
                  <LinearGradient
                    colors={phase.gradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[
                      styles.progressBarFill,
                      { width: `${Math.min(progress * 100, 100)}%` },
                    ]}
                  />
                </View>
                <View style={styles.progressMarkers}>
                  <Text style={[styles.progressPin, { color: theme.textTertiary }]}>1</Text>
                  <MaterialCommunityIcons name="circle-medium" size={12} color={theme.textTertiary} />
                  <Text style={[styles.progressPin, { color: theme.textTertiary }]}>
                    {avgCycleLength}
                  </Text>
                </View>
              </View>
            </View>
          </Animated.View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: { flexGrow: 1 },
  headerGradient: {
    paddingBottom: 40,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    overflow: 'hidden',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 40,
  },
  dateText: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  greeting: { fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  headerIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  ringWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
    height: 260,
  },
  glowRing: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
  },
  rotatingRing: {
    position: 'absolute',
    width: 230,
    height: 230,
    borderRadius: 115,
    borderWidth: 1.5,
    borderColor: 'transparent',
    borderStyle: 'dashed',
  },
  ringOuter: {
    width: 210,
    height: 210,
    borderRadius: 105,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  ringInner: {
    width: 198,
    height: 198,
    borderRadius: 99,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cycleDayContainer: { alignItems: 'center', marginBottom: 10 },
  ringNumber: { fontSize: 72, fontWeight: '800', lineHeight: 80, letterSpacing: -2 },
  ringLabel: { fontSize: 14, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase' },
  phaseChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  phaseChipText: { fontSize: 13, fontWeight: '700', letterSpacing: 0.5 },
  glassRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 12 },
  glassCardWrapper: { flex: 1 },
  glassCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 24,
    borderWidth: 1,
    gap: 12,
  },
  glassIcon: {
    width: 44,
    height: 44,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  glassValue: { fontSize: 22, fontWeight: '800', marginBottom: 2 },
  glassLabel: { fontSize: 11, fontWeight: '600' },
  mainContent: { paddingHorizontal: 24, paddingTop: 24 },
  // Period Button
  periodButtonRow: { marginBottom: 20 },
  periodButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 16,
    borderRadius: 20,
    shadowColor: '#FF2A5F',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  periodButtonText: { fontSize: 16, fontWeight: '700', color: '#FFF' },
  periodActiveBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    marginLeft: 4,
  },
  periodActiveBadgeText: { fontSize: 11, fontWeight: '600', color: '#FFF' },
  // Quick Actions
  sectionTitle: { fontSize: 18, fontWeight: '700', marginBottom: 16, letterSpacing: 0.3 },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  quickBtnWrapper: {
    width: (width - 60) / 2,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    gap: 12,
  },
  quickIconBg: {
    width: 42,
    height: 42,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickBtnLabel: { fontSize: 14, fontWeight: '600' },
  // Timeline
  timelineCard: { borderRadius: 24, padding: 20, borderWidth: 1 },
  timelineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  timelineTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timelineTitle: { fontSize: 16, fontWeight: '700' },
  timelinePercent: { fontSize: 16, fontWeight: '800' },
  progressBarWrapper: { width: '100%' },
  progressBarBg: { height: 12, borderRadius: 6, overflow: 'hidden', marginBottom: 8 },
  progressBarFill: { height: '100%', borderRadius: 6 },
  progressMarkers: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  progressPin: { fontSize: 12, fontWeight: '700' },
});
