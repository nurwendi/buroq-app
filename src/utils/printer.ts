import { withPrinting } from './printingState';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BLEPrinter } from '@poriyaalar/react-native-thermal-receipt-printer';
import { requestBluetoothPermissions } from './permissions';
import { BUROQ_LOGO_BASE64 } from '../constants/logo';
import { NativeModules } from 'react-native';
import { 
  PrinterProfile, 
  THERMAL_PRINTER_DATABASE, 
  matchPrinterProfile 
} from '../constants/thermalPrinters';

export interface ReceiptData {
  invoiceNumber: string;
  customerName: string;
  username?: string; // Fallback if name is unknown
  customerId?: string;
  verifyUrl?: string; // tautan cek keaslian struk (QR di struk digital)
  date: string | Date; // waktu pembayaran (ISO/Date); dicetak sebagai tanggal dd-Mmm-yyyy + jam
  amount: number;
  paymentMethod: string;
  agentFullName?: string;
  agentPhone?: string;
  period?: string;
  periods?: string[]; // beberapa bulan yang dibayar -> dicetak satu per baris
  status?: string;
  unpaid?: { period: string; amount: number }[] | null; // tagihan yang MASIH belum lunas setelah pembayaran ini
}

const ID_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const ID_MONTHS_LONG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

/** "18-Des-2026" dan "16:05 WIB" (zona Asia/Jakarta). Jika tanggal tidak bisa dibaca, teks aslinya dipakai. */
export function formatReceiptDateTime(value: string | Date | undefined) {
  const d = value instanceof Date ? value : new Date(String(value || ''));
  if (isNaN(d.getTime())) return { date: String(value || '-'), time: '' };
  const wib = new Date(d.getTime() + 7 * 3600 * 1000); // WIB = UTC+7
  const dd = String(wib.getUTCDate()).padStart(2, '0');
  const hh = String(wib.getUTCHours()).padStart(2, '0');
  const mi = String(wib.getUTCMinutes()).padStart(2, '0');
  return { date: `${dd}-${ID_MONTHS[wib.getUTCMonth()]}-${wib.getUTCFullYear()}`, time: `${hh}:${mi} WIB` };
}

/** Periode tagihan yang mudah dibaca: "Desember 2026". Menerima "12/2026", "2026-12", atau teks yang sudah jadi. */
export function formatPeriod(period?: string) {
  if (!period) return '';
  const m1 = String(period).match(/^\s*(\d{1,2})\s*\/\s*(\d{4})\s*$/);
  if (m1) return `${ID_MONTHS_LONG[Number(m1[1]) - 1] || m1[1]} ${m1[2]}`;
  const m2 = String(period).match(/^\s*(\d{4})-(\d{1,2})\s*$/);
  if (m2) return `${ID_MONTHS_LONG[Number(m2[2]) - 1] || m2[2]} ${m2[1]}`;
  return String(period);
}

export interface PrinterConfig {
  mac: string;
  deviceName?: string;
  profileId: string;
  paperWidth: '58mm' | '80mm';
  enableLogo: boolean;
  enableBeep: boolean;
  enableCut: boolean;
  enableQr?: boolean; // cetak QR cek keaslian (default: ya)
}

const PRINTER_MAC_KEY = '@buroq_printer_mac';
const PRINTER_NAME_KEY = '@buroq_printer_name';
const PRINTER_CONFIG_KEY = '@buroq_printer_config';

export const savePrinterMac = async (mac: string, deviceName?: string, customProfileId?: string) => {
  await AsyncStorage.setItem(PRINTER_MAC_KEY, mac);
  if (deviceName) {
    await AsyncStorage.setItem(PRINTER_NAME_KEY, deviceName);
  }

  // Auto match or use custom profile
  const matched = customProfileId 
    ? THERMAL_PRINTER_DATABASE.find(p => p.id === customProfileId) || matchPrinterProfile(deviceName)
    : matchPrinterProfile(deviceName);

  const config: PrinterConfig = {
    mac,
    deviceName: deviceName || 'Printer Thermal',
    profileId: matched.id,
    paperWidth: matched.paperWidth,
    enableLogo: true,
    enableBeep: true,
    enableCut: matched.cutSupported,
  };

  await AsyncStorage.setItem(PRINTER_CONFIG_KEY, JSON.stringify(config));
};

