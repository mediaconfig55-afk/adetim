// ADETİM - Döngü Tahmin Motoru
import { Cycle, CycleDay, CyclePhase } from '../types/cycle';

/**
 * Ortalama döngü uzunluğunu hesaplar (son N döngü)
 */
export function calculateAverageCycleLength(cycles: Cycle[], count = 6): number {
  const completedCycles = cycles.filter((c) => c.length && c.length > 0);
  if (completedCycles.length === 0) return 28;

  const recent = completedCycles.slice(-count);
  const sum = recent.reduce((acc, c) => acc + (c.length || 28), 0);
  return Math.round(sum / recent.length);
}

/**
 * Ortalama adet süresini hesaplar
 */
export function calculateAveragePeriodLength(cycles: Cycle[], count = 6): number {
  const withPeriod = cycles.filter((c) => c.periodLength && c.periodLength > 0);
  if (withPeriod.length === 0) return 5;

  const recent = withPeriod.slice(-count);
  const sum = recent.reduce((acc, c) => acc + (c.periodLength || 5), 0);
  return Math.round(sum / recent.length);
}

/**
 * İki tarih arasındaki gün farkını hesaplar
 */
export function daysBetween(date1: string, date2: string): number {
  const d1 = new Date(date1);
  const d2 = new Date(date2);
  d1.setHours(0, 0, 0, 0);
  d2.setHours(0, 0, 0, 0);
  return Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
}

/**
 * Tarihe gün ekler
 */
export function addDays(dateStr: string, days: number): string {
  const date = new Date(dateStr);
  date.setDate(date.getDate() + days);
  return date.toISOString().split('T')[0];
}

/**
 * Bugünün tarihini ISO string olarak döndürür
 */
export function todayStr(): string {
  return new Date().toISOString().split('T')[0];
}

/**
 * Sonraki adet başlangıç tarihini tahmin eder
 */
export function predictNextPeriod(
  lastPeriodStart: string,
  avgCycleLength: number
): string {
  const today = todayStr();
  let nextDate = lastPeriodStart;

  // Geçmişteyse, bugüne kadar ileri sar
  while (nextDate <= today) {
    nextDate = addDays(nextDate, avgCycleLength);
  }

  return nextDate;
}

/**
 * Ovülasyon gününü tahmin eder (sonraki adet - luteal faz)
 */
export function predictOvulation(
  nextPeriodDate: string,
  lutealPhaseLength: number = 14
): string {
  return addDays(nextPeriodDate, -lutealPhaseLength);
}

/**
 * Doğurgan pencereyi hesaplar (ovülasyon - 5 gün ... ovülasyon + 1 gün)
 */
export function getFertileWindow(ovulationDate: string): {
  start: string;
  end: string;
} {
  return {
    start: addDays(ovulationDate, -5),
    end: addDays(ovulationDate, 1),
  };
}

/**
 * Belirli bir tarihin döngü fazını belirler
 */
export function getCyclePhase(
  date: string,
  periodStartDate: string,
  avgPeriodLength: number,
  avgCycleLength: number,
  lutealPhaseLength: number = 14
): CyclePhase {
  const dayOfCycle = daysBetween(periodStartDate, date) + 1;

  if (dayOfCycle < 1 || dayOfCycle > avgCycleLength) {
    // Döngü dışında, yeni döngünün başlangıcına göre hesapla
    const adjustedDay = ((dayOfCycle - 1) % avgCycleLength) + 1;
    return getPhaseForDay(adjustedDay, avgPeriodLength, avgCycleLength, lutealPhaseLength);
  }

  return getPhaseForDay(dayOfCycle, avgPeriodLength, avgCycleLength, lutealPhaseLength);
}

function getPhaseForDay(
  day: number,
  periodLength: number,
  cycleLength: number,
  lutealPhaseLength: number
): CyclePhase {
  const ovulationDay = cycleLength - lutealPhaseLength;
  const fertileStart = ovulationDay - 5;

  if (day <= periodLength) return 'menstrual';
  if (day < fertileStart) return 'follicular';
  if (day >= fertileStart && day <= ovulationDay + 1) return 'ovulation';
  return 'luteal';
}

/**
 * Bir ayın tüm döngü günlerini hesaplar
 */
export function getMonthCycleDays(
  year: number,
  month: number,
  lastPeriodStart: string,
  avgCycleLength: number,
  avgPeriodLength: number,
  lutealPhaseLength: number = 14
): CycleDay[] {
  const days: CycleDay[] = [];
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const totalDays = daysBetween(lastPeriodStart, dateStr);
    const dayOfCycle = totalDays >= 0
      ? (totalDays % avgCycleLength) + 1
      : ((totalDays % avgCycleLength) + avgCycleLength) % avgCycleLength + 1;

    const ovulationDay = avgCycleLength - lutealPhaseLength;
    const fertileStart = ovulationDay - 5;

    const phase = getPhaseForDay(dayOfCycle, avgPeriodLength, avgCycleLength, lutealPhaseLength);
    const isPeriod = dayOfCycle <= avgPeriodLength;
    const isFertile = dayOfCycle >= fertileStart && dayOfCycle <= ovulationDay + 1;
    const isOvulation = dayOfCycle === ovulationDay;

    days.push({
      date: dateStr,
      phase,
      dayOfCycle,
      isPeriod,
      isFertile,
      isOvulation,
      isPredicted: totalDays > 0,
    });
  }

  return days;
}

/**
 * Adetinize kaç gün kaldığını hesaplar
 */
export function daysUntilNextPeriod(
  lastPeriodStart: string,
  avgCycleLength: number
): number {
  const today = todayStr();
  const nextPeriod = predictNextPeriod(lastPeriodStart, avgCycleLength);
  return daysBetween(today, nextPeriod);
}

/**
 * Ovülasyona kaç gün kaldığını hesaplar
 */
export function daysUntilNextOvulation(
  lastPeriodStart: string,
  avgCycleLength: number,
  lutealPhaseLength: number = 14
): number {
  const today = todayStr();
  const nextPeriod = predictNextPeriod(lastPeriodStart, avgCycleLength);
  const ovulationDate = predictOvulation(nextPeriod, lutealPhaseLength);

  let diff = daysBetween(today, ovulationDate);
  if (diff < 0) {
    // Bu döngüdeki ovülasyon geçtiyse, sonraki döngüdekini hesapla
    const nextNextPeriod = addDays(nextPeriod, avgCycleLength);
    const nextOvulation = predictOvulation(nextNextPeriod, lutealPhaseLength);
    diff = daysBetween(today, nextOvulation);
  }

  return diff;
}

/**
 * Bugünkü döngü gününü hesaplar
 */
export function getCurrentCycleDay(
  lastPeriodStart: string,
  avgCycleLength: number
): number {
  const today = todayStr();
  const totalDays = daysBetween(lastPeriodStart, today);
  if (totalDays < 0) return 1;
  return (totalDays % avgCycleLength) + 1;
}
