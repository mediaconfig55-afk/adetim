import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useAppStore } from '../../src/stores/appStore';
import { getActiveTheme, LightTheme, DarkTheme, VIPColors, CyclePhaseColors } from '../../src/themes';
import { FlowIntensity, MoodType, SymptomType } from '../../src/types/cycle';
import { todayStr } from '../../src/services/CycleEngine';
import * as Haptics from 'expo-haptics';

const FLOW_LEVELS: { value: FlowIntensity; icon: string; color: string }[] = [
  { value: 0, icon: 'water-off', color: '#9890A5' },
  { value: 1, icon: 'water-outline', color: '#FCA5A5' },
  { value: 2, icon: 'water-outline', color: '#F87171' },
  { value: 3, icon: 'water', color: '#E8446A' },
  { value: 4, icon: 'water', color: '#C03055' },
  { value: 5, icon: 'water', color: '#991B1B' },
];

const MOODS: { key: MoodType; emoji: string; }[] = [
  { key: 'happy', emoji: '😊' },
  { key: 'calm', emoji: '😌' },
  { key: 'energetic', emoji: '⚡' },
  { key: 'playful', emoji: '🤗' },
  { key: 'grateful', emoji: '🙏' },
  { key: 'sad', emoji: '😢' },
  { key: 'anxious', emoji: '😰' },
  { key: 'irritable', emoji: '😤' },
  { key: 'moody', emoji: '😑' },
  { key: 'sensitive', emoji: '🥺' },
  { key: 'stressed', emoji: '😫' },
  { key: 'tired', emoji: '😴' },
  { key: 'confused', emoji: '😵‍💫' },
  { key: 'angry', emoji: '😡' },
  { key: 'hopeful', emoji: '🌟' },
];

const SYMPTOM_ICONS: Record<string, string> = {
  cramps: '🤕', headache: '🤯', backache: '💢', bloating: '🫃',
  nausea: '🤢', fatigue: '😩', acne: '😤', breast_tenderness: '💗',
  insomnia: '🌙', hot_flashes: '🔥', dizziness: '💫', constipation: '🚽',
  diarrhea: '💨', appetite_change: '🍽️', joint_pain: '🦴', muscle_pain: '💪',
  hair_loss: '💇‍♀️', dry_skin: '🧴', abdominal_pain: '😖', migraine: '🧠',
  leg_cramps: '🦵', swelling: '🫧', spotting: '🩸', heavy_bleeding: '🩸',
  clots: '🟤', pelvic_pain: '😣', lower_back_pain: '🔙', food_cravings: '🍫',
  weight_gain: '⚖️', mood_swings: '🎭',
};

