/**
 * PALET WARNA BUROQ (aplikasi admin & aplikasi pelanggan memakai file yang sama)
 * ---------------------------------------------------------------------------
 * Warna utama = EMAS ELEGAN (BRAND_SCALE) di atas hitam AMOLED / gading. Abu-abu hangat (NEUTRAL_SCALE).
 * Kembali ke biru: set BRAND_SCALE dan NEUTRAL_SCALE = null. Skala oren logo ada di _ORANGE_SCALE_UNUSED:
 *   400 = warna logo (#ff9921), 600 = tombol utama (teks putih kontras 4,7:1, lolos WCAG AA),
 *   700 = tombol ditekan. Skala yang sama persis dipakai di web (app/globals.css).
 * Ingin kembali ke warna hasil hitungan (mis. biru)? Set BRAND_SCALE = null lalu ubah BRAND_HUE
 *   (221 = biru, 190 = cyan, 160 = hijau, 265 = ungu).
 *   ACCENT_HUE  warna aksen   (badge/elemen sekunder)
 *   NEUTRAL_HUE warna abu-abu (dipisah dari brand agar teks abu-abu tetap netral)
 * Seluruh skala 50-950 dihitung otomatis dengan kurva yang sama seperti versi web,
 * sehingga web dan aplikasi selalu serasi.
 */
export const BRAND_HUE = 221;
export const ACCENT_HUE = 189;
export const NEUTRAL_HUE = 221;

// Oren logo: hasil konversi OKLCH yang sama dengan web, lalu dicek kontrasnya terhadap teks putih
// Emas: 300 = emas terang (teks/ikon di latar hitam), 600 = tombol (teks putih lolos kontras AA)
export const BRAND_SCALE: Record<50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950, string> | null = {
  50: '#fbf7ec', 100: '#f5ecd2', 200: '#ebd9a6', 300: '#e6c77a', 400: '#d4b05c',
  500: '#c9a24a', 600: '#8a6a1f', 700: '#735817', 800: '#5c4613', 900: '#4a3910', 950: '#2a2009',
};
// Abu-abu hangat agar serasi dengan emas
export const NEUTRAL_SCALE: Record<50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950, string> | null = {
  50: '#faf7f0', 100: '#f3eee2', 200: '#e8e1d0', 300: '#cfc6b2', 400: '#a39e91',
  500: '#716a5d', 600: '#5e574b', 700: '#4a4438', 800: '#2e2a22', 900: '#1c1a16', 950: '#0e0d0a',
};
const _ORANGE_SCALE_UNUSED = {
  50: '#fff7ed', 100: '#ffedd5', 200: '#ffd7a7', 300: '#ffb969', 400: '#ff9921',
  500: '#e56d00', 600: '#c15200', 700: '#aa4600', 800: '#8e3903', 900: '#74310e', 950: '#411907',
};
const SUCCESS_HUE = 142;
const WARNING_HUE = 25; // oranye, agar beda jelas dengan emas
const DANGER_HUE = 0;

export const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;
export type Step = (typeof STEPS)[number];

