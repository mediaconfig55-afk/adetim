import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { useTranslation } from 'react-i18next';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { BarChart } from 'react-native-chart-kit';
import { useAppStore } from '../../src/stores/appStore';
import { getActiveTheme, LightTheme, DarkTheme, VIPColors, CyclePhaseColors } from '../../src/themes';
import { calculateAverageCycleLength, calculateAveragePeriodLength } from '../../src/services/CycleEngine';
import { MoodType } from '../../src/types/cycle';

const { width } = Dimensions.get('window');

const MOOD_EMOJIS: Record<string, string> = {
  happy: '😊', calm: '😌', energetic: '🤩', playful: '😋', grateful: '🙏',
  sad: '😢', anxious: '😟', irritable: '😤', moody: '😒', sensitive: '🥺',
  stressed: '😫', tired: '😴', confused: '😕', angry: '😡', hopeful: '✨'
};

const MOOD_COLORS: Record<string, string> = {
  happy: '#26D9B0', calm: '#5B8DEF', energetic: '#D4A76A', playful: '#E8446A', grateful: '#B47AEA',
  sad: '#6B6580', anxious: '#9890A5', irritable: '#E8446A', moody: '#F5A623', sensitive: '#E8446A',
  stressed: '#E8446A', tired: '#B47AEA', confused: '#6B6580', angry: '#E8446A', hopeful: '#26D9B0'
};

const formatDate = (dateStr: string) => {
  try {
    const d = new Date(dateStr);
    const months = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  } catch(e) {
    return dateStr;
  }
};

