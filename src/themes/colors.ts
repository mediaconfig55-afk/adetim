// ADETİM - VIP Premium Renk Paleti & Tema Sistemi

export const CyclePhaseColors = {
  period: '#E8446A',        // Derin rose - Adet günleri
  fertile: '#26D9B0',       // Parlak emerald  - Doğurgan günler
  ovulation: '#5B8DEF',     // Royal mavi - Ovülasyon günü
  luteal: '#B47AEA',        // Ametist - Luteal faz
  pms: '#F5A623',           // Altın turuncu - PMS günleri
  normal: '#1E1E32',        // Koyu arka plan - Normal günler
} as const;

export const VIPColors = {
  gold: '#D4A76A',
  goldLight: '#F0D9A8',
  goldDark: '#B8944F',
  rose: '#E8446A',
  roseLight: '#FF6B8A',
  roseDark: '#C03055',
  emerald: '#26D9B0',
  emeraldDark: '#1BA88A',
  amethyst: '#B47AEA',
  amethystDark: '#8B5CC5',
  sapphire: '#5B8DEF',
  sapphireDark: '#4070D0',
} as const;

export const LightTheme = {
  primary: '#E8446A',
  primaryLight: '#FF6B8A',
  primaryDark: '#C03055',
  primaryGradientStart: '#E8446A',
  primaryGradientEnd: '#FF6B8A',

  secondary: '#26D9B0',
  secondaryLight: '#5EEBC8',
  secondaryDark: '#1BA88A',

  accent: '#D4A76A',
  accentLight: '#F0D9A8',

  background: '#F4F2EF',
  backgroundSecondary: '#FFF8F2',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',

  text: '#1A1525',
  textSecondary: '#5C566B',
  textTertiary: '#9890A5',
  textOnPrimary: '#FFFFFF',

  border: '#E8E4DF',
  borderLight: '#F0EDE8',
  divider: '#EBE7E2',

  success: '#26D9B0',
  warning: '#F5A623',
  error: '#E8446A',
  info: '#5B8DEF',

  card: '#FFFFFF',
  cardShadow: 'rgba(26, 21, 37, 0.08)',
  overlay: 'rgba(26, 21, 37, 0.55)',

  tabBar: '#FFFFFF',
  tabBarBorder: '#EBE7E2',
  tabBarActive: '#E8446A',
  tabBarInactive: '#9890A5',

  // VIP gradient pairs
  gradientPrimary: ['#E8446A', '#FF6B8A'] as [string, string],
  gradientGold: ['#D4A76A', '#F0D9A8'] as [string, string],
  gradientDark: ['#1A1525', '#2D2640'] as [string, string],

  ...CyclePhaseColors,
} as const;

export const DarkTheme = {
  primary: '#E8446A',
  primaryLight: '#FF6B8A',
  primaryDark: '#C03055',
  primaryGradientStart: '#E8446A',
  primaryGradientEnd: '#B83358',

  secondary: '#26D9B0',
  secondaryLight: '#5EEBC8',
  secondaryDark: '#1BA88A',

  accent: '#D4A76A',
  accentLight: '#F0D9A8',

  background: '#0D0B14',
  backgroundSecondary: '#151221',
  surface: '#1A1630',
  surfaceElevated: '#221E3A',

  text: '#F0ECF5',
  textSecondary: '#A09BB0',
  textTertiary: '#6B6580',
  textOnPrimary: '#FFFFFF',

  border: '#2D2845',
  borderLight: '#221E3A',
  divider: '#221E3A',

  success: '#26D9B0',
  warning: '#F5A623',
  error: '#E8446A',
  info: '#5B8DEF',

  card: '#1A1630',
  cardShadow: 'rgba(0, 0, 0, 0.4)',
  overlay: 'rgba(0, 0, 0, 0.75)',

  tabBar: '#121020',
  tabBarBorder: '#1A1630',
  tabBarActive: '#E8446A',
  tabBarInactive: '#6B6580',

  // VIP gradient pairs
  gradientPrimary: ['#E8446A', '#B83358'] as [string, string],
  gradientGold: ['#D4A76A', '#B8944F'] as [string, string],
  gradientDark: ['#0D0B14', '#1A1630'] as [string, string],

  ...CyclePhaseColors,
} as const;

export type ThemeColors = typeof LightTheme;
