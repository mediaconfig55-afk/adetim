import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useAppStore } from '../../src/stores/appStore';
import { getActiveTheme } from '../../src/themes';
import { FlowIntensity, MoodType, SymptomType } from '../../src/types/cycle';
import { todayStr } from '../../src/services/CycleEngine';
import { MOOD_EMOJIS, MOODS } from '../../src/constants/moods';
import { SYMPTOM_ICONS, SYMPTOM_LIST } from '../../src/constants/symptoms';
import * as Haptics from 'expo-haptics';

const FLOW_LEVELS: { value: FlowIntensity; icon: string; color: string }[] = [
  { value: 0, icon: 'water-off', color: '#9890A5' },
  { value: 1, icon: 'water-outline', color: '#FCA5A5' },
  { value: 2, icon: 'water-outline', color: '#F87171' },
  { value: 3, icon: 'water', color: '#E8446A' },
  { value: 4, icon: 'water', color: '#C03055' },
  { value: 5, icon: 'water', color: '#991B1B' },
];

const FLOW_LABELS = ['flow_none', 'flow_spotting', 'flow_light', 'flow_medium', 'flow_heavy', 'flow_very_heavy'];

const WATER_MAX = 10;

function formatDisplayDate(dateStr: string, lang: string = 'tr'): string {
  try {
    const d = new Date(dateStr);
    const months: Record<string, string[]> = {
      tr: ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'],
      en: ['January','February','March','April','May','June','July','August','September','October','November','December'],
    };
    return `${d.getDate()} ${(months[lang] || months.tr)[d.getMonth()]} ${d.getFullYear()}`;
  } catch {
    return dateStr;
  }
}