export default function StatsScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const isDarkMode = useAppStore((s) => s.isDarkMode);
  const settings = useAppStore((s) => s.settings);
  const cycles = useAppStore((s) => s.cycles);
  const dailyLogs = Object.values(useAppStore((s) => s.dailyLogs));
  const theme = getActiveTheme(isDarkMode, settings?.theme || 'default');

  const avgCycle = useMemo(() => calculateAverageCycleLength(cycles, 6), [cycles]);
  const avgPeriod = useMemo(() => calculateAveragePeriodLength(cycles, 6), [cycles]);

  const cycleChartData = useMemo(() => {
    const recentCycles = cycles.filter(c => c.length).slice(-6);
    if (recentCycles.length === 0) return { labels: ['Yok'], data: [0] };
    return {
      labels: recentCycles.map((_, i) => `${recentCycles.length - i} önce`),
      data: recentCycles.map(c => c.length || 0),
    };
  }, [cycles]);

  const periodChartData = useMemo(() => {
    const recentPeriods = cycles.filter(c => c.periodLength).slice(-6);
    if (recentPeriods.length === 0) return { labels: ['Yok'], data: [0] };
    return {
      labels: recentPeriods.map((_, i) => `${recentPeriods.length - i} önce`),
      data: recentPeriods.map(c => c.periodLength || 0),
    };
  }, [cycles]);

  const moodStats = useMemo(() => {
    let totals: Record<string, number> = {};
    let count = 0;
    dailyLogs.forEach(log => {
      log.moods.forEach(mood => {
        totals[mood] = (totals[mood] || 0) + 1;
        count++;
      });
    });

    if (count === 0) return [];
    
    const sorted = Object.entries(totals)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([mood, val]) => ({
        id: mood,
        emoji: MOOD_EMOJIS[mood] || '😐',
        pct: Math.round((val / count) * 100),
        color: MOOD_COLORS[mood] || '#E8446A'
      }));
      
    return sorted;
  }, [dailyLogs]);

  const sortedLogs = useMemo(() => {
    return [...dailyLogs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [dailyLogs]);

  // Tema rengini RGB'ye çevirelim
  const hexToRgb = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? { r: parseInt(result[1], 16), g: parseInt(result[2], 16), b: parseInt(result[3], 16) } : { r: 232, g: 68, b: 106 };
  };
  const pRgb = hexToRgb(theme.primary);

  const chartConfig = {
    backgroundGradientFrom: theme.surface,
    backgroundGradientTo: theme.surface,
    color: (opacity = 1) => `rgba(${pRgb.r}, ${pRgb.g}, ${pRgb.b}, ${opacity})`,
    labelColor: (opacity = 1) => theme.textSecondary,
    strokeWidth: 2,
    barPercentage: 0.6,
    useShadowColorFromDataset: false,
    decimalPlaces: 0,
    propsForBackgroundLines: {
      strokeWidth: 0,
    }
  };

  const periodChartConfig = {
    ...chartConfig,
    color: (opacity = 1) => `rgba(38, 217, 176, ${opacity})`,
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={[styles.contentContainer, { paddingTop: insets.top + 20 }]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.title, { color: theme.text }]}>{t('stats.title')}</Text>

      {/* Döngü Uzunluğu */}
      <Animated.View entering={FadeInDown.delay(100)}>
        <View style={[styles.statCard, { backgroundColor: theme.surface }]}>
          <View style={styles.statHeader}>
            <LinearGradient colors={[theme.primary + '20', theme.primary + '08']} style={styles.statIcon}>
              <MaterialCommunityIcons name="refresh" size={22} color={theme.primary} />
            </LinearGradient>
            <Text style={[styles.statTitle, { color: theme.text }]}>{t('stats.cycle_length')}</Text>
          </View>
          <View style={styles.statRow}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.primary }]}>{avgCycle}</Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>{t('stats.average')}</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: theme.divider }]} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.text }]}>{Math.max(21, avgCycle - 3)}</Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>{t('stats.shortest')}</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: theme.divider }]} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.text }]}>{Math.min(35, avgCycle + 3)}</Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>{t('stats.longest')}</Text>
            </View>
          </View>

          {cycleChartData.data[0] !== 0 ? (
            <View style={styles.chartContainer}>
              <BarChart
                data={{
                  labels: cycleChartData.labels,
                  datasets: [{ data: cycleChartData.data }]
                }}
                width={width - 80}
                height={160}
                yAxisLabel=""
                yAxisSuffix=""
                chartConfig={chartConfig}
                verticalLabelRotation={0}
                showValuesOnTopOfBars={true}
                withInnerLines={false}
                style={styles.chartStyle}
              />
            </View>
          ) : (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons name="chart-bar" size={36} color={theme.textTertiary} />
              <Text style={[styles.emptyText, { color: theme.textTertiary }]}>Henüz yeterli döngü verisi yok</Text>
            </View>
          )}
        </View>
      </Animated.View>

      {/* Adet Süresi */}
      <Animated.View entering={FadeInDown.delay(200)}>
        <View style={[styles.statCard, { backgroundColor: theme.surface }]}>
          <View style={styles.statHeader}>
            <LinearGradient colors={['#26D9B020', '#26D9B008']} style={styles.statIcon}>
              <MaterialCommunityIcons name="water" size={22} color="#26D9B0" />
            </LinearGradient>
            <Text style={[styles.statTitle, { color: theme.text }]}>{t('stats.period_length')}</Text>
          </View>
          <View style={styles.statRow}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: '#26D9B0' }]}>{avgPeriod}</Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>{t('stats.average')}</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: theme.divider }]} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.text }]}>{Math.max(3, avgPeriod - 1)}</Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>{t('stats.shortest')}</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: theme.divider }]} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.text }]}>{Math.min(8, avgPeriod + 2)}</Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>{t('stats.longest')}</Text>
            </View>
          </View>

          {periodChartData.data[0] !== 0 ? (
             <View style={styles.chartContainer}>
               <BarChart
                 data={{
                   labels: periodChartData.labels,
                   datasets: [{ data: periodChartData.data }]
                 }}
                 width={width - 80}
                 height={160}
                 yAxisLabel=""
                 yAxisSuffix=""
                 chartConfig={periodChartConfig}
                 verticalLabelRotation={0}
                 showValuesOnTopOfBars={true}
                 withInnerLines={false}
                 style={styles.chartStyle}
               />
             </View>
          ) : (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons name="water-outline" size={36} color={theme.textTertiary} />
              <Text style={[styles.emptyText, { color: theme.textTertiary }]}>Henüz adet süresi verisi yok</Text>
            </View>
          )}
        </View>
      </Animated.View>

      {/* Ruh Hali Analizi */}
      <Animated.View entering={FadeInDown.delay(300)}>
        <View style={[styles.statCard, { backgroundColor: theme.surface }]}>
          <View style={styles.statHeader}>
            <LinearGradient colors={['#D4A76A20', '#D4A76A08']} style={styles.statIcon}>
              <MaterialCommunityIcons name="emoticon-outline" size={22} color="#D4A76A" />
            </LinearGradient>
            <Text style={[styles.statTitle, { color: theme.text }]}>{t('stats.mood_analysis')}</Text>
          </View>
          <View style={styles.moodChart}>
            {moodStats.length > 0 ? moodStats.map((m, i) => (
              <View key={i} style={styles.moodRow}>
                <Text style={styles.moodEmoji}>{m.emoji}</Text>
                <View style={[styles.moodBarTrack, { backgroundColor: isDarkMode ? '#221E3A' : '#F0EDE8' }]}>
                  <LinearGradient
                    colors={[m.color, m.color + '80']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[styles.moodBarFill, { width: `${m.pct}%` }]}
                  />
                </View>
                <Text style={[styles.moodPct, { color: theme.textSecondary }]}>{m.pct}%</Text>
              </View>
            )) : (
              <Text style={[{ color: theme.textSecondary, textAlign: 'center', marginTop: 10 }]}>
                {t('stats.no_data')}
              </Text>
            )}
          </View>
        </View>
      </Animated.View>

      {/* Geçmiş Kayıtlar (History) */}
      <Animated.View entering={FadeInDown.delay(400)}>
        <View style={[styles.statCard, { backgroundColor: theme.surface }]}>
          <View style={styles.statHeader}>
            <LinearGradient colors={['#5B8DEF20', '#5B8DEF08']} style={styles.statIcon}>
              <MaterialCommunityIcons name="history" size={22} color="#5B8DEF" />
            </LinearGradient>
            <Text style={[styles.statTitle, { color: theme.text }]}>Geçmiş Kayıtlar</Text>
          </View>

          {sortedLogs.length > 0 ? (
            <View style={styles.historyList}>
              {sortedLogs.map((log, index) => (
                <View key={log.id}>
                  {index > 0 && <View style={[styles.historyDivider, { backgroundColor: theme.divider }]} />}
                  <View style={styles.historyItem}>
                    <Text style={[styles.historyDate, { color: theme.text }]}>{formatDate(log.date)}</Text>
                    
                    <View style={styles.historyTags}>
                      {log.flow > 0 && (
                        <View style={[styles.historyTag, { backgroundColor: theme.primary + '15', borderColor: theme.primary + '30' }]}>
                          <Text style={styles.tagEmoji}>🩸</Text>
                          <Text style={[styles.tagText, { color: theme.primary }]}>{t(`log.flow_${['none','spotting','light','medium','heavy','very_heavy'][log.flow] || 'medium'}`)}</Text>
                        </View>
                      )}
                      
                      {log.moods.map(mood => (
                        <View key={mood} style={[styles.historyTag, { backgroundColor: (MOOD_COLORS[mood] || '#999') + '15', borderColor: (MOOD_COLORS[mood] || '#999') + '30' }]}>
                          <Text style={styles.tagEmoji}>{MOOD_EMOJIS[mood]}</Text>
                          <Text style={[styles.tagText, { color: MOOD_COLORS[mood] }]}>{t(`moods.${mood}`)}</Text>
                        </View>
                      ))}

                      {log.symptoms.map(symp => (
                        <View key={symp} style={[styles.historyTag, { backgroundColor: VIPColors.gold + '15', borderColor: VIPColors.gold + '30' }]}>
                          <Text style={[styles.tagText, { color: VIPColors.gold }]}>{t(`symptoms.${symp}`)}</Text>
                        </View>
                      ))}
                    </View>
                    
                    {log.notes && (
                      <Text style={[styles.historyNotes, { color: theme.textSecondary }]}>"{log.notes}"</Text>
                    )}
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <Text style={[{ color: theme.textSecondary, textAlign: 'center', marginTop: 10 }]}>
              Henüz bir günlük kaydınız bulunmuyor.
            </Text>
          )}
        </View>
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: { padding: 20, paddingBottom: 120 },
  title: { fontSize: 28, fontWeight: '800', marginBottom: 20, letterSpacing: 0.5 },
  statCard: {
    borderRadius: 20, padding: 20, marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 4,
  },
  statHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  statIcon: { width: 42, height: 42, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  statTitle: { fontSize: 17, fontWeight: '700' },
  statRow: { flexDirection: 'row', alignItems: 'center' },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 28, fontWeight: '800' },
  statLabel: { fontSize: 12, fontWeight: '500', marginTop: 2 },
  statDivider: { width: 1, height: 40 },
  chartContainer: {
    marginTop: 20,
    alignItems: 'center',
  },
  chartStyle: {
    marginVertical: 8,
    borderRadius: 16,
  },
  moodChart: { gap: 10 },
  moodRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  moodEmoji: { fontSize: 22, width: 30 },
  moodBarTrack: { flex: 1, height: 12, borderRadius: 6, overflow: 'hidden' },
  moodBarFill: { height: '100%', borderRadius: 6 },
  moodPct: { fontSize: 13, fontWeight: '600', width: 36, textAlign: 'right' },
  historyList: { marginTop: 5 },
  historyItem: { paddingVertical: 12 },
  historyDate: { fontSize: 15, fontWeight: '700', marginBottom: 8 },
  historyDivider: { height: 1, width: '100%', marginVertical: 4 },
  historyTags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  historyTag: { 
    flexDirection: 'row', alignItems: 'center', gap: 4, 
    paddingHorizontal: 10, paddingVertical: 6, 
    borderRadius: 12, borderWidth: 1 
  },
  tagEmoji: { fontSize: 14 },
  tagText: { fontSize: 12, fontWeight: '600' },
  historyNotes: { fontSize: 14, fontStyle: 'italic', marginTop: 8, paddingLeft: 4 },
  emptyState: { alignItems: 'center', paddingVertical: 20, gap: 8 },
  emptyText: { fontSize: 13, fontWeight: '500', textAlign: 'center' },
});
