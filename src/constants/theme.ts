/**
 * Tema aplikasi Buroq — gaya "Biru Profesional".
 * Semua warna diturunkan dari src/theme/palette.ts (ubah hue di sana untuk mengganti palet).
 * Struktur key lama (slate, neon, palette, dll.) dipertahankan agar layar lama tetap kompatibel.
 */
import { palette, alpha } from '../theme/palette';

export { palette, alpha };

export const LIGHT_COLORS = {
  primary: palette.brand600,
  primaryLight: palette.brand50,
  primaryDark: palette.brand800,

  slate: {
    50: palette.neutral50,
    100: palette.neutral100,
    200: palette.neutral200,
    300: palette.neutral300,
    400: palette.neutral400,
    500: palette.neutral500,
    600: palette.neutral600,
    700: palette.neutral700,
    800: palette.neutral800,
    900: palette.neutral900,
  },

  accent: palette.accent600,
  success: palette.success600,
  warning: palette.warning600,
  error: palette.danger600,

  background: '#faf7f0', // gading
  card: '#ffffff',
  surface: '#ffffff',
  border: '#e8dcc0', // garis emas tipis
  text: palette.neutral900,
  textSecondary: palette.neutral600,
  textMuted: palette.neutral500,
  white: '#ffffff',
  black: '#000000',
  transparent: 'transparent',

  // ── Token semantik GLOBAL (ubah di sini untuk mengganti warna di seluruh aplikasi) ──
  gold: palette.brand700,            // teks/ikon emas (label, judul bagian)
  goldSoft: palette.brand100,        // latar ikon emas
  textOnPrimary: '#ffffff',          // teks di atas tombol utama
  subtle: palette.neutral50,         // latar kotak kecil di dalam kartu
  successText: palette.success700,
  warningText: palette.warning700,
  dangerText: palette.danger700,
  statusBar: 'dark-content' as 'dark-content' | 'light-content',

  // Dulu "neon"; kini dipetakan ke warna utama/aksen agar seragam
  neon: {
    purple: palette.brand600,
    fuchsia: palette.brand500,
    cyan: palette.accent600,
    violet: palette.brand700,
    glow: alpha(palette.brand600, 0.18),
  },

  palette: {
    indigo: palette.brand600,
    violet: palette.brand500,
    rose: palette.danger500,
    amber: palette.warning500,
    emerald: palette.success600,
    cyan: palette.accent600,
    slate: palette.neutral500,
    crimson: palette.danger600,
  },
};

// Mode gelap: navy profesional (sama dengan web), bukan lagi ungu kosmik.
// Catatan: pada mode gelap skala slate DIBALIK (50 = latar tergelap, 900 = teks paling terang),
// mengikuti konvensi lama aplikasi ini.
export const DARK_COLORS: typeof LIGHT_COLORS = {
  primary: palette.brand600, // emas tua: teks putih di atas tombol tetap terbaca
  primaryLight: alpha(palette.brand500, 0.18),
  primaryDark: palette.brand700,

  slate: {
    50: '#000000',
    100: '#0a0a0a',
    200: '#141414',
    300: '#2a2414',
    400: palette.neutral400,
    500: palette.neutral300,
    600: palette.neutral200,
    700: palette.neutral100,
    800: palette.neutral50,
    900: '#ffffff',
  },

  accent: palette.accent400,
  success: palette.success400,
  warning: palette.warning400,
  error: palette.danger400,

  // Hitam AMOLED murni: piksel mati, hemat baterai
  background: '#000000',
  card: '#0a0a0a',
  surface: '#121212',
  border: 'rgba(201, 162, 74, 0.28)', // garis emas
  text: '#f3eee2',
  textSecondary: palette.neutral300,
  textMuted: palette.neutral400,
  white: '#ffffff',
  black: '#000000',
  transparent: 'transparent',

  gold: palette.brand300,
  goldSoft: alpha(palette.brand500, 0.18),
  textOnPrimary: '#ffffff',
  subtle: '#121212',
  successText: palette.success400,
  warningText: palette.warning400,
  dangerText: palette.danger400,
  statusBar: 'light-content',

  neon: {
    purple: palette.brand400,
    fuchsia: palette.brand300,
    cyan: palette.accent400,
    violet: palette.brand500,
    glow: alpha(palette.brand500, 0.25),
  },

  palette: {
    indigo: palette.brand400,
    violet: palette.brand300,
    rose: palette.danger400,
    amber: palette.warning400,
    emerald: palette.success400,
    cyan: palette.accent400,
    slate: palette.neutral400,
    crimson: palette.danger500,
  },
};

/**
 * Palet sadar-tema (tp): kunci SAMA dengan `palette`, sehingga layar cukup mengganti `palette.x` -> `tp.x`.
 * Mode terang = identik dengan palette. Mode gelap = skala netral dibalik ke navy, dan warna latar muda
 * (*50/*100) menjadi versi transparan agar tetap lembut di latar gelap. Warna utama/status tidak berubah.
 */
export type ThemePalette = typeof palette & { surface: string; bg: string; gold: string; text: string; textSecondary: string };

const LIGHT_TP: ThemePalette = { ...palette, surface: '#ffffff', bg: LIGHT_COLORS.background, gold: LIGHT_COLORS.gold, text: LIGHT_COLORS.text, textSecondary: LIGHT_COLORS.textSecondary };

const DARK_TP: ThemePalette = (() => {
  const t: any = { ...palette, surface: DARK_COLORS.card, bg: DARK_COLORS.background, gold: DARK_COLORS.gold, text: DARK_COLORS.text, textSecondary: DARK_COLORS.textSecondary };
  const inv: Record<number, string> = {
    50: '#000000', 100: '#0a0a0a', 200: '#1a1610', 300: '#2a2414', 400: palette.neutral500,
    500: palette.neutral400, 600: palette.neutral300, 700: palette.neutral200, 800: palette.neutral100,
    900: '#f3eee2', 950: '#ffffff',
  };
  Object.entries(inv).forEach(([k, v]) => { t[`neutral${k}`] = v; });
  (['brand', 'accent', 'success', 'warning', 'danger'] as const).forEach((fam) => {
    t[`${fam}50`] = alpha((palette as any)[`${fam}500`], 0.14);
    t[`${fam}100`] = alpha((palette as any)[`${fam}500`], 0.22);
    t[`${fam}200`] = alpha((palette as any)[`${fam}400`], 0.35);
  });
  return t as ThemePalette;
})();

export const getThemePalette = (isDark: boolean): ThemePalette => (isDark ? DARK_TP : LIGHT_TP);

let activeColors = LIGHT_COLORS;

export const setActiveThemeColors = (isDark: boolean) => {
  activeColors = isDark ? DARK_COLORS : LIGHT_COLORS;
};

export const COLORS: typeof LIGHT_COLORS = new Proxy(LIGHT_COLORS, {
  get(target, prop: keyof typeof LIGHT_COLORS) {
    return activeColors[prop] ?? target[prop];
  },
});

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
};

/** Sudut membulat standar: kartu = lg (14), tombol/input = md (10), chip = round */
export const BORDER_RADIUS = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  xxl: 24,
  round: 999,
};

/** Skala tipografi standar (min. 12 agar terbaca di HP) */
export const FONT_SIZE = {
  xs: 12,
  sm: 13,
  md: 14,
  base: 15,
  lg: 16,
  xl: 18,
  xxl: 20,
  title: 22,
  display: 28,
  hero: 32,
};

export const FONT_WEIGHT = {
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
  heavy: '800' as const,
};

export const SHADOW = {
  card: {
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
};
