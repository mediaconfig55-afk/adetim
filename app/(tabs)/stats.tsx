import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  TouchableOpacity,
  Alert,
  Share,
  Platform,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { LineChart, BarChart } from 'react-native-chart-kit';
import { useAppStore } from '../../src/stores/appStore';
import { getActiveTheme, VIPColors, CyclePhaseColors } from '../../src/themes';
import { MOOD_EMOJIS } from '../../src/constants/moods';
import { SYMPTOM_ICONS } from '../../src/constants/symptoms';
import { MoodType, SymptomType } from '../../src/types/cycle';

const { width } = Dimensions.get('window');
const CHART_WIDTH = width - 48;

export default function StatsScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const isDarkMode = useAppStore((s) => s.isDarkMode);
  const settings = useAppStore((s) => s.settings);
  const cycles = useAppStore((s) => s.cycles);
  const dailyLogs = useAppStore((s) => s.dailyLogs);
  const theme = getActiveTheme(isDarkMode, settings?.theme || 'default');

  // ─── Döngü istatistikleri ────────────────────────────────────────────────────
  const cycleStats = useMemo(() => {
    const completed = cycles.filter((c) => c.length && c.length > 0);
    if (completed.length === 0) return null;

    const lengths = completed.map((c) => c.length!);
    const periodLengths = completed.filter((c) => c.periodLength).map((c) => c.periodLength!);

    const avgCycle = Math.round(lengths.reduce((a, b) => a + b, 0) / lengths.length);
    const minCycle = Math.min(...lengths);
    const maxCycle = Math.max(...lengths);

    const avgPeriod =
      periodLengths.length > 0
        ? Math.round(periodLengths.reduce((a, b) => a + b, 0) / periodLengths.length)
        : settings.defaultPeriodLength;
    const minPeriod = periodLengths.length > 0 ? Math.min(...periodLengths) : avgPeriod;
    const maxPeriod = periodLengths.length > 0 ? Math.max(...periodLengths) : avgPeriod;

    return {
      avgCycle, minCycle, maxCycle,
      avgPeriod, minPeriod, maxPeriod,
      totalCycles: cycles.length,
    };
  }, [cycles, settings]);

  // ─── Ruh hali frekansı ────────────────────────────────────────────────────────
  const moodFrequency = useMemo(() => {
    const freq: Partial<Record<MoodType, number>> = {};
    Object.values(dailyLogs).forEach((log) => {
      log.moods?.forEach((m) => { freq[m] = (freq[m] || 0) + 1; });
    });
    return Object.entries(freq)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 6) as [MoodType, number][];
  }, [dailyLogs]);

  // ─── Semptom frekansı ────────────────────────────────────────────────────────
  const symptomFrequency = useMemo(() => {
    const freq: Partial<Record<SymptomType, number>> = {};
    Object.values(dailyLogs).forEach((log) => {
      log.symptoms?.forEach((s) => { freq[s] = (freq[s] || 0) + 1; });
    });
    return Object.entries(freq)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 6) as [SymptomType, number][];
  }, [dailyLogs]);

  // ─── BBT Grafik verisi (son 14 gün) ─────────────────────────────────────────
  const bbtData = useMemo(() => {
    const sortedLogs = Object.entries(dailyLogs)
      .filter(([, l]) => l.temperature !== undefined && l.temperature > 0)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14);
    if (sortedLogs.length < 2) return null;
    return {
      labels: sortedLogs.map(([d]) => d.slice(5)),
      data: sortedLogs.map(([, l]) => l.temperature!),
    };
  }, [dailyLogs]);

  // ─── Kilo Grafik verisi (son 14 gün) ─────────────────────────────────────────
  const weightData = useMemo(() => {
    const sortedLogs = Object.entries(dailyLogs)
      .filter(([, l]) => l.weight !== undefined && l.weight > 0)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14);
    if (sortedLogs.length < 2) return null;
    return {
      labels: sortedLogs.map(([d]) => d.slice(5)),
      data: sortedLogs.map(([, l]) => l.weight!),
    };
  }, [dailyLogs]);

  // ─── Su Grafik verisi (son 7 gün) ────────────────────────────────────────────
  const waterData = useMemo(() => {
    const sortedLogs = Object.entries(dailyLogs)
      .filter(([, l]) => l.waterGlasses !== undefined)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-7);
    if (sortedLogs.length < 2) return null;
    const total = sortedLogs.reduce((sum, [, l]) => sum + (l.waterGlasses || 0), 0);
    return {
      labels: sortedLogs.map(([d]) => d.slice(5)),
      data: sortedLogs.map(([, l]) => l.waterGlasses || 0),
      avg: Math.round(total / sortedLogs.length),
    };
  }, [dailyLogs]);

  // ─── Doktor Raporu Paylaşım ────────────────────────────────────────────────
  const handleShareReport = async () => {
    if (!cycleStats && Object.keys(dailyLogs).length === 0) {
      Alert.alert(t('common.error'), t('report.no_data'));
      return;
    }

    const stats = cycleStats;
    const lastLog = Object.keys(dailyLogs).sort().reverse()[0];
    const reportDate = new Date().toLocaleDateString();

    const report = [
      `📋 ${t('report.title')} — ADETİM`,
      `${t('report.date')}: ${reportDate}`,
      '',
      '═══════════════════════════',
      `📊 ${t('stats.cycle_length')}`,
      `   ${t('stats.average')}: ${stats?.avgCycle ?? settings.defaultCycleLength} ${t('common.days')}`,
      `   ${t('stats.shortest')}: ${stats?.minCycle ?? '—'} ${t('common.days')}`,
      `   ${t('stats.longest')}: ${stats?.maxCycle ?? '—'} ${t('common.days')}`,
      '',
      `📅 ${t('stats.period_length')}`,
      `   ${t('stats.average')}: ${stats?.avgPeriod ?? settings.defaultPeriodLength} ${t('common.days')}`,
      `   ${t('stats.shortest')}: ${stats?.minPeriod ?? '—'} ${t('common.days')}`,
      `   ${t('stats.longest')}: ${stats?.maxPeriod ?? '—'} ${t('common.days')}`,
      '',
      `🔄 ${t('report.total_cycles')}: ${stats?.totalCycles ?? cycles.length}`,
      `📆 ${t('report.last_period')}: ${settings.lastPeriodDate || '—'}`,
      '',
      '═══════════════════════════',
      `⚠️ ${t('report.generated')}`,
    ].join('\n');

    try {
      await Share.share({ message: report, title: t('report.title') });
    } catch (e) {
      Alert.alert(t('common.error'), t('report.share_error'));
    }
  };

  const chartConfig = {
    backgroundColor: 'transparent',
    backgroundGradientFrom: isDarkMode ? '#1E1B2E' : '#FFFFFF',
    backgroundGradientTo: isDarkMode ? '#1E1B2E' : '#FFFFFF',
    color: (opacity = 1) => theme.primary + Math.round(opacity * 255).toString(16).padStart(2, '0'),
    labelColor: () => theme.textTertiary,
    strokeWidth: 2,
    propsForDots: { r: '4', strokeWidth: '2', stroke: theme.primary },
    decimalPlaces: 1,
  };

  const noData = !cycleStats && moodFrequency.length === 0 && symptomFrequency.length === 0;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={[styles.contentContainer, { paddingTop: insets.top + 20, paddingBottom: 120 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Başlık + Rapor Paylaş */}
      <Animated.View entering={FadeInDown.delay(100)} style={styles.titleRow}>
        <Text style={[styles.title, { color: theme.text }]}>{t('stats.title')}</Text>
        <TouchableOpacity
          style={[styles.shareBtn, { backgroundColor: theme.primary }]}
          onPress={handleShareReport}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons name="share-variant" size={18} color="#FFF" />
          <Text style={styles.shareBtnText}>{t('settings.export_report')}</Text>
        </TouchableOpacity>
      </Animated.View>

      {noData ? (
        <View style={styles.emptyState}>
          <MaterialCommunityIcons name="chart-line" size={64} color={theme.textTertiary} />
          <Text style={[styles.emptyText, { color: theme.textSecondary }]}>{t('stats.no_data')}</Text>
        </View>
      ) : (
        <>
          {/* Döngü Kartları */}
          {cycleStats && (
            <Animated.View entering={FadeInDown.delay(200)}>
              <View style={styles.statsCardRow}>
                {/* Döngü Uzunluğu */}
                <View style={[styles.statsCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                  <LinearGradient
                    colors={[theme.primary + '20', theme.primary + '05']}
                    style={styles.statsCardHeader}
                  >
                    <MaterialCommunityIcons name="calendar-sync" size={22} color={theme.primary} />
                    <Text style={[styles.statsCardTitle, { color: theme.primary }]}>
                      {t('stats.cycle_length')}
                    </Text>
                  </LinearGradient>
                  <StatRow label={t('stats.average')} value={`${cycleStats.avgCycle} ${t('common.days')}`} theme={theme} highlight />
                  <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
                  <StatRow label={t('stats.shortest')} value={`${cycleStats.minCycle} ${t('common.days')}`} theme={theme} />
                  <StatRow label={t('stats.longest')} value={`${cycleStats.maxCycle} ${t('common.days')}`} theme={theme} />
                </View>

                {/* Adet Süresi */}
                <View style={[styles.statsCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                  <LinearGradient
                    colors={[CyclePhaseColors.period + '20', CyclePhaseColors.period + '05']}
                    style={styles.statsCardHeader}
                  >
                    <MaterialCommunityIcons name="water" size={22} color={CyclePhaseColors.period} />
                    <Text style={[styles.statsCardTitle, { color: CyclePhaseColors.period }]}>
                      {t('stats.period_length')}
                    </Text>
                  </LinearGradient>
                  <StatRow label={t('stats.average')} value={`${cycleStats.avgPeriod} ${t('common.days')}`} theme={theme} highlight />
                  <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
                  <StatRow label={t('stats.shortest')} value={`${cycleStats.minPeriod} ${t('common.days')}`} theme={theme} />
                  <StatRow label={t('stats.longest')} value={`${cycleStats.maxPeriod} ${t('common.days')}`} theme={theme} />
                </View>
              </View>
            </Animated.View>
          )}

          {/* BBT Grafiği */}
          {bbtData && (
            <Animated.View entering={FadeInDown.delay(300)}>
              <View style={[styles.chartCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <View style={styles.chartHeader}>
                  <MaterialCommunityIcons name="thermometer" size={20} color="#E8446A" />
                  <Text style={[styles.chartTitle, { color: theme.text }]}>{t('stats.bbt_chart')}</Text>
                </View>
                <LineChart
                  data={{
                    labels: bbtData.labels,
                    datasets: [{ data: bbtData.data, color: () => '#E8446A', strokeWidth: 2 }],
                  }}
                  width={CHART_WIDTH}
                  height={200}
                  chartConfig={{ ...chartConfig, color: (opacity = 1) => `rgba(232,68,106,${opacity})` }}
                  bezier
                  style={styles.chart}
                  withInnerLines={false}
                  withOuterLines={false}
                  withHorizontalLabels
                />
              </View>
            </Animated.View>
          )}

          {/* Kilo Grafiği */}
          {weightData && (
            <Animated.View entering={FadeInDown.delay(350)}>
              <View style={[styles.chartCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <View style={styles.chartHeader}>
                  <MaterialCommunityIcons name="scale-bathroom" size={20} color="#26D9B0" />
                  <Text style={[styles.chartTitle, { color: theme.text }]}>{t('stats.weight_chart')}</Text>
                </View>
                <LineChart
                  data={{
                    labels: weightData.labels,
                    datasets: [{ data: weightData.data, color: () => '#26D9B0', strokeWidth: 2 }],
                  }}
                  width={CHART_WIDTH}
                  height={200}
                  chartConfig={{ ...chartConfig, color: (opacity = 1) => `rgba(38,217,176,${opacity})` }}
                  bezier
                  style={styles.chart}
                  withInnerLines={false}
                  withOuterLines={false}
                />
              </View>
            </Animated.View>
          )}

          {/* Su Grafiği */}
          {waterData && (
            <Animated.View entering={FadeInDown.delay(400)}>
              <View style={[styles.chartCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <View style={styles.chartHeader}>
                  <MaterialCommunityIcons name="cup-water" size={20} color="#5B8DEF" />
                  <Text style={[styles.chartTitle, { color: theme.text }]}>{t('stats.water_chart')}</Text>
                  <View style={[styles.avgBadge, { backgroundColor: '#5B8DEF20' }]}>
                    <Text style={{ color: '#5B8DEF', fontSize: 12, fontWeight: '700' }}>
                      {t('stats.water_avg')}: {waterData.avg} {t('stats.glasses')}
                    </Text>
                  </View>
                </View>
                <BarChart
                  data={{
                    labels: waterData.labels,
                    datasets: [{ data: waterData.data }],
                  }}
                  width={CHART_WIDTH}
                  height={200}
                  chartConfig={{ ...chartConfig, color: (opacity = 1) => `rgba(91,141,239,${opacity})` }}
                  style={styles.chart}
                  withInnerLines={false}
                  showBarTops={false}
                  yAxisLabel=""
                  yAxisSuffix=" 🥛"
                />
              </View>
            </Animated.View>
          )}

          {/* Ruh Hali Analizi */}
          {moodFrequency.length > 0 && (
            <Animated.View entering={FadeInDown.delay(450)}>
              <View style={[styles.sectionCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('stats.mood_analysis')}</Text>
                <View style={styles.chipGrid}>
                  {moodFrequency.map(([mood, count]) => (
                    <View
                      key={mood}
                      style={[styles.chip, { backgroundColor: VIPColors.gold + '15', borderColor: VIPColors.gold + '30' }]}
                    >
                      <Text style={styles.chipEmoji}>{MOOD_EMOJIS[mood] || '😐'}</Text>
                      <Text style={[styles.chipLabel, { color: theme.text }]}>{t(`moods.${mood}`)}</Text>
                      <View style={[styles.chipcount, { backgroundColor: VIPColors.gold + '30' }]}>
                        <Text style={[styles.chipcountText, { color: VIPColors.gold }]}>{count}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            </Animated.View>
          )}

          {/* Semptom Analizi */}
          {symptomFrequency.length > 0 && (
            <Animated.View entering={FadeInDown.delay(500)}>
              <View style={[styles.sectionCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('stats.symptom_analysis')}</Text>
                <View style={styles.chipGrid}>
                  {symptomFrequency.map(([sym, count]) => (
                    <View
                      key={sym}
                      style={[styles.chip, { backgroundColor: '#26D9B015', borderColor: '#26D9B030' }]}
                    >
                      <Text style={styles.chipEmoji}>{SYMPTOM_ICONS[sym] || '💊'}</Text>
                      <Text style={[styles.chipLabel, { color: theme.text }]}>{t(`symptoms.${sym}`)}</Text>
                      <View style={[styles.chipcount, { backgroundColor: '#26D9B030' }]}>
                        <Text style={[styles.chipcountText, { color: '#26D9B0' }]}>{count}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            </Animated.View>
          )}
        </>
      )}
    </ScrollView>
  );
}

// ─── Küçük yardımcı bileşen ──────────────────────────────────────────────────
function StatRow({
  label, value, theme, highlight = false
}: { label: string; value: string; theme: any; highlight?: boolean }) {
  return (
    <View style={statRowStyles.row}>
      <Text style={[statRowStyles.label, { color: theme.textSecondary }]}>{label}</Text>
      <Text
        style={[
          statRowStyles.value,
          { color: highlight ? theme.primary : theme.text },
          highlight && { fontSize: 18, fontWeight: '800' },
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

const statRowStyles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  label: { fontSize: 14, fontWeight: '500' },
  value: { fontSize: 16, fontWeight: '700' },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: { padding: 24 },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: 0.5 },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
  },
  shareBtnText: { fontSize: 12, fontWeight: '700', color: '#FFF' },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 80, gap: 16 },
  emptyText: { fontSize: 16, fontWeight: '500', textAlign: 'center' },
  // Cards
  statsCardRow: { flexDirection: 'row', gap: 14, marginBottom: 20 },
  statsCard: {
    flex: 1,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    padding: 0,
  },
  statsCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 14,
    marginBottom: 4,
  },
  statsCardTitle: { fontSize: 14, fontWeight: '700', flex: 1, flexShrink: 1 },
  statDivider: { height: 1, marginHorizontal: 14, marginVertical: 4 },
  // Charts
  chartCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 20,
    overflow: 'hidden',
  },
  chartHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  chartTitle: { fontSize: 15, fontWeight: '700', flex: 1 },
  avgBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  chart: { borderRadius: 12, marginLeft: -16 },
  // Analysis
  sectionCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    marginBottom: 20,
  },
  sectionTitle: { fontSize: 18, fontWeight: '700', marginBottom: 14 },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  chipEmoji: { fontSize: 16 },
  chipLabel: { fontSize: 13, fontWeight: '600', flexShrink: 1 },
  chipcount: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  chipcountText: { fontSize: 11, fontWeight: '800' },
});
