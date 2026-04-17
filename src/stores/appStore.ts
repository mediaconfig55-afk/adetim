import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Settings, DEFAULT_SETTINGS, Cycle, DailyLog } from '../types/cycle';
import { NotificationService } from '../services/NotificationService';
import { todayStr, daysBetween } from '../services/CycleEngine';

interface AppState {
  // Settings
  settings: Settings;
  updateSettings: (partial: Partial<Settings>) => void;

  // Cycles
  cycles: Cycle[];
  addCycle: (cycle: Cycle) => void;
  updateCycle: (id: string, partial: Partial<Cycle>) => void;
  startPeriod: () => void;
  endPeriod: () => void;

  // Daily Logs
  dailyLogs: Record<string, DailyLog>;
  setDailyLog: (date: string, log: DailyLog) => void;
  getDailyLog: (date: string) => DailyLog | undefined;

  // Theme
  isDarkMode: boolean;
  toggleDarkMode: () => void;

  // Security
  isUnlocked: boolean;
  setUnlocked: (val: boolean) => void;

  // Persistence
  loadData: () => Promise<void>;
  saveData: () => Promise<void>;
}

const STORAGE_KEY = '@adetim/app_data';

// Bildirim schedule'ını debounce et — hızlı ardışık kayıtlarda birbirini iptal etmeyi önle
let notifDebounceTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleNotificationsDebounced(cycles: Cycle[], settings: Settings) {
  if (notifDebounceTimer) clearTimeout(notifDebounceTimer);
  notifDebounceTimer = setTimeout(() => {
    NotificationService.scheduleCycleNotifications(cycles, settings).catch(
      (e) => console.warn('Notification schedule error:', e)
    );
  }, 500);
}

// Yarış durumlarını (race condition) önlemek için kayıt işlemini sıraya koyuyoruz
let saveQueue: Promise<void> = Promise.resolve();

export const useAppStore = create<AppState>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  cycles: [],
  dailyLogs: {},
  isDarkMode: false,
  isUnlocked: false,

  setUnlocked: (val) => set({ isUnlocked: val }),

  updateSettings: (partial) => {
    set((state) => ({
      settings: { ...state.settings, ...partial },
    }));
    get().saveData();
  },

  addCycle: (cycle) => {
    set((state) => ({
      cycles: [...state.cycles, cycle],
    }));
    get().saveData();
  },

  updateCycle: (id, partial) => {
    set((state) => ({
      cycles: state.cycles.map((c) =>
        c.id === id ? { ...c, ...partial } : c
      ),
    }));
    get().saveData();
  },

  // Yeni döngü başlat (adet başladı)
  startPeriod: () => {
    const today = todayStr();
    const state = get();

    // Eğer halihazırda aktif (endDate'siz) döngü varsa, önce onu kapat
    const activeCycle = state.cycles.find((c) => !c.endDate);
    if (activeCycle) {
      const len = daysBetween(activeCycle.startDate, today);
      set((s) => ({
        cycles: s.cycles.map((c) =>
          c.id === activeCycle.id
            ? { ...c, endDate: today, length: len > 0 ? len : 1 }
            : c
        ),
      }));
    }

    // Yeni döngü oluştur
    const newCycle: Cycle = {
      id: `cycle_${Date.now()}`,
      startDate: today,
      createdAt: new Date().toISOString(),
    };

    set((s) => ({
      cycles: [...s.cycles, newCycle],
      settings: { ...s.settings, lastPeriodDate: today },
    }));
    get().saveData();
  },

  // Aktif döngünün adet fazını bitir (adet bitti — döngü kapanmaz, sonraki adet başlayana kadar açık kalır)
  endPeriod: () => {
    const today = todayStr();
    const state = get();
    // endDate olmayan VE periodLength atanmamış döngü = adet hâlâ devam ediyor
    const activeCycle = state.cycles.find((c) => !c.endDate && !c.periodLength);
    if (!activeCycle) return;

    const periodLen = daysBetween(activeCycle.startDate, today);
    set((s) => ({
      cycles: s.cycles.map((c) =>
        c.id === activeCycle.id
          ? { ...c, periodLength: periodLen > 0 ? periodLen : 1 }
          : c
      ),
    }));
    get().saveData();
  },

  setDailyLog: (date, log) => {
    // Aktif döngü ile ilişkilendir
    const activeCycle = get().cycles.find((c) => !c.endDate);
    const enrichedLog: DailyLog = {
      ...log,
      cycleId: log.cycleId || activeCycle?.id,
    };
    set((state) => ({
      dailyLogs: { ...state.dailyLogs, [date]: enrichedLog },
    }));
    get().saveData();
  },

  getDailyLog: (date) => {
    return get().dailyLogs[date];
  },

  toggleDarkMode: () => {
    set((state) => {
      const newDarkMode = !state.isDarkMode;
      return {
        isDarkMode: newDarkMode,
        settings: { ...state.settings, darkMode: newDarkMode },
      };
    });
    get().saveData();
  },

  loadData: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        const loadedSettings = { ...DEFAULT_SETTINGS, ...data.settings };
        set({
          settings: loadedSettings,
          cycles: data.cycles || [],
          dailyLogs: data.dailyLogs || {},
          isDarkMode: loadedSettings.darkMode || false,
        });
      }
    } catch (e) {
      console.error('Failed to load data:', e);
    }
  },

  saveData: async () => {
    // Yeni kayıt işlemini kuyruğa ekle
    saveQueue = saveQueue.then(async () => {
      try {
        const state = get();
        const data = {
          settings: state.settings,
          cycles: state.cycles,
          dailyLogs: state.dailyLogs,
        };
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));

        // Bildirimleri debounce ile güncelle
        scheduleNotificationsDebounced(state.cycles, state.settings);
      } catch (e) {
        console.error('Failed to save data:', e);
      }
    });

    return saveQueue;
  },
}));
