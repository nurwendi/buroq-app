#!/usr/bin/env node
/**
 * File bersama aplikasi admin (billing-app) & aplikasi pelanggan (portal).
 * SUMBER TUNGGAL: billing-app. Ubah file di sini, lalu jalankan:
 *   npm run shared:sync    -> salin ke ../portal
 *   npm run shared:check   -> cek apakah portal sudah sama (exit 1 jika berbeda)
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(here, '..');
const DEST = path.resolve(SRC, process.env.PORTAL_DIR || '../portal');

export const SHARED_FILES = [
  'src/api/client.ts',
  'src/api/config.ts',
  'src/api/endpoints.ts',
  'src/api/models.ts',
  'src/components/AnimatedPressable.tsx',
  'src/components/GradientHeader.tsx',
  'src/constants/logo.ts',
  'src/constants/theme.ts',
  'src/context/LanguageContext.tsx',
  'src/context/ThemeContext.tsx',
  'src/screens/BillingSummaryScreen.tsx',
  'src/services/billingService.ts',
  'src/theme/palette.ts',
  'src/utils/errorReporter.ts',
  'src/utils/format.ts',
  'src/utils/tokenStorage.ts',
  'src/utils/url.ts',
];

const check = process.argv.includes('--check');
if (!fs.existsSync(DEST)) {
  console.error(`Folder aplikasi pelanggan tidak ditemukan: ${DEST}`);
  process.exit(1);
}

let diff = 0;
for (const rel of SHARED_FILES) {
  const a = path.join(SRC, rel);
  const b = path.join(DEST, rel);
  const same = fs.existsSync(b) && fs.readFileSync(a).equals(fs.readFileSync(b));
  if (same) continue;
  diff++;
  if (check) {
    console.log(`BERBEDA: ${rel}`);
  } else {
    fs.mkdirSync(path.dirname(b), { recursive: true });
    fs.copyFileSync(a, b);
    console.log(`disalin: ${rel}`);
  }
}
if (check) {
  console.log(diff ? `\n${diff} file bersama berbeda. Jalankan: npm run shared:sync` : 'Semua file bersama sudah sama.');
  process.exit(diff ? 1 : 0);
}
console.log(diff ? `\n${diff} file disalin ke aplikasi pelanggan.` : 'Tidak ada perubahan.');
