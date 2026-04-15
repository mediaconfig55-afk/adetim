import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal } from 'react-native';
import { useTranslation } from 'react-i18next';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useAppStore } from '../../src/stores/appStore';
import { getActiveTheme, LightTheme, DarkTheme, VIPColors, CyclePhaseColors } from '../../src/themes';
import { getMonthCycleDays, todayStr } from '../../src/services/CycleEngine';

const DAYS_TR = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const MONTHS_TR = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
];

const MOOD_EMOJIS: Record<string, string> = {
  happy: '😊', calm: '😌', energetic: '⚡', playful: '🤗', grateful: '🙏',
  sad: '😢', anxious: '😰', irritable: '😤', moody: '😑', sensitive: '🥺',
  stressed: '😫', tired: '😴', confused: '😵‍💫', angry: '😡', hopeful: '🌟',
};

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

export default function CalendarScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const settings = useAppStore((s) => s.settings);
  const isDarkMode = useAppStore((s) => s.isDarkMode);
  const dailyLogs = useAppStore((s) => s.dailyLogs);
  const theme = getActiveTheme(isDarkMode, settings?.theme || 'default');

  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const todayDate = todayStr();

  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  const lastPeriodDate = settings.lastPeriodDate || todayDate;

  const cycleDays = useMemo(() =>
    getMonthCycleDays(year, month, lastPeriodDate, settings.defaultCycleLength, settings.defaultPeriodLength, settings.lutealPhaseLength),
    [year, month, lastPeriodDate, settings]
  );

  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const adjustedFirstDay = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear(year - 1); }
    else setMonth(month - 1);
  };
  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear(year + 1); }
    else setMonth(month + 1);
  };
  const goToday = () => { setYear(today.getFullYear()); setMonth(today.getMonth()); };

  const getDayColor = (dayIndex: number, dateStr: string) => {
    const log = dailyLogs[dateStr];
    if (log && log.flow && log.flow > 0) {
      return CyclePhaseColors.period;
    }
    const cd = cycleDays[dayIndex];
    if (!cd) return 'transparent';
    if (cd.isPeriod) return CyclePhaseColors.period;
    if (cd.isOvulation) return CyclePhaseColors.ovulation;
    if (cd.isFertile) return CyclePhaseColors.fertile;
    return 'transparent';
  };

  const hasMoodRecorded = (dateStr: string) => {
    const log = dailyLogs[dateStr];
    return log && log.moods && log.moods.length > 0;
  };

  const hasLogData = (dateStr: string) => {
    const log = dailyLogs[dateStr];
    if (!log) return false;
    return (log.flow && log.flow > 0) || (log.moods && log.moods.length > 0) || (log.symptoms && log.symptoms.length > 0) || (log.notes && log.notes.length > 0);
  };

  const handleDayPress = (dateStr: string) => {
    setSelectedDate(dateStr);
    setModalVisible(true);
  };

  const selectedLog = selectedDate ? dailyLogs[selectedDate] : null;
  const flowLabels = ['Yok', 'Lekelenme', 'Hafif', 'Orta', 'Yoğun', 'Çok Yoğun'];

  const formatModalDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return `${d.getDate()} ${MONTHS_TR[d.getMonth()]} ${d.getFullYear()}`;
    } catch (e) {
      return dateStr;
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background, paddingTop: insets.top + 10 }]}>
      {/* Header */}
      <Animated.View entering={FadeInDown.delay(100)}>
        <View style={[styles.header, { backgroundColor: theme.surface }]}>
          <TouchableOpacity onPress={prevMonth} style={styles.navBtn}>
            <MaterialCommunityIcons name="chevron-left" size={28} color={theme.text} />
          </TouchableOpacity>
          <TouchableOpacity onPress={goToday}>
            <Text style={[styles.monthTitle, { color: theme.text }]}>
              {MONTHS_TR[month]} {year}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={nextMonth} style={styles.navBtn}>
            <MaterialCommunityIcons name="chevron-right" size={28} color={theme.text} />
          </TouchableOpacity>
        </View>
      </Animated.View>

      {/* Gün başlıkları */}
      <View style={styles.daysHeader}>
        {DAYS_TR.map((d) => (
          <Text key={d} style={[styles.dayHeaderText, { color: theme.textTertiary }]}>{d}</Text>
        ))}
      </View>

      {/* Takvim grid */}
      <View style={styles.calendarGrid}>
        {Array.from({ length: adjustedFirstDay }).map((_, i) => (
          <View key={`e-${i}`} style={styles.dayCell} />
        ))}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const dayNum = i + 1;
          const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
          const isToday = dateStr === todayDate;
          const bgColor = getDayColor(i, dateStr);
          const hasColor = bgColor !== 'transparent';
          const hasMood = hasMoodRecorded(dateStr);
          const hasData = hasLogData(dateStr);

          return (
            <TouchableOpacity
              key={i}
              style={[
                styles.dayCell,
                hasColor && { backgroundColor: bgColor + '15' },
                isToday && [styles.todayCell, { borderColor: theme.primary }],
              ]}
              activeOpacity={0.6}
              onPress={() => handleDayPress(dateStr)}
            >
              <Text style={[
                styles.dayText,
                { color: theme.text },
                isToday && { color: theme.primary, fontWeight: '800' },
                hasColor && { color: bgColor, fontWeight: '700' },
              ]}>
                {dayNum}
              </Text>
              <View style={styles.indicatorsRow}>
                {hasColor && (
                  <View style={[styles.dayDot, { backgroundColor: bgColor }]} />
                )}
                {hasMood && (
                  <View style={[styles.dayDot, { backgroundColor: VIPColors.gold }]} />
                )}
                {hasData && !hasColor && !hasMood && (
                  <View style={[styles.dayDot, { backgroundColor: theme.primary }]} />
                )}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Legend */}
      <Animated.View entering={FadeInDown.delay(200)}>
        <View style={[styles.legend, { backgroundColor: theme.surface }]}>
          {[
            { color: CyclePhaseColors.period, label: t('calendar.period') },
            { color: CyclePhaseColors.fertile, label: t('calendar.fertile') },
            { color: CyclePhaseColors.ovulation, label: t('calendar.ovulation') },
            { color: VIPColors.gold, label: t('log.mood') },
          ].map((l) => (
            <View key={l.label} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: l.color }]} />
              <Text style={[styles.legendText, { color: theme.textSecondary }]}>{l.label}</Text>
            </View>
          ))}
        </View>
      </Animated.View>

      {/* Day Detail Modal */}
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setModalVisible(false)}
        >
          <TouchableOpacity activeOpacity={1} style={[styles.modalContent, { backgroundColor: theme.surface }]}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={[styles.modalDateBadge, { backgroundColor: theme.primary + '15' }]}>
                <MaterialCommunityIcons name="calendar" size={18} color={theme.primary} />
                <Text style={[styles.modalDateText, { color: theme.primary }]}>
                  {selectedDate ? formatModalDate(selectedDate) : ''}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={[styles.modalCloseBtn, { backgroundColor: theme.background }]}>
                <MaterialCommunityIcons name="close" size={20} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>

            {selectedLog ? (
              <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                {/* Akış */}
                {selectedLog.flow > 0 && (
                  <View style={styles.modalSection}>
                    <Text style={[styles.modalSectionTitle, { color: theme.text }]}>🩸 Akış Yoğunluğu</Text>
                    <View style={[styles.modalTag, { backgroundColor: CyclePhaseColors.period + '15', borderColor: CyclePhaseColors.period + '40' }]}>
                      <Text style={[styles.modalTagText, { color: CyclePhaseColors.period }]}>
                        {flowLabels[selectedLog.flow] || 'Bilinmiyor'}
                      </Text>
                    </View>
                  </View>
                )}

                {/* Ruh Halleri */}
                {selectedLog.moods && selectedLog.moods.length > 0 && (
                  <View style={styles.modalSection}>
                    <Text style={[styles.modalSectionTitle, { color: theme.text }]}>💭 Ruh Hali</Text>
                    <View style={styles.modalTagRow}>
                      {selectedLog.moods.map((mood: string) => (
                        <View key={mood} style={[styles.modalTag, { backgroundColor: VIPColors.gold + '15', borderColor: VIPColors.gold + '40' }]}>
                          <Text style={styles.modalTagEmoji}>{MOOD_EMOJIS[mood] || '😐'}</Text>
                          <Text style={[styles.modalTagText, { color: VIPColors.gold }]}>{t(`moods.${mood}`)}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                {/* Semptomlar */}
                {selectedLog.symptoms && selectedLog.symptoms.length > 0 && (
                  <View style={styles.modalSection}>
                    <Text style={[styles.modalSectionTitle, { color: theme.text }]}>🩺 Semptomlar</Text>
                    <View style={styles.modalTagRow}>
                      {selectedLog.symptoms.map((sym: string) => (
                        <View key={sym} style={[styles.modalTag, { backgroundColor: '#26D9B015', borderColor: '#26D9B040' }]}>
                          <Text style={styles.modalTagEmoji}>{SYMPTOM_ICONS[sym] || '💊'}</Text>
                          <Text style={[styles.modalTagText, { color: '#26D9B0' }]}>{t(`symptoms.${sym}`)}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                {/* Notlar */}
                {selectedLog.notes && selectedLog.notes.length > 0 && (
                  <View style={styles.modalSection}>
                    <Text style={[styles.modalSectionTitle, { color: theme.text }]}>📝 Notlar</Text>
                    <View style={[styles.modalNoteBox, { backgroundColor: theme.background }]}>
                      <Text style={[styles.modalNoteText, { color: theme.textSecondary }]}>"{selectedLog.notes}"</Text>
                    </View>
                  </View>
                )}
              </ScrollView>
            ) : (
              <View style={styles.modalEmptyState}>
                <MaterialCommunityIcons name="note-off-outline" size={48} color={theme.textTertiary} />
                <Text style={[styles.modalEmptyText, { color: theme.textSecondary }]}>
                  Bu gün için kayıt bulunamadı
                </Text>
                <Text style={[styles.modalEmptyHint, { color: theme.textTertiary }]}>
                  Kayıt sekmesinden günlük ekleyebilirsiniz ✨
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 50 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    marginHorizontal: 16,
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  navBtn: { padding: 4 },
  monthTitle: { fontSize: 20, fontWeight: '700', letterSpacing: 0.3 },
  daysHeader: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  dayHeaderText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
  },
  dayCell: {
    width: '14.28%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
    paddingTop: 4,
    paddingBottom: 2,
  },
  todayCell: {
    borderWidth: 2,
  },
  dayText: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  indicatorsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 3,
    height: 5,
  },
  dayDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    marginTop: 20,
    marginHorizontal: 16,
    padding: 14,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 13, fontWeight: '500' },

  /* Modal Styles */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  modalContent: {
    width: '100%',
    maxHeight: '70%',
    borderRadius: 24,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  modalDateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  modalDateText: { fontSize: 16, fontWeight: '700' },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBody: { maxHeight: 350 },
  modalSection: { marginBottom: 18 },
  modalSectionTitle: { fontSize: 15, fontWeight: '700', marginBottom: 10 },
  modalTagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  modalTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  modalTagEmoji: { fontSize: 16 },
  modalTagText: { fontSize: 13, fontWeight: '600' },
  modalNoteBox: {
    padding: 14,
    borderRadius: 14,
  },
  modalNoteText: { fontSize: 14, fontStyle: 'italic', lineHeight: 20 },
  modalEmptyState: {
    alignItems: 'center',
    paddingVertical: 30,
    gap: 10,
  },
  modalEmptyText: { fontSize: 16, fontWeight: '600', textAlign: 'center' },
  modalEmptyHint: { fontSize: 13, textAlign: 'center' },
});