export default function LogScreen() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ date?: string; type?: string }>();

  const isDarkMode = useAppStore((s) => s.isDarkMode);
  const setDailyLog = useAppStore((s) => s.setDailyLog);
  const getDailyLog = useAppStore((s) => s.getDailyLog);
  const settings = useAppStore((s) => s.settings);
  const theme = getActiveTheme(isDarkMode, settings?.theme || 'default');

  // ✅ Geçmiş tarih desteği — router param varsa onu kullan, yoksa bugün
  const logDate = params.date || todayStr();
  const isToday = logDate === todayStr();
  const isPastDate = logDate < todayStr();

  const existingLog = getDailyLog(logDate);

  const [flow, setFlow] = useState<FlowIntensity>(existingLog?.flow ?? 0);
  const [moods, setMoods] = useState<MoodType[]>(existingLog?.moods || []);
  const [symptoms, setSymptoms] = useState<SymptomType[]>(existingLog?.symptoms || []);
  const [notes, setNotes] = useState(existingLog?.notes || '');

  // ✅ YENİ: BBT, Kilo, Su
  const [temperature, setTemperature] = useState(
    existingLog?.temperature ? String(existingLog.temperature) : ''
  );
  const [weight, setWeight] = useState(
    existingLog?.weight ? String(existingLog.weight) : ''
  );
  const [waterGlasses, setWaterGlasses] = useState<number>(existingLog?.waterGlasses ?? 0);

  const toggleMood = (mood: MoodType) => {
    try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch (e) {}
    setMoods((prev) =>
      prev.includes(mood) ? prev.filter((m) => m !== mood) : [...prev, mood]
    );
  };

  const toggleSymptom = (sym: SymptomType) => {
    try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch (e) {}
    setSymptoms((prev) =>
      prev.includes(sym) ? prev.filter((s) => s !== sym) : [...prev, sym]
    );
  };

  const handleSave = () => {
    try { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch (e) {}

    const parsedTemp = temperature ? parseFloat(temperature.replace(',', '.')) : undefined;
    const parsedWeight = weight ? parseFloat(weight.replace(',', '.')) : undefined;

    setDailyLog(logDate, {
      id: logDate,
      date: logDate,
      flow,
      moods,
      symptoms,
      notes,
      temperature: parsedTemp && !isNaN(parsedTemp) ? parsedTemp : undefined,
      weight: parsedWeight && !isNaN(parsedWeight) ? parsedWeight : undefined,
      waterGlasses,
      createdAt: existingLog?.createdAt || new Date().toISOString(),
    });

    router.back();
  };

  // ✅ Su takibi helper
  const incrementWater = () => {
    if (waterGlasses < WATER_MAX) {
      setWaterGlasses((prev) => prev + 1);
      try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch (e) {}
    }
  };
  const decrementWater = () => {
    if (waterGlasses > 0) {
      setWaterGlasses((prev) => prev - 1);
      try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch (e) {}
    }
  };

  const waterGoal = settings.waterGoal || 8;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={[styles.container, { backgroundColor: theme.background }]}
        contentContainerStyle={[styles.contentContainer, { paddingTop: insets.top + 20 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color={theme.text} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: theme.text }]}>{t('log.title')}</Text>
            {/* Geçmiş tarih uyarısı */}
            {isPastDate && (
              <View style={[styles.pastDateBanner, { backgroundColor: '#D4A76A18', borderColor: '#D4A76A40' }]}>
                <MaterialCommunityIcons name="calendar-clock" size={14} color="#D4A76A" />
                <Text style={[styles.pastDateText, { color: '#D4A76A' }]}>
                  {t('log.past_date_warning')}
                </Text>
              </View>
            )}
          </View>
        </View>
        <Text style={[styles.dateText, { color: '#D4A76A' }]}>
          📅 {formatDisplayDate(logDate, i18n.language)}
        </Text>

        {/* Akış Yoğunluğu */}
        <Animated.View entering={FadeInDown.delay(100)}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('log.flow')}</Text>
          <View style={styles.flowRow}>
            {FLOW_LEVELS.map((f) => (
              <TouchableOpacity
                key={f.value}
                style={[
                  styles.flowBtn,
                  { backgroundColor: theme.surface },
                  flow === f.value && {
                    backgroundColor: f.color + '18',
                    borderColor: f.color,
                    borderWidth: 2,
                  },
                ]}
                onPress={() => {
                  setFlow(f.value);
                  try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch (e) {}
                }}
              >
                <MaterialCommunityIcons
                  name={f.icon as any}
                  size={22}
                  color={flow === f.value ? f.color : theme.textTertiary}
                />
                <Text
                  style={[
                    styles.flowLabel,
                    { color: flow === f.value ? f.color : theme.textTertiary },
                  ]}
                >
                  {t(`log.${FLOW_LABELS[f.value]}`)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Animated.View>

        {/* Ruh Hali */}
        <Animated.View entering={FadeInDown.delay(150)}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('log.mood')}</Text>
          <View style={styles.moodGrid}>
            {MOODS.map((m) => {
              const selected = moods.includes(m.key);
              return (
                <TouchableOpacity
                  key={m.key}
                  style={[
                    styles.moodChip,
                    { backgroundColor: theme.surface },
                    selected && {
                      backgroundColor: theme.primary + '12',
                      borderColor: theme.primary,
                      borderWidth: 1.5,
                    },
                  ]}
                  onPress={() => toggleMood(m.key)}
                >
                  <Text style={styles.moodEmoji}>{m.emoji}</Text>
                  <Text
                    style={[
                      styles.moodLabel,
                      { color: selected ? theme.primary : theme.textSecondary },
                    ]}
                  >
                    {t(`moods.${m.key}`)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Animated.View>

        {/* Semptomlar */}
        <Animated.View entering={FadeInDown.delay(200)}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('log.symptoms')}</Text>
          <View style={styles.symptomGrid}>
            {SYMPTOM_LIST.map((sym) => {
              const selected = symptoms.includes(sym);
              return (
                <TouchableOpacity
                  key={sym}
                  style={[
                    styles.symptomChip,
                    { backgroundColor: theme.surface },
                    selected && {
                      backgroundColor: '#26D9B012',
                      borderColor: '#26D9B0',
                      borderWidth: 1.5,
                    },
                  ]}
                  onPress={() => toggleSymptom(sym)}
                >
                  <Text style={styles.symptomEmoji}>{SYMPTOM_ICONS[sym]}</Text>
                  <Text
                    style={[
                      styles.symptomLabel,
                      { color: selected ? '#26D9B0' : theme.textSecondary },
                    ]}
                  >
                    {t(`symptoms.${sym}`)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Animated.View>

        {/* ✅ YENİ: Su Takibi */}
        <Animated.View entering={FadeInDown.delay(250)}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('log.water')}</Text>
          <View style={[styles.waterCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.waterHeader}>
              <View style={styles.waterIconRow}>
                <MaterialCommunityIcons name="cup-water" size={22} color="#5B8DEF" />
                <Text style={[styles.waterCount, { color: theme.text }]}>
                  {waterGlasses}
                  <Text style={[styles.waterGoalText, { color: theme.textTertiary }]}>
                    {' '}/ {waterGoal} {t('log.water_glasses')}
                  </Text>
                </Text>
              </View>
              <View style={styles.waterControls}>
                <TouchableOpacity
                  onPress={decrementWater}
                  style={[styles.waterBtn, { backgroundColor: '#5B8DEF20' }]}
                  disabled={waterGlasses === 0}
                >
                  <MaterialCommunityIcons
                    name="minus"
                    size={20}
                    color={waterGlasses === 0 ? theme.textTertiary : '#5B8DEF'}
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={incrementWater}
                  style={[styles.waterBtn, { backgroundColor: '#5B8DEF' }]}
                  disabled={waterGlasses >= WATER_MAX}
                >
                  <MaterialCommunityIcons
                    name="plus"
                    size={20}
                    color={waterGlasses >= WATER_MAX ? 'rgba(255,255,255,0.4)' : '#FFF'}
                  />
                </TouchableOpacity>
              </View>
            </View>
            {/* Progress bar */}
            <View style={[styles.waterTrack, { backgroundColor: isDarkMode ? '#2A2845' : '#E8F4FF' }]}>
              <LinearGradient
                colors={['#5B8DEF', '#3D65B2']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[
                  styles.waterFill,
                  { width: `${Math.min((waterGlasses / waterGoal) * 100, 100)}%` },
                ]}
              />
            </View>
            {/* Damlacık göstergeler */}
            <View style={styles.waterDrops}>
              {Array.from({ length: waterGoal }).map((_, i) => (
                <MaterialCommunityIcons
                  key={i}
                  name={i < waterGlasses ? 'water' : 'water-outline'}
                  size={18}
                  color={i < waterGlasses ? '#5B8DEF' : theme.textTertiary}
                />
              ))}
            </View>
          </View>
        </Animated.View>

        {/* ✅ YENİ: BBT Sıcaklık */}
        <Animated.View entering={FadeInDown.delay(300)}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('log.temperature')}</Text>
          <View style={[styles.inputRow, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <MaterialCommunityIcons name="thermometer" size={22} color="#E8446A" />
            <TextInput
              style={[styles.numberInput, { color: theme.text }]}
              placeholder={t('log.temperature_placeholder')}
              placeholderTextColor={theme.textTertiary}
              value={temperature}
              onChangeText={setTemperature}
              keyboardType="decimal-pad"
              returnKeyType="done"
            />
            <Text style={[styles.inputUnit, { color: theme.textSecondary }]}>
              {settings.temperatureUnit === 'celsius' ? '°C' : '°F'}
            </Text>
          </View>
        </Animated.View>

        {/* ✅ YENİ: Kilo */}
        <Animated.View entering={FadeInDown.delay(340)}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('log.weight')}</Text>
          <View style={[styles.inputRow, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <MaterialCommunityIcons name="scale-bathroom" size={22} color="#26D9B0" />
            <TextInput
              style={[styles.numberInput, { color: theme.text }]}
              placeholder={t('log.weight_placeholder')}
              placeholderTextColor={theme.textTertiary}
              value={weight}
              onChangeText={setWeight}
              keyboardType="decimal-pad"
              returnKeyType="done"
            />
            <Text style={[styles.inputUnit, { color: theme.textSecondary }]}>
              {settings.weightUnit}
            </Text>
          </View>
        </Animated.View>

        {/* Notlar */}
        <Animated.View entering={FadeInDown.delay(380)}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('log.notes')}</Text>
          <TextInput
            style={[
              styles.notesInput,
              { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border },
            ]}
            placeholder={t('log.notes_placeholder')}
            placeholderTextColor={theme.textTertiary}
            multiline
            numberOfLines={4}
            value={notes}
            onChangeText={setNotes}
            textAlignVertical="top"
          />
        </Animated.View>

        {/* Kaydet */}
        <TouchableOpacity
          style={[styles.saveButtonWrapper, { shadowColor: theme.primary }]}
          onPress={handleSave}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={[theme.primary, theme.primaryDark]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.saveButton}
          >
            <MaterialCommunityIcons name="check" size={22} color="#FFF" />
            <Text style={styles.saveText}>{t('log.save')}</Text>
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: { padding: 20, paddingBottom: 120 },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 4, gap: 12 },
  backBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: 0.5 },
  pastDateBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  pastDateText: { fontSize: 11, fontWeight: '600' },
  dateText: { fontSize: 14, fontWeight: '600', marginBottom: 24, letterSpacing: 0.3 },
  sectionTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12, marginTop: 20 },
  // Flow
  flowRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  flowBtn: {
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 14,
    flex: 1,
    minWidth: 52,
  },
  flowLabel: { fontSize: 9, fontWeight: '600', marginTop: 4, textAlign: 'center' },
  // Mood
  moodGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  moodChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    gap: 6,
  },
  moodEmoji: { fontSize: 18 },
  moodLabel: { fontSize: 13, fontWeight: '500' },
  // Symptoms
  symptomGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  symptomChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    gap: 4,
  },
  symptomEmoji: { fontSize: 16 },
  symptomLabel: { fontSize: 12, fontWeight: '500' },
  // Water
  waterCard: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    gap: 12,
  },
  waterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  waterIconRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  waterCount: { fontSize: 20, fontWeight: '800' },
  waterGoalText: { fontSize: 14, fontWeight: '500' },
  waterControls: { flexDirection: 'row', gap: 8 },
  waterBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  waterTrack: { height: 8, borderRadius: 4, overflow: 'hidden' },
  waterFill: { height: '100%', borderRadius: 4 },
  waterDrops: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  // BBT / Weight inputs
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  numberInput: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
  },
  inputUnit: { fontSize: 14, fontWeight: '600' },
  // Notes
  notesInput: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    fontSize: 15,
    minHeight: 100,
  },
  // Save
  saveButtonWrapper: {
    marginTop: 28,
    borderRadius: 18,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 8,
  },
  saveText: { fontSize: 17, fontWeight: '700', color: '#FFF', letterSpacing: 0.3 },
});