export default function LogScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const isDarkMode = useAppStore((s) => s.isDarkMode);
  const setDailyLog = useAppStore((s) => s.setDailyLog);
  const getDailyLog = useAppStore((s) => s.getDailyLog);
  const settings = useAppStore((s) => s.settings);
  const theme = getActiveTheme(isDarkMode, settings?.theme || 'default');

  const today = todayStr();
  const existingLog = getDailyLog(today);

  const [flow, setFlow] = useState<FlowIntensity>(existingLog?.flow || 0);
  const [moods, setMoods] = useState<MoodType[]>(existingLog?.moods || []);
  const [symptoms, setSymptoms] = useState<SymptomType[]>(existingLog?.symptoms || []);
  const [notes, setNotes] = useState(existingLog?.notes || '');

  const toggleMood = (mood: MoodType) => {
    try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch(e) {}
    setMoods((prev) => prev.includes(mood) ? prev.filter((m) => m !== mood) : [...prev, mood]);
  };

  const toggleSymptom = (sym: SymptomType) => {
    try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch(e) {}
    setSymptoms((prev) => prev.includes(sym) ? prev.filter((s) => s !== sym) : [...prev, sym]);
  };

  const handleSave = () => {
    try { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch(e) {}
    setDailyLog(today, {
      id: today,
      date: today,
      flow,
      moods,
      symptoms,
      notes,
      createdAt: new Date().toISOString(),
    });
    
    // Kayıt edildikten sonra takvim sayfasına yönlendir.
    router.push('/(tabs)/calendar');
  };

  const flowLabels = ['flow_none', 'flow_spotting', 'flow_light', 'flow_medium', 'flow_heavy', 'flow_very_heavy'];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={[styles.contentContainer, { paddingTop: insets.top + 20 }]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.title, { color: theme.text }]}>{t('log.title')}</Text>
      <Text style={[styles.dateText, { color: '#D4A76A' }]}>📅 {today}</Text>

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
                flow === f.value && { backgroundColor: f.color + '18', borderColor: f.color, borderWidth: 2 },
              ]}
              onPress={() => { setFlow(f.value); try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch(e) {} }}
            >
              <MaterialCommunityIcons name={f.icon as any} size={22} color={flow === f.value ? f.color : theme.textTertiary} />
              <Text style={[styles.flowLabel, { color: flow === f.value ? f.color : theme.textTertiary }]}>
                {t(`log.${flowLabels[f.value]}`)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </Animated.View>

      {/* Ruh Hali */}
      <Animated.View entering={FadeInDown.delay(200)}>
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
                  selected && { backgroundColor: theme.primary + '12', borderColor: theme.primary, borderWidth: 1.5 },
                ]}
                onPress={() => toggleMood(m.key)}
              >
                <Text style={styles.moodEmoji}>{m.emoji}</Text>
                <Text style={[styles.moodLabel, { color: selected ? theme.primary : theme.textSecondary }]}>
                  {t(`moods.${m.key}`)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </Animated.View>

      {/* Semptomlar */}
      <Animated.View entering={FadeInDown.delay(300)}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('log.symptoms')}</Text>
        <View style={styles.symptomGrid}>
          {(Object.keys(SYMPTOM_ICONS) as SymptomType[]).map((sym) => {
            const selected = symptoms.includes(sym);
            return (
              <TouchableOpacity
                key={sym}
                style={[
                  styles.symptomChip,
                  { backgroundColor: theme.surface },
                  selected && { backgroundColor: '#26D9B012', borderColor: '#26D9B0', borderWidth: 1.5 },
                ]}
                onPress={() => toggleSymptom(sym)}
              >
                <Text style={styles.symptomEmoji}>{SYMPTOM_ICONS[sym]}</Text>
                <Text style={[styles.symptomLabel, { color: selected ? '#26D9B0' : theme.textSecondary }]}>
                  {t(`symptoms.${sym}`)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </Animated.View>

      {/* Notlar */}
      <Animated.View entering={FadeInDown.delay(400)}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('log.notes')}</Text>
        <TextInput
          style={[styles.notesInput, { backgroundColor: theme.surface, color: theme.text, borderColor: theme.border }]}
          placeholder={t('log.notes')}
          placeholderTextColor={theme.textTertiary}
          multiline
          numberOfLines={4}
          value={notes}
          onChangeText={setNotes}
          textAlignVertical="top"
        />
      </Animated.View>

      {/* Kaydet */}
      <TouchableOpacity style={[styles.saveButtonWrapper, { shadowColor: theme.primary }]} onPress={handleSave} activeOpacity={0.8}>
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
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: { padding: 20, paddingBottom: 120 },
  title: { fontSize: 28, fontWeight: '800', marginBottom: 4, letterSpacing: 0.5 },
  dateText: { fontSize: 14, fontWeight: '600', marginBottom: 24, letterSpacing: 0.3 },
  sectionTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12, marginTop: 20 },
  flowRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  flowBtn: { alignItems: 'center', paddingVertical: 12, paddingHorizontal: 10, borderRadius: 14, flex: 1, minWidth: 52 },
  flowLabel: { fontSize: 9, fontWeight: '600', marginTop: 4, textAlign: 'center' },
  moodGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  moodChip: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 14, borderRadius: 12, gap: 6 },
  moodEmoji: { fontSize: 18 },
  moodLabel: { fontSize: 13, fontWeight: '500' },
  symptomGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  symptomChip: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, gap: 4 },
  symptomEmoji: { fontSize: 16 },
  symptomLabel: { fontSize: 12, fontWeight: '500' },
  notesInput: {
    borderWidth: 1, borderRadius: 16, padding: 16, fontSize: 15, minHeight: 100,
  },
  saveButtonWrapper: {
    marginTop: 28,
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: '#E8446A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  saveButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 18, gap: 8,
  },
  saveText: { fontSize: 17, fontWeight: '700', color: '#FFF', letterSpacing: 0.3 },
});
