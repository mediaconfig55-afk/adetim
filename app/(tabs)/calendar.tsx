import React, { useMemo, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  Dimensions,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useAppStore } from '../../src/stores/appStore';
import { getActiveTheme, CyclePhaseColors } from '../../src/themes';
import { getMonthCycleDays, todayStr, parseSafeDate } from '../../src/services/CycleEngine';
import { MOOD_EMOJIS } from '../../src/constants/moods';
import { SYMPTOM_ICONS } from '../../src/constants/symptoms';
import { MoodType, SymptomType } from '../../src/types/cycle';
import { CYCLE_PHASES } from '../../src/constants/phases';

const { width } = Dimensions.get('window');
const DAY_SIZE = (width - 32) / 7; // 7 sütun, 16px padding her taraftan

const FLOW_LABELS_KEY = ['log.flow_none', 'log.flow_spotting', 'log.flow_light', 'log.flow_medium', 'log.flow_heavy', 'log.flow_very_heavy'];
const FLOW_COLORS = ['#9890A5', '#FCA5A5', '#F87171', '#E8446A', '#C03055', '#991B1B'];

export default function CalendarScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const settings = useAppStore((s) => s.settings);
  const isDarkMode = useAppStore((s) => s.isDarkMode);
  const dailyLogs = useAppStore((s) => s.dailyLogs);
  const theme = getActiveTheme(isDarkMode, settings?.theme || 'default');

  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const todayDate = todayStr();

  const lastPeriodDate = settings.lastPeriodDate || todayDate;

  // i18n gün başlıkları
  const dayHeaders = useMemo(() => {
    // Standardize week start to Monday (0=Sun, 1=Mon... in JS Date, but we usually want order)
    const baseDate = new Date(2024, 0, 1); // A Monday
    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() + i);
      return d.toLocaleDateString(i18n.language, { weekday: 'short' });
    });
  }, [i18n.language]);

  // i18n ay isimleri
  const monthNames = useMemo(() => {
    return Array.from({ length: 12 }).map((_, i) => {
      const d = new Date(2024, i, 1);
      return d.toLocaleDateString(i18n.language, { month: 'long' });
    });
  }, [i18n.language]);

  const cycleDays = useMemo(() =>
    getMonthCycleDays(year, month, lastPeriodDate, settings.defaultCycleLength, settings.defaultPeriodLength, settings.lutealPhaseLength),
    [year, month, lastPeriodDate, settings.defaultCycleLength, settings.defaultPeriodLength, settings.lutealPhaseLength]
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

  const getDayColor = (dayIndex: number) => {
    const cd = cycleDays[dayIndex];
    if (!cd) return null;
    if (cd.isOvulation) return CYCLE_PHASES.ovulation.color;
    if (cd.isPeriod) return CYCLE_PHASES.menstrual.color;
    if (cd.isFertile) return CYCLE_PHASES.ovulation.color; // Using ovulation color for fertile highlighting on cal
    return null;
  };

  const formatDateStr = (dayNum: number) =>
    `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;

  const handleDayPress = useCallback((dateStr: string) => {
    setSelectedDay(dateStr);
  }, []);

  const handleLogDay = useCallback(() => {
    if (selectedDay) {
      setSelectedDay(null);
      router.push(`/(tabs)/log?date=${selectedDay}`);
    }
  }, [selectedDay, router]);

  const selectedLog = selectedDay ? dailyLogs[selectedDay] : null;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 10, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={[styles.header, { backgroundColor: theme.surface }]}>
          <TouchableOpacity onPress={prevMonth} style={styles.navBtn} activeOpacity={0.6}>
            <MaterialCommunityIcons name="chevron-left" size={28} color={theme.text} />
          </TouchableOpacity>
          <TouchableOpacity onPress={goToday} activeOpacity={0.7}>
            <Text style={[styles.monthTitle, { color: theme.text }]}>
              {monthNames[month]} {year}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={nextMonth} style={styles.navBtn} activeOpacity={0.6}>
            <MaterialCommunityIcons name="chevron-right" size={28} color={theme.text} />
          </TouchableOpacity>
        </View>

        {/* Gün başlıkları */}
        <View style={styles.daysHeader}>
          {dayHeaders.map((d) => (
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
            const dateStr = formatDateStr(dayNum);
            const isToday = dateStr === todayDate;
            const phaseColor = getDayColor(i);
            const hasLog = !!dailyLogs[dateStr];
            const isSelected = dateStr === selectedDay;

            return (
              <TouchableOpacity
                key={i}
                style={[
                  styles.dayCell,
                  phaseColor && { backgroundColor: phaseColor + '15' },
                  isToday && [styles.todayCell, { borderColor: theme.primary }],
                  isSelected && [styles.selectedCell, { backgroundColor: theme.primary + '25', borderColor: theme.primary }],
                ]}
                activeOpacity={0.5}
                onPress={() => handleDayPress(dateStr)}
              >
                <Text style={[
                  styles.dayText,
                  { color: theme.text },
                  isToday && { color: theme.primary, fontWeight: '800' },
                  phaseColor && { color: phaseColor, fontWeight: '700' },
                  isSelected && { color: theme.primary, fontWeight: '800' },
                ]}>
                  {dayNum}
                </Text>
                {/* Renkli faz noktası */}
                {phaseColor && <View style={[styles.dayDot, { backgroundColor: phaseColor }]} />}
                {/* Log kaydı göstergesi */}
                {hasLog && !phaseColor && <View style={[styles.dayDot, { backgroundColor: theme.textTertiary }]} />}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Legend */}
        <View style={[styles.legend, { backgroundColor: theme.surface }]}>
          {[
            { color: CyclePhaseColors.period, label: t('calendar.period') },
            { color: CyclePhaseColors.fertile, label: t('calendar.fertile') },
            { color: CyclePhaseColors.ovulation, label: t('calendar.ovulation') },
          ].map((l) => (
            <View key={l.label} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: l.color }]} />
              <Text style={[styles.legendText, { color: theme.textSecondary }]}>{l.label}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Gün Detay Modal */}
      <Modal visible={!!selectedDay} transparent animationType="slide" onRequestClose={() => setSelectedDay(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.surface }]}>
            <View style={styles.modalHandle} />

            {/* Tarih başlığı */}
            <Text style={[styles.modalDate, { color: theme.text }]}>
              {selectedDay ? (() => {
                const d = parseSafeDate(selectedDay);
                return d.toLocaleDateString(i18n.language, { day: 'numeric', month: 'long', year: 'numeric' });
              })() : ''}
            </Text>

            {selectedLog ? (
              <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 350 }}>
                {/* Akış */}
                {selectedLog.flow !== undefined && selectedLog.flow > 0 && (
                  <View style={styles.modalRow}>
                    <MaterialCommunityIcons name="water" size={18} color={FLOW_COLORS[selectedLog.flow]} />
                    <Text style={[styles.modalRowText, { color: theme.text }]}>
                      {t(FLOW_LABELS_KEY[selectedLog.flow])}
                    </Text>
                  </View>
                )}

                {/* Ruh halleri */}
                {selectedLog.moods && selectedLog.moods.length > 0 && (
                  <View style={styles.modalSection}>
                    <Text style={[styles.modalSectionTitle, { color: theme.textSecondary }]}>
                      {t('log.mood')}
                    </Text>
                    <View style={styles.modalChips}>
                      {selectedLog.moods.map((m: MoodType) => (
                        <View key={m} style={[styles.modalChip, { backgroundColor: theme.primary + '12' }]}>
                          <Text style={styles.modalChipEmoji}>{MOOD_EMOJIS[m] || '😐'}</Text>
                          <Text style={[styles.modalChipText, { color: theme.text }]}>{t(`moods.${m}`)}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                {/* Semptomlar */}
                {selectedLog.symptoms && selectedLog.symptoms.length > 0 && (
                  <View style={styles.modalSection}>
                    <Text style={[styles.modalSectionTitle, { color: theme.textSecondary }]}>
                      {t('log.symptoms')}
                    </Text>
                    <View style={styles.modalChips}>
                      {selectedLog.symptoms.map((s: SymptomType) => (
                        <View key={s} style={[styles.modalChip, { backgroundColor: '#26D9B012' }]}>
                          <Text style={styles.modalChipEmoji}>{SYMPTOM_ICONS[s] || '💊'}</Text>
                          <Text style={[styles.modalChipText, { color: theme.text }]}>{t(`symptoms.${s}`)}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                {/* Notlar */}
                {selectedLog.notes ? (
                  <View style={styles.modalSection}>
                    <Text style={[styles.modalSectionTitle, { color: theme.textSecondary }]}>
                      {t('log.notes')}
                    </Text>
                    <Text style={[styles.modalNotes, { color: theme.text, backgroundColor: isDarkMode ? '#2A2845' : '#F8F8FC' }]}>
                      {selectedLog.notes}
                    </Text>
                  </View>
                ) : null}

                {/* BBT / Kilo / Su */}
                {(selectedLog.temperature || selectedLog.weight || selectedLog.waterGlasses) && (
                  <View style={[styles.modalMetrics, { borderTopColor: theme.border }]}>
                    {selectedLog.temperature ? (
                      <View style={styles.metricItem}>
                        <MaterialCommunityIcons name="thermometer" size={16} color="#E8446A" />
                        <Text style={[styles.metricValue, { color: theme.text }]}>
                          {selectedLog.temperature}°{settings.temperatureUnit === 'celsius' ? 'C' : 'F'}
                        </Text>
                      </View>
                    ) : null}
                    {selectedLog.weight ? (
                      <View style={styles.metricItem}>
                        <MaterialCommunityIcons name="scale-bathroom" size={16} color="#26D9B0" />
                        <Text style={[styles.metricValue, { color: theme.text }]}>
                          {selectedLog.weight} {settings.weightUnit}
                        </Text>
                      </View>
                    ) : null}
                    {selectedLog.waterGlasses ? (
                      <View style={styles.metricItem}>
                        <MaterialCommunityIcons name="cup-water" size={16} color="#5B8DEF" />
                        <Text style={[styles.metricValue, { color: theme.text }]}>
                          {selectedLog.waterGlasses} {t('log.water_glasses')}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                )}
              </ScrollView>
            ) : (
              <View style={styles.noLogState}>
                <MaterialCommunityIcons name="note-edit-outline" size={40} color={theme.textTertiary} />
                <Text style={[styles.noLogText, { color: theme.textSecondary }]}>
                  {t('calendar.no_log')}
                </Text>
                <Text style={[styles.noLogHint, { color: theme.textTertiary }]}>
                  {t('calendar.no_log_hint')}
                </Text>
              </View>
            )}

            {/* Butonlar */}
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: theme.primary }]}
                onPress={handleLogDay}
                activeOpacity={0.8}
              >
                <MaterialCommunityIcons name="pencil" size={18} color="#FFF" />
                <Text style={styles.modalBtnText}>
                  {selectedLog ? t('common.edit') : t('calendar.log_this_day')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtnSecondary, { borderColor: theme.border }]}
                onPress={() => setSelectedDay(null)}
                activeOpacity={0.7}
              >
                <Text style={[styles.modalBtnSecondaryText, { color: theme.textSecondary }]}>
                  {t('common.close')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    marginHorizontal: 16,
    borderRadius: 16,
    marginBottom: 12,
  },
  navBtn: { padding: 6, borderRadius: 12 },
  monthTitle: { fontSize: 20, fontWeight: '700', letterSpacing: 0.3 },
  daysHeader: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 6,
  },
  dayHeaderText: {
    width: DAY_SIZE,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
  },
  dayCell: {
    width: DAY_SIZE,
    height: DAY_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: DAY_SIZE / 2.5,
    position: 'relative',
  },
  todayCell: {
    borderWidth: 2,
  },
  selectedCell: {
    borderWidth: 2,
  },
  dayText: {
    fontSize: 15,
    fontWeight: '500',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  dayDot: {
    position: 'absolute',
    bottom: 4,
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
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 13, fontWeight: '500' },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    paddingBottom: 40,
    minHeight: 280,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(150,150,150,0.3)',
    alignSelf: 'center',
    marginBottom: 16,
  },
  modalDate: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 20,
    letterSpacing: 0.3,
  },
  modalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  modalRowText: { fontSize: 16, fontWeight: '600' },
  modalSection: { marginTop: 16 },
  modalSectionTitle: { fontSize: 13, fontWeight: '700', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  modalChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  modalChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 4,
  },
  modalChipEmoji: { fontSize: 14 },
  modalChipText: { fontSize: 13, fontWeight: '500' },
  modalNotes: {
    fontSize: 14,
    lineHeight: 20,
    padding: 12,
    borderRadius: 12,
  },
  modalMetrics: {
    flexDirection: 'row',
    gap: 16,
    paddingTop: 16,
    marginTop: 16,
    borderTopWidth: 1,
  },
  metricItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metricValue: { fontSize: 14, fontWeight: '600' },
  noLogState: { alignItems: 'center', paddingVertical: 24, gap: 8 },
  noLogText: { fontSize: 16, fontWeight: '600' },
  noLogHint: { fontSize: 13, textAlign: 'center' },
  modalActions: { marginTop: 20, gap: 10 },
  modalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 16,
    gap: 8,
  },
  modalBtnText: { fontSize: 16, fontWeight: '700', color: '#FFF' },
  modalBtnSecondary: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  modalBtnSecondaryText: { fontSize: 15, fontWeight: '600' },
});