function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, s)) / 100;
  const lig = Math.max(0, Math.min(100, l)) / 100;
  const k = (n: number) => (n + hue / 30) % 12;
  const a = sat * Math.min(lig, 1 - lig);
  const f = (n: number) => lig - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (x: number) => Math.round(x * 255).toString(16).padStart(2, '0');
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`;
}

// Kurva per keluarga warna [saturasi, kecerahan] mengikuti skala Tailwind
type Curve = { s: number[]; l: number[]; shift: number[] };
const CURVES: Record<'brand' | 'accent' | 'success' | 'warning' | 'danger' | 'neutral', Curve> = {
  // Biru Tailwind; untuk hue lain kecerahannya dicocokkan secara perseptual (lihat matchLuminance)
  brand:   { s: [100, 95, 97, 96, 94, 91, 83, 76, 71, 64, 57], l: [97, 93, 87, 78, 68, 60, 53, 48, 40, 33, 21], shift: [-7, -7, -8, -9, -8, -4, 0, 3, 5, 3, 5] },
  accent:  { s: [100, 96, 94, 92, 86, 94, 91, 82, 70, 64, 79], l: [96, 90, 82, 69, 53, 43, 36, 31, 27, 24, 15], shift: [-9, -7, -6, -5, -4, -3, 0, 1, 2, 4, 5] },
  success: { s: [76, 84, 79, 77, 69, 71, 76, 72, 64, 61, 80], l: [97, 93, 85, 73, 58, 45, 36, 29, 24, 20, 10], shift: [-4, -1, -1, 0, 0, 0, 0, 0, 1, 2, 3] },
  warning: { s: [100, 96, 97, 97, 96, 92, 95, 90, 83, 78, 92], l: [96, 89, 77, 65, 56, 50, 44, 37, 31, 26, 14], shift: [10, 10, 10, 8, 5, 0, -6, -12, -15, -16, -17] },
  danger:  { s: [86, 93, 96, 94, 91, 84, 72, 74, 70, 63, 75], l: [97, 94, 89, 82, 71, 60, 51, 42, 35, 31, 15], shift: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  neutral: { s: [40, 40, 32, 27, 20, 16, 19, 25, 33, 47, 60], l: [98, 96, 91, 84, 58, 47, 35, 27, 17, 11, 7], shift: [-6, -6, -6, -6, -6, -6, -6, -6, -6, -6, -6] },
};

function hexLuminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

/** Cari kecerahan HSL agar luminansi sama dengan target (warna apa pun terasa setara gelap-terangnya). */
function matchLuminance(h: number, s: number, target: number): string {
  let lo = 0;
  let hi = 100;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    if (hexLuminance(hslToHex(h, s, mid)) < target) lo = mid; else hi = mid;
  }
  return hslToHex(h, s, (lo + hi) / 2);
}

const REFERENCE_BLUE_HUE = 221;

function makeScale(kind: keyof typeof CURVES, hue: number): Scale {
  const c = CURVES[kind];
  const out = {} as Scale;
  STEPS.forEach((st, i) => {
    if (kind === 'brand' && hue !== REFERENCE_BLUE_HUE) {
      const ref = hslToHex(REFERENCE_BLUE_HUE + c.shift[i], c.s[i], c.l[i]);
      out[st] = matchLuminance(hue + c.shift[i], c.s[i], hexLuminance(ref));
    } else {
      out[st] = hslToHex(hue + c.shift[i], c.s[i], c.l[i]);
    }
  });
  return out;
}

type Scale = Record<Step, string>;

const brandScaleOpt = BRAND_SCALE as Scale | null;
export const scales = {
  brand: brandScaleOpt ? { ...brandScaleOpt } : makeScale('brand', BRAND_HUE),
  accent: makeScale('accent', ACCENT_HUE),
  success: makeScale('success', SUCCESS_HUE),
  warning: makeScale('warning', WARNING_HUE),
  danger: makeScale('danger', DANGER_HUE),
  neutral: NEUTRAL_SCALE ? { ...(NEUTRAL_SCALE as Scale) } : makeScale('neutral', NEUTRAL_HUE),
};

type Flat = { [K in `${keyof typeof scales}${Step}`]: string };

function flatten(): Flat {
  const out: Record<string, string> = {};
  (Object.keys(scales) as (keyof typeof scales)[]).forEach((name) => {
    STEPS.forEach((st) => {
      out[`${name}${st}`] = scales[name][st];
    });
  });
  return out as Flat;
}

/** Token warna datar: palette.brand600, palette.neutral500, palette.success500, dst. */
export const palette = {
  ...flatten(),
  white: '#ffffff',
  black: '#000000',
};

/** Warna dengan transparansi: alpha(palette.brand600, 0.12) -> 'rgba(37, 99, 235, 0.12)' */
export function alpha(hex: string, opacity: number): string {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.slice(0, 6);
  const n = parseInt(full, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${opacity})`;
}

/**
 * Garis tepi global (emas). Ubah di sini untuk mengganti warna SEMUA bingkai & garis pemisah di aplikasi.
 *   GOLD_BORDER  = bingkai kartu, kolom isian, tombol
 *   GOLD_DIVIDER = garis pemisah antarbaris (lebih tipis)
 */
export const GOLD_BORDER = 'rgba(201, 162, 74, 0.35)';
export const GOLD_DIVIDER = 'rgba(201, 162, 74, 0.22)';

/** Warna teks di atas tombol/latar warna utama (sama di mode gelap & terang). */
export const TEXT_ON_PRIMARY = '#ffffff';
