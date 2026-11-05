/**
 * Buroq App Theme Constants
 * Cyber-Aurora & Deep Cosmic Glass Design System
 * Inspired by modern neon-glass UI with ambient purple/cyan auroras
 */

export const LIGHT_COLORS = {
  // Primary Blues
  primary: '#2563eb', // Blue-600
  primaryLight: '#eff6ff', // Blue-50
  primaryDark: '#1e3a8a', // Blue-900
  
  // Slate / Neutrals
  slate: {
    50: '#f8fafc',
    100: '#f1f5f9',
    200: '#e2e8f0',
    300: '#cbd5e1',
    400: '#94a3b8',
    500: '#64748b',
    600: '#475569',
    700: '#334155',
    800: '#1e293b',
    900: '#0f172a',
  },

  // Accents
  accent: '#0ea5e9', // Sky-500
  success: '#10b981', // Emerald-500
  warning: '#f59e0b', // Amber-500
  error: '#ef4444', // Red-500
  
  // UI Elements
  background: '#f8fafc',
  card: '#ffffff',
  surface: '#ffffff',
  border: '#e2e8f0',
  text: '#0f172a',
  textSecondary: '#475569',
  textMuted: '#94a3b8',
  white: '#ffffff',
  black: '#000000',
  transparent: 'transparent',

  // Cyber Aurora Neon Palette
  neon: {
    purple: '#9333ea',
    fuchsia: '#c026d3',
    cyan: '#0284c7',
    violet: '#6d28d9',
    glow: 'rgba(147, 51, 234, 0.25)',
  },

  // Modern Palette for Icons/Charts
  palette: {
    indigo: '#6366f1',
    violet: '#8b5cf6',
    rose: '#f43f5e',
    amber: '#f59e0b',
    emerald: '#10b981',
    cyan: '#06b6d4',
    slate: '#64748b',
    crimson: '#dc2626',
  }
};

export const DARK_COLORS = {
  // Primary Blues / Neon Accents
  primary: '#8b5cf6', // Electric Violet
  primaryLight: 'rgba(139, 92, 246, 0.22)',
  primaryDark: '#6d28d9',
  
  // Slate / Neutrals - High contrast white text for dark mode
  slate: {
    50: '#070814',  // Deep cosmic midnight
    100: '#101428', // Frosted card
    200: '#161c36', // Elevated surface
    300: '#232b4d', // Border slate
    400: '#94a3b8', // Slate 400
    500: '#cbd5e1', // Slate 300 (Readable light slate)
    600: '#e2e8f0', // Slate 200 (Very bright text)
    700: '#f1f5f9', // Slate 100 (Bright white)
    800: '#f8fafc', // Slate 50 (Maximum white contrast)
    900: '#ffffff', // Pure white
  },

  // Accents
  accent: '#38bdf8', // Sky-400
  success: '#34d399', // Emerald-400
  warning: '#fbbf24', // Amber-400
  error: '#f87171', // Red-400
  
  // UI Elements
  background: '#070814',
  card: '#101426',
  surface: '#161c36',
  border: 'rgba(255, 255, 255, 0.12)',
  text: '#ffffff',
  textSecondary: '#e2e8f0',
  textMuted: '#94a3b8',
  white: '#ffffff',
  black: '#000000',
  transparent: 'transparent',

  // Cyber Aurora Neon Palette
  neon: {
    purple: '#c026d3',
    fuchsia: '#d946ef',
    cyan: '#06b6d4',
    violet: '#7c3aed',
    glow: 'rgba(192, 38, 211, 0.35)',
  },

  // Modern Palette for Icons/Charts
  palette: {
    indigo: '#818cf8',
    violet: '#a78bfa',
    rose: '#fb7185',
    amber: '#fbbf24',
    emerald: '#34d399',
    cyan: '#22d3ee',
    slate: '#94a3b8',
    crimson: '#ef4444',
  }
};

let activeColors = LIGHT_COLORS;

export const setActiveThemeColors = (isDark: boolean) => {
  activeColors = isDark ? DARK_COLORS : LIGHT_COLORS;
};

export const COLORS: typeof LIGHT_COLORS = new Proxy(LIGHT_COLORS, {
  get(target, prop: keyof typeof LIGHT_COLORS) {
    return activeColors[prop] ?? target[prop];
  }
});

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
};

export const BORDER_RADIUS = {
  sm: 4,
  md: 6,
  lg: 8,
  xl: 12,
  xxl: 22,
  round: 999,
};
