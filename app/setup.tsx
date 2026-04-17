import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import Animated, {
  FadeInDown,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppStore } from '../src/stores/appStore';
import { GoalType } from '../src/types/cycle';

const { width } = Dimensions.get('window');

export default function SetupScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const updateSettings = useAppStore((s) => s.updateSettings);
  const addCycle = useAppStore((s) => s.addCycle);

  const [step, setStep] = useState(0);
  const [cycleLength, setCycleLength] = useState(28);
  const [periodLength, setPeriodLength] = useState(5);
  const [goalType, setGoalType] = useState<GoalType>('track');
  const [daysAgo, setDaysAgo] = useState(14);

  const getLastPeriodDate = () => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return d.toISOString().split('T')[0];
  };

  const handleComplete = () => {
    const lastPeriodDate = getLastPeriodDate();

    updateSettings({
      defaultCycleLength: cycleLength,
      defaultPeriodLength: periodLength,
      goalType,
      lastPeriodDate,
      onboardingComplete: true,
    });

    addCycle({
      id: Date.now().toString(),
      startDate: lastPeriodDate,
      periodLength,
      createdAt: new Date().toISOString(),
    });

    router.replace('/(tabs)');
  };

  const goals: { key: GoalType; icon: keyof typeof MaterialCommunityIcons.glyphMap; color: string }[] = [
    { key: 'track', icon: 'calendar-check', color: '#E8446A' },
    { key: 'conceive', icon: 'baby-carriage', color: '#26D9B0' },
    { key: 'birth_control', icon: 'shield-check', color: '#B47AEA' },
  ];

  return (
    <View style={styles.container}>
      {/* VIP Header */}
      <LinearGradient
        colors={['#1A1525', '#2D1F3D']}
        style={[styles.header, { paddingTop: insets.top + 20 }]}
      >
        <Animated.Text entering={FadeInDown.delay(100)} style={styles.headerTitle}>
          {t('setup.title')}
        </Animated.Text>
        <View style={styles.stepsContainer}>
          {[0, 1, 2].map((s) => (
            <View key={s} style={styles.stepRow}>
              <View style={[
                styles.stepDot,
                step >= s && styles.stepDotActive,
                step === s && { borderWidth: 2, borderColor: '#D4A76A' },
              ]} />
              {s < 2 && <View style={[styles.stepLine, step > s && styles.stepLineActive]} />}
            </View>
          ))}
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentInner}
        showsVerticalScrollIndicator={false}
      >
        {/* STEP 0: Son adet tarihi */}
        {step === 0 && (
          <Animated.View entering={FadeInDown.delay(200).springify()}>
            <View style={styles.card}>
              <LinearGradient colors={['#E8446A20', '#E8446A08']} style={styles.cardIcon}>
                <MaterialCommunityIcons name="calendar-heart" size={42} color="#E8446A" />
              </LinearGradient>
              <Text style={styles.cardTitle}>{t('setup.last_period')}</Text>
              <Text style={styles.cardSubtitle}>
                {daysAgo === 0 ? t('setup.today') : t('setup.days_ago', { count: daysAgo })}
              </Text>

              <View style={styles.sliderContainer}>
                <TouchableOpacity
                  style={styles.sliderBtn}
                  onPress={() => setDaysAgo(Math.max(0, daysAgo - 1))}
                >
                  <MaterialCommunityIcons name="minus" size={24} color="#E8446A" />
                </TouchableOpacity>

                <View style={styles.sliderValue}>
                  <Text style={styles.sliderNumber}>{daysAgo}</Text>
                  <Text style={styles.sliderLabel}>{t('setup.days')}</Text>
                </View>

                <TouchableOpacity
                  style={styles.sliderBtn}
                  onPress={() => setDaysAgo(Math.min(60, daysAgo + 1))}
                >
                  <MaterialCommunityIcons name="plus" size={24} color="#E8446A" />
                </TouchableOpacity>
              </View>

              <View style={styles.dateChip}>
                <MaterialCommunityIcons name="calendar" size={16} color="#D4A76A" />
                <Text style={styles.dateText}>{getLastPeriodDate()}</Text>
              </View>
            </View>
          </Animated.View>
        )}

        {/* STEP 1: Döngü uzunluğu */}
        {step === 1 && (
          <Animated.View entering={FadeInDown.delay(200).springify()}>
            <View style={styles.card}>
              <LinearGradient colors={['#26D9B020', '#26D9B008']} style={styles.cardIcon}>
                <MaterialCommunityIcons name="refresh" size={42} color="#26D9B0" />
              </LinearGradient>
              <Text style={styles.cardTitle}>{t('setup.cycle_length')}</Text>

              <View style={styles.sliderContainer}>
                <TouchableOpacity
                  style={styles.sliderBtn}
                  onPress={() => setCycleLength(Math.max(18, cycleLength - 1))}
                >
                  <MaterialCommunityIcons name="minus" size={24} color="#26D9B0" />
                </TouchableOpacity>
                <View style={styles.sliderValue}>
                  <Text style={[styles.sliderNumber, { color: '#26D9B0' }]}>{cycleLength}</Text>
                  <Text style={styles.sliderLabel}>{t('setup.days')}</Text>
                </View>
                <TouchableOpacity
                  style={styles.sliderBtn}
                  onPress={() => setCycleLength(Math.min(45, cycleLength + 1))}
                >
                  <MaterialCommunityIcons name="plus" size={24} color="#26D9B0" />
                </TouchableOpacity>
              </View>
            </View>

            <View style={[styles.card, { marginTop: 16 }]}>
              <LinearGradient colors={['#E8446A20', '#E8446A08']} style={styles.cardIcon}>
                <MaterialCommunityIcons name="water" size={42} color="#E8446A" />
              </LinearGradient>
              <Text style={styles.cardTitle}>{t('setup.period_length')}</Text>

              <View style={styles.sliderContainer}>
                <TouchableOpacity
                  style={styles.sliderBtn}
                  onPress={() => setPeriodLength(Math.max(2, periodLength - 1))}
                >
                  <MaterialCommunityIcons name="minus" size={24} color="#E8446A" />
                </TouchableOpacity>
                <View style={styles.sliderValue}>
                  <Text style={styles.sliderNumber}>{periodLength}</Text>
                  <Text style={styles.sliderLabel}>{t('setup.days')}</Text>
                </View>
                <TouchableOpacity
                  style={styles.sliderBtn}
                  onPress={() => setPeriodLength(Math.min(10, periodLength + 1))}
                >
                  <MaterialCommunityIcons name="plus" size={24} color="#E8446A" />
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>
        )}

        {/* STEP 2: Hedef seçimi */}
        {step === 2 && (
          <Animated.View entering={FadeInDown.delay(200).springify()}>
            <Text style={styles.goalTitle}>{t('setup.goal_title')}</Text>
            {goals.map((g) => {
              const isSelected = goalType === g.key;
              return (
                <TouchableOpacity
                  key={g.key}
                  style={[
                    styles.goalCard,
                    isSelected && { borderColor: g.color, backgroundColor: g.color + '08' },
                  ]}
                  onPress={() => setGoalType(g.key)}
                  activeOpacity={0.7}
                >
                  <LinearGradient
                    colors={[g.color + '20', g.color + '08']}
                    style={styles.goalIconCircle}
                  >
                    <MaterialCommunityIcons name={g.icon} size={28} color={g.color} />
                  </LinearGradient>
                  <Text style={[styles.goalText, isSelected && { color: g.color, fontWeight: '700' }]}>
                    {t(`setup.goal_${g.key}`)}
                  </Text>
                  <View style={[styles.goalRadio, isSelected && { borderColor: g.color }]}>
                    {isSelected && <View style={[styles.goalRadioInner, { backgroundColor: g.color }]} />}
                  </View>
                </TouchableOpacity>
              );
            })}
          </Animated.View>
        )}
      </ScrollView>

      {/* Alt butonlar */}
      <View style={[styles.bottomButtons, { paddingBottom: insets.bottom + 16 }]}>
        {step > 0 && (
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => setStep(step - 1)}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons name="arrow-left" size={20} color="#9890A5" />
            <Text style={styles.backButtonText}>{t('onboarding.back')}</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.continueButton, step === 0 && { flex: 1 }]}
          onPress={() => {
            if (step < 2) {
              setStep(step + 1);
            } else {
              handleComplete();
            }
          }}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={['#E8446A', '#C03055']}
            style={styles.continueGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.continueText}>
              {step === 2 ? t('setup.complete') : t('onboarding.next')}
            </Text>
            <View style={styles.continueIcon}>
              <MaterialCommunityIcons
                name={step === 2 ? 'check' : 'arrow-right'}
                size={18}
                color="#FFF"
              />
            </View>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F2EF',
  },
  header: {
    paddingBottom: 28,
    paddingHorizontal: 32,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 20,
    letterSpacing: 0.5,
  },
  stepsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  stepDotActive: {
    backgroundColor: '#D4A76A',
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  stepLine: {
    width: (width - 120) / 2,
    height: 2,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  stepLineActive: {
    backgroundColor: 'rgba(212, 167, 106, 0.5)',
  },
  content: {
    flex: 1,
  },
  contentInner: {
    padding: 24,
    paddingBottom: 120,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 4,
  },
  cardIcon: {
    width: 80,
    height: 80,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1525',
    marginTop: 16,
    marginBottom: 4,
    textAlign: 'center',
  },
  cardSubtitle: {
    fontSize: 14,
    color: '#9890A5',
    marginBottom: 20,
  },
  sliderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
    marginTop: 12,
  },
  sliderBtn: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#F4F2EF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sliderValue: {
    alignItems: 'center',
    minWidth: 80,
  },
  sliderNumber: {
    fontSize: 42,
    fontWeight: '800',
    color: '#E8446A',
  },
  sliderLabel: {
    fontSize: 13,
    color: '#9890A5',
    fontWeight: '500',
    marginTop: -4,
  },
  dateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 20,
    padding: 12,
    paddingHorizontal: 16,
    backgroundColor: '#FFF8F2',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(240, 217, 168, 0.13)',
  },
  dateText: {
    fontSize: 15,
    color: '#D4A76A',
    fontWeight: '600',
  },
  goalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1A1525',
    marginBottom: 20,
    textAlign: 'center',
  },
  goalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#EBE7E2',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  goalIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  goalText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1525',
    marginLeft: 16,
  },
  goalRadio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  goalRadioInner: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  bottomButtons: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    paddingTop: 12,
    gap: 12,
    backgroundColor: '#F4F2EF',
    borderTopWidth: 1,
    borderTopColor: '#EBE7E2',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 6,
  },
  backButtonText: {
    fontSize: 15,
    color: '#9890A5',
    fontWeight: '500',
  },
  continueButton: {
    flex: 1,
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: '#E8446A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  continueGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 8,
  },
  continueText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  continueIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
