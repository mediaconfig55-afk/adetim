import { LightTheme, DarkTheme, CyclePhaseColors, VIPColors } from './colors';
export { LightTheme, DarkTheme, CyclePhaseColors, VIPColors };
export type { ThemeColors } from './colors';

export const getActiveTheme = (isDarkMode: boolean, themeKey: string) => {
  const baseTheme = isDarkMode ? DarkTheme : LightTheme;
  const primaryColors = {
    default: { primary: '#E8446A', light: '#FF6B8A', dark: '#C03055' },
    ocean: { primary: '#5B8DEF', light: '#7BA6F2', dark: '#3D65B2' },
    forest: { primary: '#26D9B0', light: '#50E3C2', dark: '#1AA182' },
    royal: { primary: '#B47AEA', light: '#CD9EF2', dark: '#8B5CC5' },
    gold: { primary: '#D4A76A', light: '#F0D9A8', dark: '#B8944F' },
  };
  
  const selected = primaryColors[themeKey as keyof typeof primaryColors] || primaryColors.default;
  
  return {
    ...baseTheme,
    primary: selected.primary,
    primaryLight: selected.light,
    primaryDark: selected.dark,
    primaryGradientStart: selected.primary,
    primaryGradientEnd: selected.dark,
    gradientPrimary: [selected.primary, selected.dark] as [string, string],
    tabBarActive: selected.primary,
    error: selected.primary,
  };
};

export const Fonts = {
  regular: 'System',
  medium: 'System',
  semibold: 'System',
  bold: 'System',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 28,
  full: 9999,
} as const;

export const FontSize = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 17,
  xl: 20,
  xxl: 28,
  xxxl: 36,
  display: 48,
} as const;
