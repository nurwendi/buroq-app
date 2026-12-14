import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LIGHT_COLORS, DARK_COLORS, setActiveThemeColors, getThemePalette, ThemePalette } from '../constants/theme';

export type ThemeMode = 'system' | 'light' | 'dark';

interface ThemeContextType {
  themeMode: ThemeMode;
  isDark: boolean;
  colors: typeof LIGHT_COLORS;
  /** Palet sadar-tema: kunci sama dengan `palette`, nilainya mengikuti mode terang/gelap */
  tp: ThemePalette;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  toggleTheme: () => Promise<void>;
}

const THEME_STORAGE_KEY = '@app_theme_mode';

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

/**
 * lockedMode: paksa mode tertentu (dipakai aplikasi pelanggan yang layarnya belum mendukung mode gelap).
 */
export const ThemeProvider: React.FC<{ children: ReactNode; lockedMode?: 'light' | 'dark' }> = ({ children, lockedMode }) => {
  const systemColorScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    loadSavedTheme();
  }, []);

  const loadSavedTheme = async () => {
    try {
      const saved = await AsyncStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'system') {
        setThemeModeState(saved as ThemeMode);
      }
    } catch (e) {
      console.error('Failed to load theme preference', e);
    } finally {
      setLoaded(true);
    }
  };

  const setThemeMode = async (mode: ThemeMode) => {
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
      setThemeModeState(mode);
    } catch (e) {
      console.error('Failed to save theme preference', e);
    }
  };

  const isDark = lockedMode
    ? lockedMode === 'dark'
    : themeMode === 'system'
      ? systemColorScheme === 'dark'
      : themeMode === 'dark';

  // Synchronize global COLORS proxy
  setActiveThemeColors(isDark);

  const toggleTheme = async () => {
    const nextMode: ThemeMode = isDark ? 'light' : 'dark';
    await setThemeMode(nextMode);
  };

  const colors = isDark ? DARK_COLORS : LIGHT_COLORS;
  const tp = getThemePalette(isDark);

  return (
    <ThemeContext.Provider value={{ themeMode, isDark, colors, tp, setThemeMode, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
