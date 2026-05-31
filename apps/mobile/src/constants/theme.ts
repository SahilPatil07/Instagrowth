import { MD3DarkTheme } from 'react-native-paper';

export const COLORS = {
  // Premium dark mode palette
  background: '#0B0616', // Obsidian dark
  surface: '#150E28',    // Deep slate violet
  surfaceCard: '#1E1438',// Lighter violet card
  primary: '#8B5CF6',    // Indigo violet
  secondary: '#EC4899',  // Vibrant pink
  accent: '#10B981',     // Success emerald
  warning: '#F59E0B',    // Amber warning
  error: '#EF4444',      // Sunset red
  
  // Text colors
  textPrimary: '#FFFFFF',
  textSecondary: '#A78BFA', // Muted violet
  textMuted: '#6B7280',
  
  // Gradients
  gradientStart: '#7C3AED',
  gradientEnd: '#DB2777',
};

export const THEME = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: COLORS.primary,
    secondary: COLORS.secondary,
    background: COLORS.background,
    surface: COLORS.surface,
    error: COLORS.error,
    text: COLORS.textPrimary,
  },
  roundness: 12,
};
