import { useColorScheme } from 'react-native';

export const colors = {
  light: {
    paper: '#FCFBF9',
    paper2: '#F4F2EE',
    paper3: '#EAE7E1',
    ink: '#1F1E1D',
    inkMuted: '#7E7B78',
    accent: '#C14853',
    accentHover: '#A53A45',
    accentActive: '#A53A45',
    accentTint: '#FBECEE',
    border: '#E5E2DC',
    success: '#45A66B',
    error: '#D9383A',
    shadow: 'rgba(0, 0, 0, 0.04)',
  },
  dark: {
    paper: '#151718',
    paper2: '#1A1D1E',
    paper3: '#202425',
    ink: '#ECEDEE',
    inkMuted: '#9BA1A6',
    accent: '#E87A84',
    accentHover: '#F09CA3',
    accentActive: '#F09CA3',
    accentTint: '#2B1A1D',
    border: '#2E3234',
    success: '#52BA7A',
    error: '#E25658',
    shadow: 'rgba(0, 0, 0, 0.25)',
  }
};

export const fonts = {
  display: 'Georgia',
  sans: 'System', 
  mono: 'Courier', 
};

export const spacing = {
  s1: 4,
  s2: 8,
  s3: 12,
  s4: 16,
  s5: 20,
  s6: 24,
  s8: 32,
  s10: 40,
  s12: 48,
  s16: 64,
};

export const typography = {
  xs: 12,
  sm: 14,
  base: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  headingDisplay: 32,
};

export function useTheme() {
  const scheme = useColorScheme();
  const themeColors = colors[scheme] || colors.light;
  return {
    colors: themeColors,
    fonts,
    spacing,
    typography,
    isDark: scheme === 'dark',
  };
}
