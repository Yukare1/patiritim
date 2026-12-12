import { Platform, type ViewStyle } from 'react-native';

export const COLORS = {
  oatmeal: '#FAF6F0',
  oatmealDeep: '#F2EAE0',
  surface: '#FFFFFF',
  surfaceWarm: '#FDFBF7',
  border: '#E6DDD0',
  borderStrong: '#D3C7B6',

  pine: '#1E3A2F',
  pineLight: '#2E5546',
  pineMuted: '#4A6E5F',
  sage: '#DCE7DF',
  sageSoft: '#EDF4EF',

  terracotta: '#E05A3F',
  terracottaDark: '#C2462D',
  terracottaSoft: '#FDECE8',

  amber: '#F2A93B',
  amberDark: '#C57F15',
  amberSoft: '#FEF4E2',

  calmGreen: '#2F7D57',
  calmGreenSoft: '#E3F3EA',

  sky: '#246B82',
  skySoft: '#E4F2F6',

  lavender: '#65549E',
  lavenderSoft: '#EFEBF9',

  codeRed: '#C9342B',
  codeRedSoft: '#FDE8E6',

  ink: '#1B1F1D',
  inkSecondary: '#4A544F',
  inkMuted: '#727D77',
  inkSubtle: '#9AA49F',

  white: '#FFFFFF',
  black: '#111412',
} as const;

export const FONTS = {
  editorial: Platform.select({
    ios: 'Georgia',
    android: 'serif',
    web: 'Georgia, "Iowan Old Style", "Palatino Linotype", serif',
    default: 'serif',
  }),
  sans: Platform.select({
    ios: 'System',
    android: 'sans-serif',
    web: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    default: 'System',
  }),
  mono: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    web: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    default: 'monospace',
  }),
} as const;

export const RADII = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
} as const;

export const SPACING = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
} as const;

export const SHADOWS: Record<'card' | 'floating' | 'button', ViewStyle> = {
  card: Platform.select<ViewStyle>({
    web: {
      shadowColor: '#1E3A2F',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.07,
      shadowRadius: 16,
    },
    default: {
      shadowColor: '#1E3A2F',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.08,
      shadowRadius: 10,
      elevation: 3,
    },
  })!,
  floating: Platform.select<ViewStyle>({
    web: {
      shadowColor: '#1B1F1D',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.14,
      shadowRadius: 24,
    },
    default: {
      shadowColor: '#1B1F1D',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.16,
      shadowRadius: 16,
      elevation: 8,
    },
  })!,
  button: Platform.select<ViewStyle>({
    web: {
      shadowColor: '#1E3A2F',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.16,
      shadowRadius: 10,
    },
    default: {
      shadowColor: '#1E3A2F',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.16,
      shadowRadius: 6,
      elevation: 3,
    },
  })!,
};

export const DOG_AVATAR_OPTIONS = [
  { emoji: '🐶', color: '#E05A3F' },
  { emoji: '🦮', color: '#F2A93B' },
  { emoji: '🐕', color: '#1E3A2F' },
  { emoji: '🐩', color: '#2F7D57' },
  { emoji: '🐕‍🦺', color: '#2B5142' },
  { emoji: '🦊', color: '#D97B29' },
  { emoji: '🐻', color: '#7D5A44' },
  { emoji: '🐾', color: '#C2462D' },
] as const;

export const CAT_AVATAR_OPTIONS = [
  { emoji: '🐱', color: '#E05A3F' },
  { emoji: '🐈', color: '#F2A93B' },
  { emoji: '🐈‍⬛', color: '#1E3A2F' },
  { emoji: '🦁', color: '#C57F15' },
  { emoji: '🐯', color: '#D97B29' },
  { emoji: '🐾', color: '#65549E' },
  { emoji: '✨', color: '#2F7D57' },
  { emoji: '🧸', color: '#A3664A' },
] as const;

export const AVATAR_OPTIONS = [...DOG_AVATAR_OPTIONS, ...CAT_AVATAR_OPTIONS] as const;
