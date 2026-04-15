import { create } from 'zustand';
import { createMMKV } from 'react-native-mmkv';
import { Settings, DEFAULT_SETTINGS, Cycle, DailyLog } from '../types/cycle';
import { NotificationService } from '../services/NotificationService';

let storage: ReturnType<typeof createMMKV>;
try {
  storage = createMMKV({ id: 'adetim-storage' });
} catch (e) {
  // Fallback for environments where MMKV isn't available
  console.warn('MMKV not available, using in-memory storage');
  const memStore: Record<string, string> = {};
  storage = {
    getString: (key: string) => memStore[key] ?? undefined,
    set: (key: string, value: string) => { memStore[key] = value; },
    delete: (key: string) => { delete memStore[key]; },
    contains: (key: string) => key in memStore,
    getAllKeys: () => Object.keys(memStore),
    clearAll: () => { Object.keys(memStore).forEach(k => delete memStore[k]); },
  } as any;
}

interface AppState {
  // Settings
  settings: Settings;
  updateSettings: (partial: Partial<Settings>) => void;

  // Cycles
  cycles: Cycle[];
  addCycle: (cycle: Cycle) => void;
  updateCycle: (id: string, partial: Partial<Cycle>) => void;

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

  setDailyLog: (date, log) => {
    set((state) => ({
      dailyLogs: { ...state.dailyLogs, [date]: log },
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
      const raw = storage.getString(STORAGE_KEY);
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
    try {
      const state = get();
      const data = {
        settings: state.settings,
        cycles: state.cycles,
        dailyLogs: state.dailyLogs,
      };
      storage.set(STORAGE_KEY, JSON.stringify(data));
      
      // Update notifications whenever data is saved
      await NotificationService.scheduleCycleNotifications(state.cycles, state.settings);
    } catch (e) {
      console.error('Failed to save data:', e);
    }
  },
}));
