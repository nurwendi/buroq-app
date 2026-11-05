export interface PrinterProfile {
  id: string;
  name: string;
  brand: string;
  paperWidth: '58mm' | '80mm';
  dpi?: number;
  columns: number; // e.g. 32 for 58mm, 48 for 80mm
  charsPerLine: number;
  supportLogo: boolean;
  cutSupported: boolean;
  beepSupported: boolean;
  modelKeywords: string[]; // keywords found in bluetooth name (e.g. ['RPP02', 'POS-58', 'M58'])
  description?: string;
}

export const THERMAL_PRINTER_DATABASE: PrinterProfile[] = [
  // ================= 58mm Portable & Bluetooth (Universal & Indonesia Popular) =================
  {
    id: 'generic-58mm',
    name: 'Generic POS-58 (Universal 58mm)',
    brand: 'Generic',
    paperWidth: '58mm',
    columns: 32,
    charsPerLine: 32,
    supportLogo: true,
    cutSupported: false,
    beepSupported: true,
    modelKeywords: ['pos-58', 'pos58', '58mm', 'mpt-ii', 'mtp-ii', 'mini printer', 'thermal printer', 'bluetooth printer'],
    description: 'Profil standar kompatibel dengan mayoritas printer thermal Bluetooth 58mm.'
  },
  {
    id: 'goojprt-pt210',
    name: 'Goojprt PT-210 / MTP-II / JP-58',
    brand: 'Goojprt',
    paperWidth: '58mm',
    columns: 32,
    charsPerLine: 32,
    supportLogo: true,
    cutSupported: false,
    beepSupported: true,
    modelKeywords: ['pt-210', 'pt210', 'goojprt', 'jp-58', 'pt-200'],
    description: 'Sangat populer untuk loket PPOB, kurir & kasir seluler di Indonesia.'
  },
  {
    id: 'zjiang-pos5890',
    name: 'ZJiang POS-5890 / ZJ-5802 / ZJ-5805',
    brand: 'ZJiang',
    paperWidth: '58mm',
    columns: 32,
    charsPerLine: 32,
    supportLogo: true,
    cutSupported: false,
    beepSupported: true,
    modelKeywords: ['zj-58', 'pos5890', '5890', 'zj5802', 'zj5805', 'zjiang'],
    description: 'Seri chipset ZJiang 58mm yang banyak dipakai OEM (EPPOS, VSC, Panda).'
  },
  {
    id: 'eppos-58',
    name: 'EPPOS RPP02N / EP58M / EPX588',
    brand: 'EPPOS',
    paperWidth: '58mm',
    columns: 32,
    charsPerLine: 32,
    supportLogo: true,
    cutSupported: false,
    beepSupported: true,
    modelKeywords: ['rpp02', 'rpp-02', 'ep58', 'epx588', 'eppos'],
    description: 'Printer Bluetooth 58mm andalan konter pulsa dan UMKM.'
  },
  {
    id: 'vsc-mp58',
    name: 'VSC MP-58C / MP-58A / VSC-58',
    brand: 'VSC',
    paperWidth: '58mm',
    columns: 32,
    charsPerLine: 32,
    supportLogo: true,
    cutSupported: false,
    beepSupported: true,
    modelKeywords: ['mp-58', 'mp58', 'vsc-58', 'vsc'],
    description: 'Printer thermal mobile Bluetooth 58mm VSC.'
  },
  {
    id: 'iware-c58',
    name: 'Iware C58BT / X-58MPII / IW-58',
    brand: 'Iware',
    paperWidth: '58mm',
    columns: 32,
    charsPerLine: 32,
    supportLogo: true,
    cutSupported: false,
    beepSupported: true,
    modelKeywords: ['c58', 'c58bt', 'x-58', 'iw-58', 'iware'],
    description: 'Mobile printer Bluetooth 58mm ekonomis Iware.'
  },
  {
    id: 'kassen-btp290',
    name: 'Kassen BT-P290 / BT-P299 / MT-200',
    brand: 'Kassen',
    paperWidth: '58mm',
    columns: 32,
    charsPerLine: 32,
    supportLogo: true,
    cutSupported: false,
    beepSupported: true,
    modelKeywords: ['bt-p290', 'bt-p299', 'p290', 'p299', 'kassen'],
    description: 'Printer Bluetooth mini kasir resmi Kassen Indonesia.'
  },
  {
    id: 'panda-prj58',
    name: 'Panda PRJ-58B / PRJ-58D / PRJ-58BL',
    brand: 'Panda',
    paperWidth: '58mm',
    columns: 32,
    charsPerLine: 32,
    supportLogo: true,
    cutSupported: false,
    beepSupported: true,
    modelKeywords: ['prj-58', 'prj58', 'panda'],
    description: 'Printer POS Panda 58mm seri bluetooth & USB.'
  },
  {
    id: 'xprinter-xp58',
    name: 'Xprinter XP-58IIH / XP-58 / T58K',
    brand: 'Xprinter',
    paperWidth: '58mm',
    columns: 32,
    charsPerLine: 32,
    supportLogo: true,
    cutSupported: false,
    beepSupported: true,
    modelKeywords: ['xp-58', 'xp58', 'xprinter', 't58k'],
    description: 'Xprinter 58mm thermal receipt printer.'
  },
  {
    id: 'sunmi-v1-v2',
    name: 'Sunmi V1 / V2 / V2 Pro POS Handheld',
    brand: 'Sunmi',
    paperWidth: '58mm',
    columns: 32,
    charsPerLine: 32,
    supportLogo: true,
    cutSupported: false,
    beepSupported: true,
    modelKeywords: ['sunmi', 'v1', 'v2', 'v2_pro', 'wsen'],
    description: 'Built-in thermal printer pada perangkat Android all-in-one Sunmi.'
  },
  {
    id: 'bellav-zj58',
    name: 'BellaV / Milestone POS-5802 / M58',
    brand: 'BellaV',
    paperWidth: '58mm',
    columns: 32,
    charsPerLine: 32,
    supportLogo: true,
    cutSupported: false,
    beepSupported: true,
    modelKeywords: ['bellav', 'milestone', 'm58', 'pos-5802'],
    description: 'Printer Bluetooth portabel 58mm seri BellaV / Milestone.'
  },
  {
    id: 'netum-58',
    name: 'Netum NT-5890K / NT-1809DD',
    brand: 'Netum',
    paperWidth: '58mm',
    columns: 32,
    charsPerLine: 32,
    supportLogo: true,
    cutSupported: false,
    beepSupported: true,
    modelKeywords: ['nt-5890', 'nt-1809', 'netum'],
    description: 'Netum portable Bluetooth receipt printer.'
  },
  {
    id: 'rongta-rp200',
    name: 'Rongta RPP200 / RPP02N / RP58',
    brand: 'Rongta',
    paperWidth: '58mm',
    columns: 32,
    charsPerLine: 32,
    supportLogo: true,
    cutSupported: false,
    beepSupported: true,
    modelKeywords: ['rpp200', 'rpp02', 'rp58', 'rongta'],
    description: 'Rongta mobile receipt printer.'
  },

  // ================= 80mm High-Speed & Desktop (Standard & Auto-Cutter) =================
  {
    id: 'generic-80mm',
    name: 'Generic POS-80 (Universal 80mm Auto-Cutter)',
    brand: 'Generic',
    paperWidth: '80mm',
    columns: 48,
    charsPerLine: 48,
    supportLogo: true,
    cutSupported: true,
    beepSupported: true,
    modelKeywords: ['pos-80', 'pos80', '80mm', 'zj-80', 'xp-80'],
    description: 'Profil standar printer thermal kasir 80mm dengan kertas lebar.'
  },
  {
    id: 'epson-tmt82',
    name: 'Epson TM-T82 / TM-T82X / TM-T88IV / TM-T88V',
    brand: 'Epson',
    paperWidth: '80mm',
    columns: 48,
    charsPerLine: 48,
    supportLogo: true,
    cutSupported: true,
    beepSupported: true,
    modelKeywords: ['tm-t82', 'tm-t82x', 'tm-t88', 't82', 't88', 'epson'],
    description: 'Standar emas printer POS restoran & minimarket global.'
  },
  {
    id: 'epson-tmm30',
    name: 'Epson TM-m30 / TM-m30II / TM-m30III (Cube POS)',
    brand: 'Epson',
    paperWidth: '80mm',
    columns: 48,
    charsPerLine: 48,
    supportLogo: true,
    cutSupported: true,
    beepSupported: true,
    modelKeywords: ['tm-m30', 'm30', 'tm-m10'],
    description: 'Printer kasir modern Bluetooth & WiFi Epson kubus.'
  },
  {
    id: 'star-tsp100',
    name: 'Star Micronics TSP100 / TSP143 / TSP650 / SM-S230i',
    brand: 'Star Micronics',
    paperWidth: '80mm',
    columns: 48,
    charsPerLine: 48,
    supportLogo: true,
    cutSupported: true,
    beepSupported: true,
    modelKeywords: ['tsp100', 'tsp143', 'tsp650', 'star', 'sm-s230'],
    description: 'Star Micronics printer thermal POS mode ESC/POS.'
  },
  {
    id: 'kassen-btp3100',
    name: 'Kassen BT-P3100 / BT-P3200 / BTP-80',
    brand: 'Kassen',
    paperWidth: '80mm',
    columns: 48,
    charsPerLine: 48,
    supportLogo: true,
    cutSupported: true,
    beepSupported: true,
    modelKeywords: ['bt-p3100', 'bt-p3200', 'p3100', 'p3200', 'kassen-80'],
    description: 'Printer kasir desktop 80mm Kassen dengan auto-cutter.'
  },
  {
    id: 'iware-iw800',
    name: 'Iware IW-800 / C81BT / IW-220 / ZJ-8250',
    brand: 'Iware',
    paperWidth: '80mm',
    columns: 48,
    charsPerLine: 48,
    supportLogo: true,
    cutSupported: true,
    beepSupported: true,
    modelKeywords: ['iw-800', 'c81bt', 'iw-220', 'zj-8250', 'iware-80'],
    description: 'Printer thermal meja 80mm Iware auto-cutter USB/Bluetooth.'
  },
  {
    id: 'panda-prj80',
    name: 'Panda PRJ-80BL / PRJ-80USE / PRJ-80B',
    brand: 'Panda',
    paperWidth: '80mm',
    columns: 48,
    charsPerLine: 48,
    supportLogo: true,
    cutSupported: true,
    beepSupported: true,
    modelKeywords: ['prj-80', 'prj80', 'panda-80'],
    description: 'Printer kasir 80mm Panda auto-cutter.'
  },
  {
    id: 'vsc-tm80',
    name: 'VSC TM-80D / MP-80M / VSC-80',
    brand: 'VSC',
    paperWidth: '80mm',
    columns: 48,
    charsPerLine: 48,
    supportLogo: true,
    cutSupported: true,
    beepSupported: true,
    modelKeywords: ['tm-80', 'mp-80', 'vsc-80'],
    description: 'Printer kasir 80mm VSC auto-cutter.'
  },
  {
    id: 'xprinter-xp80',
    name: 'Xprinter XP-N160M / XP-Q200 / XP-C300H / XP-80',
    brand: 'Xprinter',
    paperWidth: '80mm',
    columns: 48,
    charsPerLine: 48,
    supportLogo: true,
    cutSupported: true,
    beepSupported: true,
    modelKeywords: ['xp-n160', 'xp-q200', 'xp-c300', 'xp-80', 'xp80'],
    description: 'Printer kasir 80mm Xprinter seri desktop.'
  },
  {
    id: 'bixolon-srp330',
    name: 'Bixolon SRP-330 / SRP-350 / SRP-S300',
    brand: 'Bixolon',
    paperWidth: '80mm',
    columns: 48,
    charsPerLine: 48,
    supportLogo: true,
    cutSupported: true,
    beepSupported: true,
    modelKeywords: ['srp-330', 'srp-350', 'srp-s300', 'bixolon'],
    description: 'Bixolon Samsung commercial receipt printer.'
  },
  {
    id: 'citizen-cts310',
    name: 'Citizen CT-S310II / CT-S651 / CT-E351',
    brand: 'Citizen',
    paperWidth: '80mm',
    columns: 48,
    charsPerLine: 48,
    supportLogo: true,
    cutSupported: true,
    beepSupported: true,
    modelKeywords: ['ct-s310', 'ct-s651', 'ct-e351', 'citizen'],
    description: 'Citizen POS receipt printer.'
  },
  {
    id: 'seiko-rpf10',
    name: 'Seiko Instruments RP-F10 / RP-E10',
    brand: 'Seiko',
    paperWidth: '80mm',
    columns: 48,
    charsPerLine: 48,
    supportLogo: true,
    cutSupported: true,
    beepSupported: true,
    modelKeywords: ['rp-f10', 'rp-e10', 'seiko'],
    description: 'Seiko high reliability cube thermal printer.'
  }
];

/**
 * Detect printer profile automatically from Bluetooth device name.
 */
export function matchPrinterProfile(deviceName?: string): PrinterProfile {
  if (!deviceName) {
    return THERMAL_PRINTER_DATABASE[0]; // fallback to Generic 58mm
  }

  const cleanName = deviceName.toLowerCase().replace(/[^a-z0-9]/g, '');

  // 1. Try to find an exact or keyword match
  for (const profile of THERMAL_PRINTER_DATABASE) {
    for (const kw of profile.modelKeywords) {
      const cleanKw = kw.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (cleanName.includes(cleanKw)) {
        return profile;
      }
    }
  }

  // 2. Fallback heuristic: check if name mentions "80" (likely 80mm) or "58" (58mm)
  if (cleanName.includes('80')) {
    const generic80 = THERMAL_PRINTER_DATABASE.find(p => p.id === 'generic-80mm');
    if (generic80) return generic80;
  }

  // Default to Generic 58mm (most widespread portable bluetooth printer)
  return THERMAL_PRINTER_DATABASE[0];
}