export const getPrinterMac = async () => {
  return await AsyncStorage.getItem(PRINTER_MAC_KEY);
};

export const getPrinterConfig = async (): Promise<PrinterConfig | null> => {
  try {
    const raw = await AsyncStorage.getItem(PRINTER_CONFIG_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
    const mac = await getPrinterMac();
    const name = await AsyncStorage.getItem(PRINTER_NAME_KEY);
    if (mac) {
      const matched = matchPrinterProfile(name || undefined);
      return {
        mac,
        deviceName: name || 'Printer Thermal',
        profileId: matched.id,
        paperWidth: matched.paperWidth,
        enableLogo: true,
        enableBeep: true,
        enableCut: matched.cutSupported,
      };
    }
  } catch (e) {
    console.error('Failed to read printer config', e);
  }
  return null;
};

export const savePrinterConfig = async (config: PrinterConfig) => {
  await AsyncStorage.setItem(PRINTER_CONFIG_KEY, JSON.stringify(config));
  if (config.mac) {
    await AsyncStorage.setItem(PRINTER_MAC_KEY, config.mac);
  }
};

export const getAvailablePrinters = async () => {
  try {
    const hasPermission = await requestBluetoothPermissions();
    if (!hasPermission) {
      console.warn('Bluetooth permission denied');
    }
    await BLEPrinter.init();
    const devices = await BLEPrinter.getDeviceList();
    return devices;
  } catch (error) {
    console.error('Failed to get devices', error);
    return [];
  }
};

const printLogo = async (paperWidth: '58mm' | '80mm' = '58mm') => {
  // Logo sudah dipangkas tanpa ruang kosong; tinggi kelipatan 24 titik agar tidak ada sisa baris kosong
  const width = paperWidth === '80mm' ? 400 : 320;
  const height = paperWidth === '80mm' ? 120 : 96;

  return new Promise((resolve) => {
    BLEPrinter.printImageBase64(
      BUROQ_LOGO_BASE64,
      { imageWidth: width, imageHeight: height },
      () => resolve(true),
      (err: any) => {
        console.warn('Failed to print logo', err);
        resolve(false);
      }
    );
  });
};

function formatDivider(width: '58mm' | '80mm') {
  return width === '80mm' 
    ? '------------------------------------------------' 
    : '--------------------------------';
}

const _printReceipt = async (data: ReceiptData) => {
  const config = await getPrinterConfig();
  if (!config || !config.mac) {
    throw new Error('Printer belum disetting. Silakan pilih printer di pengaturan.');
  }

  const is80 = config.paperWidth === '80mm';
  const divider = formatDivider(config.paperWidth);

  const displayCustomer = (data.customerName && data.customerName.toLowerCase() !== 'unknown')
    ? data.customerName
    : (data.username || data.customerName || 'Unknown');

  const when = formatReceiptDateTime(data.date);
  // Periode: bulan pertama di baris "Periode", bulan berikutnya di bawahnya (rata dengan nilai)
  const periodList = (data.periods && data.periods.length ? data.periods : (data.period ? String(data.period).split(/\s*,\s*/) : []))
    .map((p) => formatPeriod(p)).filter(Boolean);
  const periodLines = periodList.length
    ? periodList.map((p, i) => `<L>${i === 0 ? 'Periode   : ' : '            '}${p}\n`).join('')
    : '';
  // Hemat kertas: nominal & status satu blok, tanggal & jam satu baris, QR kecil hanya untuk cek keaslian
  const unpaid = Array.isArray(data.unpaid) ? data.unpaid : null;
  const rp = (n: number) => `Rp ${(Number(n) || 0).toLocaleString('id-ID')}`;
  const isPaid = unpaid ? unpaid.length === 0 : (!data.status || data.status.toUpperCase() === 'PAID');
  // Nominal lalu status tepat di bawahnya (satu blok, tanpa garis pemisah di antaranya)
  const amountLine = `<C><B>${rp(data.amount)}</B>\n<C>Status : ${isPaid ? 'LUNAS' : 'BELUM LUNAS'}\n`;
  const unpaidBlock = unpaid && unpaid.length > 0
    ? `<L>Belum dibayar:\n${unpaid.map((u) => `<L> ${formatPeriod(u.period)}  ${rp(u.amount)}\n`).join('')}<L>Total sisa: ${rp(unpaid.reduce((t, u) => t + (Number(u.amount) || 0), 0))}\n`
    : '';
  const payload = `<C>STRUK PEMBAYARAN
<C>${data.invoiceNumber}
<C>${divider}
<L>Pelanggan : ${displayCustomer}
${data.customerId ? `<L>ID Pel.   : ${data.customerId}\n` : ''}<L>Tanggal   : ${when.date}${when.time ? ` ${when.time.replace(/ WIB$/, '')}` : ''}
<L>Metode    : ${data.paymentMethod}
${periodLines}${data.agentFullName ? `<L>Teknisi   : ${data.agentFullName}\n` : ''}${data.agentPhone ? `<L>No HP     : ${data.agentPhone}\n` : ''}${amountLine}${unpaidBlock}`;
  // Penutup dicetak setelah QR cek keaslian (QR kecil, sama dengan struk digital)
  const closing = `<C>Buroq Sarana Informatika
<C>ASN-140390
\n\n`;

  try {
    await BLEPrinter.init();
    await BLEPrinter.connectPrinter(config.mac);

    // Give a delay after connecting for stability across budget thermal printers
    await new Promise(r => setTimeout(r, 600));

    // Print logo at the top if enabled
    if (config.enableLogo) {
      await printLogo(config.paperWidth);
      // Crucial: delay after logo image before sending text
      await new Promise(r => setTimeout(r, 700));
    }

    const qrNative = (NativeModules as any).RNBLEPrinter;
    const withQr = Boolean((config.enableQr ?? true) && data.verifyUrl && qrNative?.printQrCode);
    if (withQr) {
      // 1) isi struk, 2) QR cek keaslian (kecil), 3) penutup + potong kertas
      await new Promise((resolve, reject) => BLEPrinter.printText(payload, { beep: false, cut: false, tailingLine: false, encoding: 'UTF8', keepConnection: true } as any, () => resolve(true), (err: any) => reject(new Error(err?.message || 'Gagal cetak teks'))));
      await new Promise((r) => setTimeout(r, 300));
      await new Promise((resolve) => {
        try { qrNative.printQrCode(String(data.verifyUrl), (err: any) => { console.warn('QR gagal dicetak', err); resolve(false); }); } catch { resolve(false); }
        setTimeout(() => resolve(true), 1000);
      });
    }
    return new Promise((resolve, reject) => {
      BLEPrinter.printText(
        // Tanpa QR: garis pemisah sebelum penutup; dengan QR: QR langsung di bawah status (tanpa garis)
        withQr ? closing : `${payload}<C>${divider}\n${closing}`,
        { 
          beep: config.enableBeep, 
          cut: config.enableCut, 
          tailingLine: false, 
          encoding: 'UTF8', 
          keepConnection: false 
        },
        () => resolve(true),
        (err: any) => {
          console.error('PrintText error', err);
          reject(new Error(err?.message || 'Gagal cetak teks'));
        }
      );
    });
  } catch (error: any) {
    console.error('Printing failed', error);
    throw new Error(error?.message || 'Koneksi ke printer gagal. Pastikan Bluetooth aktif dan printer sudah dipair.');
  }
};

const _printReport = async (monthName: string, year: number, data: any) => {
  const config = await getPrinterConfig();
  if (!config || !config.mac) {
    throw new Error('Printer belum disetting. Silakan pilih printer di pengaturan.');
  }

  const safeMonth = (monthName || '').toUpperCase();
  const safeYear = year || new Date().getFullYear();
  const summary = data?.summary || { totalRevenue: 0, totalUnpaid: 0, totalCommissions: 0, totalExpenses: 0, netIncome: 0, ownerIncome: 0 };
  const divider = formatDivider(config.paperWidth);

  let payload = `<C>${divider}
<C>LAPORAN KEUANGAN
<C>${safeMonth} ${safeYear}
<C>${divider}
<L>${data?.isStaffView ? 'Nama Teknisi' : 'Nama Owner'} : ${data?.ownerName || '-'}
<L>Billing/Rev : Rp ${(summary.totalRevenue || 0).toLocaleString('id-ID')}
<L>Belum Bayar : Rp ${(summary.totalUnpaid || 0).toLocaleString('id-ID')}
${data?.isStaffView ? `<L>Pend. Admin : Rp ${((summary.totalRevenue || 0) - (summary.totalCommissions || 0)).toLocaleString('id-ID')}\n` : ''}${data?.isStaffView ? '' : `<L>Fee Tek. : Rp ${(summary.totalCommissions || 0).toLocaleString('id-ID')}\n`}${(!data?.isStaffView && summary.totalExpenses > 0) ? `<L>Pengeluaran : Rp ${(summary.totalExpenses || 0).toLocaleString('id-ID')}\n` : ''}<C>${divider}
<L>${data?.isStaffView ? 'FEE SAYA' : 'BERSIH PEMILIK'}  : Rp ${(summary.netIncome || 0).toLocaleString('id-ID')}
<C>${divider}
${!data?.isStaffView && data?.staffBreakdown?.length > 0 ? '<C><B>PERFORMA STAFF</B>\n' : ''}`;

  if (!data?.isStaffView && data?.staffBreakdown?.length > 0) {
    data.staffBreakdown.forEach((s: any) => {
      const net = (s.revenue || 0) - (s.commission || 0);
      const nameCol = config.paperWidth === '80mm' ? 16 : 10;
      payload += `<L>${(s.name || s.username || 'Staff').substring(0, nameCol).padEnd(nameCol)}: ${String(s.count || 0).padStart(2)} trx | Rp${(net/1000).toFixed(0)}k\n`;
    });
  }

  payload += `
<C>${divider}
<C>Buroq Sarana Informatika
<C>
\n\n\n\n`;

  try {
    await BLEPrinter.init();
    await BLEPrinter.connectPrinter(config.mac);

    await new Promise(r => setTimeout(r, 600));

    if (config.enableLogo) {
      await printLogo(config.paperWidth);
      await new Promise(r => setTimeout(r, 700));
    }

    return new Promise((resolve, reject) => {
      BLEPrinter.printText(
        payload,
        { 
          beep: config.enableBeep, 
          cut: config.enableCut, 
          tailingLine: false, 
          encoding: 'UTF8', 
          keepConnection: false 
        },
        () => resolve(true),
        (err: Error) => {
          console.error('PrintReportText error', err);
          reject(err);
        }
      );
    });
  } catch (error) {
    console.error('PrintReport failed', error);
    throw error;
  }
};

const _printTest = async () => {
  const config = await getPrinterConfig();
  if (!config || !config.mac) {
    throw new Error('Printer belum disetting. Silakan pilih printer di pengaturan.');
  }

  const divider = formatDivider(config.paperWidth);
  const matched = THERMAL_PRINTER_DATABASE.find(p => p.id === config.profileId) || matchPrinterProfile(config.deviceName);

  const payload = `<C>${divider}
<C>BUROQ BILLING
<C>PRINTER TEST SUKSES
<C>${divider}
<L>Perangkat : ${config.deviceName || 'Thermal Printer'}
<L>Alamat MAC: ${config.mac}
<L>Profil    : ${matched.name}
<L>Lebar Roll: ${config.paperWidth} (${matched.columns} Kolom)
<L>Tanggal   : ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
<L>Waktu     : ${new Date().toLocaleTimeString('id-ID')}
<C>${divider}
<C>Printer thermal siap digunakan!
<C>Buroq Sarana Informatika
\n\n\n`;

  try {
    await BLEPrinter.init();
    await BLEPrinter.connectPrinter(config.mac);

    await new Promise(r => setTimeout(r, 600));

    if (config.enableLogo) {
      await printLogo(config.paperWidth);
      await new Promise(r => setTimeout(r, 700));
    }

    return new Promise((resolve, reject) => {
      BLEPrinter.printText(
        payload,
        { 
          beep: config.enableBeep, 
          cut: config.enableCut, 
          tailingLine: false, 
          encoding: 'UTF8', 
          keepConnection: false 
        },
        () => resolve(true),
        (err: Error) => {
          console.error('PrintTestText error', err);
          reject(err);
        }
      );
    });
  } catch (error) {
    console.error('PrintTest failed', error);
    throw error;
  }
};

export const printReceipt: typeof _printReceipt = (...args: Parameters<typeof _printReceipt>) => withPrinting('Mencetak struk', () => _printReceipt(...args));

export const printReport: typeof _printReport = (...args: Parameters<typeof _printReport>) => withPrinting('Mencetak laporan', () => _printReport(...args));

export const printTest: typeof _printTest = (...args: Parameters<typeof _printTest>) => withPrinting('Tes cetak', () => _printTest(...args));
