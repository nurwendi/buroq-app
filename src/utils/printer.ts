import { withPrinting } from './printingState';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BLEPrinter } from '@poriyaalar/react-native-thermal-receipt-printer';
import { requestBluetoothPermissions } from './permissions';
import { BUROQ_LOGO_BASE64 } from '../constants/logo';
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
  date: string;
  amount: number;
  paymentMethod: string;
  agentFullName?: string;
  agentPhone?: string;
  period?: string;
  status?: string;
}

export interface PrinterConfig {
  mac: string;
  deviceName?: string;
  profileId: string;
  paperWidth: '58mm' | '80mm';
  enableLogo: boolean;
  enableBeep: boolean;
  enableCut: boolean;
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
  // Adjust logo dimensions: 58mm -> 360x130, 80mm -> 500x180
  const width = paperWidth === '80mm' ? 480 : 360;
  const height = paperWidth === '80mm' ? 170 : 130;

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

  const payload = `<C>STRUK PEMBAYARAN
<C>${data.invoiceNumber}
<C>${divider}
<L>Pelanggan : ${displayCustomer}
${data.customerId ? `<L>ID Pel.   : ${data.customerId}\n` : ''}<L>Tanggal   : ${data.date}
<L>Metode    : ${data.paymentMethod}
${data.period ? `<L>Periode   : ${data.period}\n` : ''}${data.status ? `<L>Status    : ${data.status.toUpperCase() === 'PAID' ? 'LUNAS' : 'BELUM BAYAR'}\n` : ''}<C>${divider}
<C><B>Rp ${(Number(data.amount) || 0).toLocaleString('id-ID')}</B>
<C>${divider}
${data.agentFullName ? `<L>Petugas   : ${data.agentFullName}\n` : ''}${data.agentPhone ? `<L>No HP     : ${data.agentPhone}\n` : ''}<C>${divider}
<C>Terima kasih telah berlangganan
<C>Buroq Sarana Informatika
<C>ASN-140390
\n\n\n`;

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
<L>${data?.isAgentView ? 'Nama Petugas' : 'Nama Owner'} : ${data?.ownerName || '-'}
<L>Billing/Rev : Rp ${(summary.totalRevenue || 0).toLocaleString('id-ID')}
<L>Belum Bayar : Rp ${(summary.totalUnpaid || 0).toLocaleString('id-ID')}
${data?.isAgentView ? `<L>Pend. Admin : Rp ${((summary.totalRevenue || 0) - (summary.totalCommissions || 0)).toLocaleString('id-ID')}\n` : ''}${data?.isAgentView ? '' : `<L>Komisi Tek. : Rp ${(summary.totalCommissions || 0).toLocaleString('id-ID')}\n`}${(!data?.isAgentView && summary.totalExpenses > 0) ? `<L>Pengeluaran : Rp ${(summary.totalExpenses || 0).toLocaleString('id-ID')}\n` : ''}<C>${divider}
<L>${data?.isAgentView ? 'KOMISI SAYA' : 'NET OWNER'}  : Rp ${(summary.netIncome || 0).toLocaleString('id-ID')}
<C>${divider}
${!data?.isAgentView && data?.staffBreakdown?.length > 0 ? '<C><B>PERFORMA STAFF</B>\n' : ''}`;

  if (!data?.isAgentView && data?.staffBreakdown?.length > 0) {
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
<C><B>BUROQ BILLING</B>
<C><B>PRINTER TEST SUKSES</B>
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
