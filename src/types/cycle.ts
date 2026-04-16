// ADETİM — Döngü & Log Tipleri

export interface Cycle {
  id: string;
  startDate: string;   // ISO date
  endDate?: string;     // ISO date
  length?: number;      // gün olarak döngü süresi
  periodLength?: number; // adet süresi (gün)
  createdAt: string;
}

export type FlowIntensity = 0 | 1 | 2 | 3 | 4 | 5;
// 0=yok, 1=spotting, 2=hafif, 3=orta, 4=yoğun, 5=çok yoğun

export type MoodType =
  | 'happy' | 'calm' | 'energetic' | 'playful' | 'grateful'
  | 'sad' | 'anxious' | 'irritable' | 'moody' | 'sensitive'
  | 'stressed' | 'tired' | 'confused' | 'angry' | 'hopeful';

export type SymptomType =
  | 'cramps' | 'headache' | 'backache' | 'bloating' | 'nausea'
  | 'fatigue' | 'acne' | 'breast_tenderness' | 'insomnia' | 'hot_flashes'
  | 'dizziness' | 'constipation' | 'diarrhea' | 'appetite_change'
  | 'joint_pain' | 'muscle_pain' | 'hair_loss' | 'dry_skin'
  | 'abdominal_pain' | 'migraine' | 'leg_cramps' | 'swelling'
  | 'spotting' | 'heavy_bleeding' | 'clots' | 'pelvic_pain'
  | 'lower_back_pain' | 'food_cravings' | 'weight_gain' | 'mood_swings';

export type CervicalMucusType =
  | 'dry' | 'sticky' | 'creamy' | 'watery' | 'egg_white';

export interface DailyLog {
  id: string;
  date: string;         // ISO date
  cycleId?: string;
  flow: FlowIntensity;
  temperature?: number;  // BBT (Bazal Beden Sıcaklığı)
  weight?: number;       // kg veya lb
  waterGlasses?: number; // Günlük su bardak sayısı (0-8+)
  moods: MoodType[];
  symptoms: SymptomType[];
  cervicalMucus?: CervicalMucusType;
  intercourse?: boolean;
  protected?: boolean;
  medication?: boolean;
  notes?: string;
  createdAt: string;
}

export type CyclePhase = 'menstrual' | 'follicular' | 'ovulation' | 'luteal';

export type GoalType = 'track' | 'conceive' | 'birth_control';

export interface CycleDay {
  date: string;
  phase: CyclePhase;
  dayOfCycle: number;
  isPeriod: boolean;
  isFertile: boolean;
  isOvulation: boolean;
  isPredicted: boolean;
}

export interface Settings {
  userName?: string;
  defaultCycleLength: number;
  defaultPeriodLength: number;
  lutealPhaseLength: number;
  temperatureUnit: 'celsius' | 'fahrenheit';
  weightUnit: 'kg' | 'lb';
  waterGoal: number; // günde hedef bardak sayısı (default: 8)
  theme: string;
  darkMode: boolean;
  language: string;
  goalType: GoalType;
  isPinEnabled: boolean;
  biometricEnabled: boolean;
  notificationsEnabled: boolean;
  reminderTime: string; // HH:mm format
  onboardingComplete: boolean;
  lastPeriodDate?: string;
}

export const DEFAULT_SETTINGS: Settings = {
  userName: '',
  defaultCycleLength: 28,
  defaultPeriodLength: 5,
  lutealPhaseLength: 14,
  temperatureUnit: 'celsius',
  weightUnit: 'kg',
  waterGoal: 8,
  theme: 'default',
  darkMode: false,
  language: 'tr',
  goalType: 'track',
  isPinEnabled: false,
  biometricEnabled: false,
  notificationsEnabled: false,
  reminderTime: '09:00',
  onboardingComplete: false,
};
