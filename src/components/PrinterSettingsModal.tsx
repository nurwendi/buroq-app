import React, { useMemo, useState, useEffect } from 'react';
import Modal from './SafeModal';
import { StyleSheet, View, Text, FlatList, ActivityIndicator, Alert, Platform, PermissionsAndroid, ScrollView, Switch } from 'react-native';
import TouchableOpacity from './TouchableScale';
import { 
  Bluetooth, 
  X, 
  RefreshCw, 
  Printer as PrinterIcon, 
  FileText, 
  Check, 
  Sliders, 
  ChevronRight,
  Info
} from 'lucide-react-native';
import { 
  getAvailablePrinters, 
  savePrinterMac, 
  getPrinterConfig, 
  savePrinterConfig,
  printTest,
  PrinterConfig
} from '../utils/printer';
import { 
  THERMAL_PRINTER_DATABASE, 
  matchPrinterProfile, 
  PrinterProfile 
} from '../constants/thermalPrinters';
import * as Location from 'expo-location';
import { useLanguage } from '../context/LanguageContext';
import { useAlert } from '../context/AlertContext';
import { useTheme } from '../context/ThemeContext';

import { palette, alpha, GOLD_BORDER, GOLD_DIVIDER, TEXT_ON_PRIMARY } from '../theme/palette';
interface PrinterSettingsModalProps {
  visible: boolean;
  onClose: () => void;
}

export default function PrinterSettingsModal({ visible, onClose }: PrinterSettingsModalProps) {
  const { t } = useLanguage();
  const { showAlert } = useAlert();
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [loading, setLoading] = useState(false);
  const [devices, setDevices] = useState<any[]>([]);
  const [config, setConfig] = useState<PrinterConfig | null>(null);
  const [activeTab, setActiveTab] = useState<'scan' | 'profile' | 'advanced'>('scan');
  const [searchFilter, setSearchFilter] = useState<'ALL' | '58mm' | '80mm'>('ALL');

  useEffect(() => {
    if (visible) {
      loadSettings();
      scanDevices();
    }
  }, [visible]);

  const loadSettings = async () => {
    try {
      const savedConfig = await getPrinterConfig();
      setConfig(savedConfig);
    } catch (e) {
      console.error('Failed to load settings', e);
    }
  };

  const scanDevices = async () => {
    if (loading) return;
    setLoading(true);
    try {
      // 1. Request Location Permission
      let locStatus = 'denied';
      try {
        const locResult = await Location.requestForegroundPermissionsAsync();
        locStatus = locResult.status;
      } catch (e) {
        console.error('Location permission request failed', e);
      }

      if (locStatus !== 'granted') {
        showAlert({
          title: t('common.error') || 'Error', 
          message: 'Aplikasi memerlukan izin lokasi untuk memindai perangkat Bluetooth.',
          type: 'warning'
        });
        setLoading(false);
        return;
      }

      // 2. Request Bluetooth permissions for Android 12+ (API 31+)
      if (Platform.OS === 'android') {
        const apiLevel = +Platform.Version;
        if (apiLevel >= 31) {
          try {
            const result = await PermissionsAndroid.requestMultiple([
              PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
              PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
            ]);

            if (
              result['android.permission.BLUETOOTH_SCAN'] !== PermissionsAndroid.RESULTS.GRANTED ||
              result['android.permission.BLUETOOTH_CONNECT'] !== PermissionsAndroid.RESULTS.GRANTED
            ) {
              showAlert({
                title: t('common.error') || 'Error', 
                message: 'Izin Bluetooth diperlukan untuk memindai printer.',
                type: 'warning'
              });
              setLoading(false);
              return;
            }
          } catch (e) {
            console.error('Bluetooth permission request failed', e);
          }
        }
      }

      const printers = await getAvailablePrinters();
      if (printers && typeof printers === 'object' && typeof (printers as any).length === 'number') {
        setDevices(printers as any[]);
      } else {
        setDevices([]);
      }
    } catch (e) {
      console.error('Scan error', e);
      showAlert({ title: t('common.error') || 'Error', message: 'Gagal memindai perangkat Bluetooth.', type: 'error' });
      setDevices([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectDevice = async (device: any) => {
    const mac = device.inner_mac_address;
    const name = device.device_name || 'Thermal Printer';
    try {
      await savePrinterMac(mac, name);
      const updated = await getPrinterConfig();
      setConfig(updated);
      const matched = matchPrinterProfile(name);
      showAlert({
        title: 'Printer Terpilih',
        message: `Berhasil menghubungkan ${name}.\nProfil terdeteksi: ${matched.name} (${matched.paperWidth})`,
        type: 'success'
      });
    } catch (e) {
      showAlert({ title: t('common.error') || 'Gagal', message: 'Gagal menyimpan printer.', type: 'error' });
    }
  };

  const handleSelectProfile = async (profile: PrinterProfile) => {
    if (!config) {
      showAlert({ title: 'Perhatian', message: 'Pindai dan pilih printer Bluetooth terlebih dahulu sebelum mengatur profil.', type: 'warning' });
      return;
    }
    const updated: PrinterConfig = {
      ...config,
      profileId: profile.id,
      paperWidth: profile.paperWidth,
      enableCut: profile.cutSupported,
    };
    await savePrinterConfig(updated);
    setConfig(updated);
    showAlert({ title: 'Profil Disimpan', message: `Profil printer diubah menjadi: ${profile.name}`, type: 'success' });
  };

  const handleToggleOption = async (key: 'enableLogo' | 'enableBeep' | 'enableCut' | 'enableQr', val: boolean) => {
    if (!config) return;
    const updated = { ...config, [key]: val };
    await savePrinterConfig(updated);
    setConfig(updated);
  };

  const handleTestPrint = async () => {
    if (loading) return;
    setLoading(true);
    try {
      await printTest();
      showAlert({ title: 'Sukses', message: 'Test print struk berhasil dikirim ke printer.', type: 'success' });
    } catch (e: any) {
      showAlert({ title: t('common.error') || 'Gagal', message: e.message || 'Gagal melakukan test print.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const currentProfile = config 
    ? THERMAL_PRINTER_DATABASE.find(p => p.id === config.profileId) || matchPrinterProfile(config.deviceName)
    : null;

  const filteredProfiles = THERMAL_PRINTER_DATABASE.filter(p => {
    if (searchFilter === 'ALL') return true;
    return p.paperWidth === searchFilter;
  });

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.overlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <View style={[styles.iconCircle, { backgroundColor: isDark ? alpha(palette.brand600, 0.2) : palette.neutral100 }]}>
                <Bluetooth size={18} color={colors.gold} />
              </View>
              <View>
                <Text style={[styles.headerTitle, { color: colors.text }, { color: colors.text }]}>Printer Thermal POS</Text>
                <Text style={[styles.headerSub, { color: colors.gold }, { color: colors.textSecondary }]}>Kompatibel 58mm & 80mm ESC/POS</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={[styles.closeBtn, { backgroundColor: colors.subtle }]}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Tab Navigation */}
          <View style={[styles.tabBar, { backgroundColor: colors.subtle }]}>
            <TouchableOpacity 
              style={[styles.tabItem, activeTab === 'scan' && [styles.tabItemActive, { backgroundColor: colors.card }]]}
              onPress={() => setActiveTab('scan')}
            >
              <Text style={[styles.tabText, { color: colors.gold }, { color: colors.textSecondary }, activeTab === 'scan' && { color: colors.gold, fontWeight: '800' }]}>
                1. Cari Printer
              </Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.tabItem, activeTab === 'profile' && [styles.tabItemActive, { backgroundColor: colors.card }]]}
              onPress={() => setActiveTab('profile')}
            >
              <Text style={[styles.tabText, { color: colors.gold }, { color: colors.textSecondary }, activeTab === 'profile' && { color: colors.gold, fontWeight: '800' }]}>
                2. Profil & Model
              </Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.tabItem, activeTab === 'advanced' && [styles.tabItemActive, { backgroundColor: colors.card }]]}
              onPress={() => setActiveTab('advanced')}
            >
              <Text style={[styles.tabText, { color: colors.gold }, { color: colors.textSecondary }, activeTab === 'advanced' && { color: colors.gold, fontWeight: '800' }]}>
                3. Opsi Cetak
              </Text>
            </TouchableOpacity>
          </View>

          {/* Active Status Card */}
          {config?.mac && (
            <View style={[styles.statusCard, { backgroundColor: colors.subtle, borderColor: colors.border }]}>
              <View style={styles.statusInfo}>
                <Text style={[styles.statusLabel, { color: colors.gold }, { color: colors.gold }]}>PRINTER AKTIF</Text>
                <Text style={[styles.statusName, { color: colors.text }, { color: colors.text }]} numberOfLines={1}>{config.deviceName || 'Thermal Printer'}</Text>
                <Text style={[styles.statusMeta, { color: colors.gold }, { color: colors.textSecondary }]}>
                  {config.mac} • {currentProfile?.name || 'Generic 58mm'} • Roll {config.paperWidth}
                </Text>
              </View>
              <View style={[styles.statusBadge, isDark && { backgroundColor: alpha(palette.success500, 0.18), borderColor: alpha(palette.success500, 0.35) }]}>
                <Check size={12} color={palette.success500} />
                <Text style={[styles.statusBadgeText, isDark && { color: palette.success400 }]}>Terpasang</Text>
              </View>
            </View>
          )}

          {/* Tab Content */}
          <View style={styles.body}>
            {activeTab === 'scan' && (
              <View style={{ flex: 1 }}>
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionTitle, { color: colors.gold }, { color: colors.text }]}>Perangkat Bluetooth Terpasang (Paired)</Text>
                  <TouchableOpacity 
                    style={[styles.refreshBtn, { backgroundColor: isDark ? alpha(palette.brand600, 0.18) : palette.neutral100 }]}
                    onPress={scanDevices} 
                    disabled={loading}
                  >
                    <RefreshCw size={14} color={loading ? palette.neutral300 : (isDark ? palette.brand400 : palette.brand600)} />
                    <Text style={[styles.refreshBtnText, { color: colors.gold }, isDark && { color: colors.gold }]}>{loading ? 'Memindai...' : 'Pindai Ulang'}</Text>
                  </TouchableOpacity>
                </View>

                {loading ? (
                  <View style={styles.centerBox}>
                    <ActivityIndicator size="large" color={colors.gold} />
                    <Text style={[styles.loadingText, { color: colors.gold }, { color: colors.textSecondary }]}>Mencari printer thermal di sekitar...</Text>
                  </View>
                ) : devices && devices.length > 0 ? (
                  <FlatList 
                    data={devices}
                    keyExtractor={(item, index) => item?.inner_mac_address || String(index)}
                    renderItem={({ item }) => {
                      if (!item) return null;
                      const isSelected = config?.mac === item.inner_mac_address;
                      const profileGuess = matchPrinterProfile(item.device_name);
                      return (
                        <TouchableOpacity 
                          style={[
                            styles.deviceItem,
                            { backgroundColor: colors.subtle, borderColor: colors.border },
                            isSelected && (isDark ? { borderColor: colors.primary, backgroundColor: alpha(palette.brand500, 0.14) } : styles.deviceItemSelected)
                          ]}
                          onPress={() => handleSelectDevice(item)}
                        >
                          <View style={[
                            styles.deviceIcon,
                            { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : palette.neutral100 },
                            isSelected && (isDark ? { backgroundColor: alpha(palette.brand500, 0.22) } : styles.deviceIconSelected)
                          ]}>
                            <PrinterIcon size={20} color={isSelected ? colors.primary : colors.textSecondary} />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.deviceName, { color: colors.text }, { color: colors.text }]}>{item.device_name || 'Printer Thermal'}</Text>
                            <Text style={[styles.deviceMac, { color: colors.gold }, { color: colors.textSecondary }]}>{item.inner_mac_address || ''}</Text>
                            <Text style={[styles.deviceMatch, { color: colors.gold }, { color: colors.gold }]}>
                              Mendukung: {profileGuess.brand} ({profileGuess.paperWidth})
                            </Text>
                          </View>
                          {isSelected ? (
                            <View style={[styles.activeBadge, { backgroundColor: colors.primary }]}>
                              <Check size={12} color="#fff" />
                              <Text style={styles.activeText}>Aktif</Text>
                            </View>
                          ) : (
                            <ChevronRight size={18} color={colors.textSecondary} />
                          )}
                        </TouchableOpacity>
                      );
                    }}
                    contentContainerStyle={{ paddingBottom: 16 }}
                  />
                ) : (
                  <View style={styles.centerBox}>
                    <PrinterIcon size={40} color={colors.textSecondary} />
                    <Text style={[styles.noDataText, { color: colors.text }, { color: colors.text }]}>Belum Ada Printer Terdeteksi</Text>
                    <Text style={[styles.hintText, { color: colors.gold }, { color: colors.textSecondary }]}>
                      1. Nyalakan Bluetooth & Printer Thermal.{'\n'}
                      2. Masuk ke Pengaturan HP Android → Bluetooth.{'\n'}
                      3. Sambungkan / Pair printer (PIN biasanya: 0000 atau 1234).{'\n'}
                      4. Tekan tombol "Pindai Ulang" di atas.
                    </Text>
                  </View>
                )}
              </View>
            )}

            {activeTab === 'profile' && (
              <View style={{ flex: 1 }}>
                <View style={styles.filterRow}>
                  <TouchableOpacity 
                    style={[styles.filterChip, { backgroundColor: colors.subtle }, searchFilter === 'ALL' && [styles.filterChipActive, { backgroundColor: colors.primary }]]}
                    onPress={() => setSearchFilter('ALL')}
                  >
                    <Text style={[styles.filterChipText, { color: colors.gold }, { color: colors.textSecondary }, searchFilter === 'ALL' && styles.filterChipTextActive]}>
                      Semua ({THERMAL_PRINTER_DATABASE.length})
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.filterChip, { backgroundColor: colors.subtle }, searchFilter === '58mm' && [styles.filterChipActive, { backgroundColor: colors.primary }]]}
                    onPress={() => setSearchFilter('58mm')}
                  >
                    <Text style={[styles.filterChipText, { color: colors.gold }, { color: colors.textSecondary }, searchFilter === '58mm' && styles.filterChipTextActive]}>
                      58mm Portable
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.filterChip, { backgroundColor: colors.subtle }, searchFilter === '80mm' && [styles.filterChipActive, { backgroundColor: colors.primary }]]}
                    onPress={() => setSearchFilter('80mm')}
                  >
                    <Text style={[styles.filterChipText, { color: colors.gold }, { color: colors.textSecondary }, searchFilter === '80mm' && styles.filterChipTextActive]}>
                      80mm Kasir
                    </Text>
                  </TouchableOpacity>
                </View>

                <FlatList
                  data={filteredProfiles}
                  keyExtractor={(item) => item.id}
                  renderItem={({ item }) => {
                    const isSelected = config?.profileId === item.id;
                    return (
                      <TouchableOpacity 
                        style={[
                          styles.profileCard,
                          { backgroundColor: colors.subtle, borderColor: colors.border },
                          isSelected && (isDark ? { borderColor: colors.primary, backgroundColor: alpha(palette.brand500, 0.14) } : styles.profileCardSelected)
                        ]}
                        onPress={() => handleSelectProfile(item)}
                      >
                        <View style={{ flex: 1 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <Text style={[styles.profileBrand, { color: colors.gold }, { color: colors.gold }]}>{item.brand}</Text>
                            <View style={[styles.tag, item.paperWidth === '80mm' ? styles.tag80 : styles.tag58]}>
                              <Text style={[styles.tagText, { color: colors.text }, { color: colors.text }]}>{item.paperWidth}</Text>
                            </View>
                            {item.cutSupported && (
                              <View style={[styles.tag, styles.tagCut]}>
                                <Text style={[styles.tagText, { color: colors.text }, { color: colors.text }]}>Auto-Cutter</Text>
                              </View>
                            )}
                          </View>
                          <Text style={[styles.profileName, { color: colors.text }, { color: colors.text }]}>{item.name}</Text>
                          {item.description && (
                            <Text style={[styles.profileDesc, { color: colors.gold }, { color: colors.textSecondary }]}>{item.description}</Text>
                          )}
                        </View>
                        {isSelected && (
                          <View style={styles.profileCheck}>
                            <Check size={16} color={colors.gold} />
                          </View>
                        )}
                      </TouchableOpacity>
                    );
                  }}
                  contentContainerStyle={{ paddingBottom: 16 }}
                />
              </View>
            )}

            {activeTab === 'advanced' && (
              <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 20 }}>
                <View style={[styles.settingCard, { backgroundColor: colors.subtle, borderColor: colors.border }]}>
                  <View style={styles.settingRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.settingLabel, { color: colors.text }, { color: colors.text }]}>Cetak Logo Buroq di Atas Struk</Text>
                      <Text style={[styles.settingSub, { color: colors.gold }, { color: colors.textSecondary }]}>Mencetak kop logo Buroq Sarana Informatika di awal struk</Text>
                    </View>
                    <Switch
                      value={config?.enableLogo ?? true}
                      onValueChange={(val) => handleToggleOption('enableLogo', val)}
                      trackColor={{ false: isDark ? palette.brand900 : palette.neutral200, true: palette.brand300 }}
                      thumbColor={(config?.enableLogo ?? true) ? palette.brand600 : palette.brand400}
                    />
                  </View>

                  <View style={[styles.settingDivider, { backgroundColor: colors.border }]} />

                  <View style={styles.settingRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.settingLabel, { color: colors.text }]}>Cetak QR Cek Keaslian</Text>
                      <Text style={[styles.settingSub, { color: colors.textSecondary }]}>QR kecil di bawah nominal untuk memastikan struk asli. Matikan agar lebih hemat kertas</Text>
                    </View>
                    <Switch
                      value={config?.enableQr ?? true}
                      onValueChange={(val) => handleToggleOption('enableQr', val)}
                      trackColor={{ false: isDark ? palette.brand900 : palette.neutral200, true: palette.brand300 }}
                      thumbColor={(config?.enableQr ?? true) ? palette.brand600 : palette.brand400}
                    />
                  </View>

                  <View style={[styles.settingDivider, { backgroundColor: colors.border }]} />

                  <View style={styles.settingRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.settingLabel, { color: colors.text }, { color: colors.text }]}>Bunyikan Beep Printer</Text>
                      <Text style={[styles.settingSub, { color: colors.gold }, { color: colors.textSecondary }]}>Printer mengeluarkan bunyi alarm singkat saat selesai mencetak</Text>
                    </View>
                    <Switch
                      value={config?.enableBeep ?? true}
                      onValueChange={(val) => handleToggleOption('enableBeep', val)}
                      trackColor={{ false: isDark ? palette.brand900 : palette.neutral200, true: palette.brand300 }}
                      thumbColor={(config?.enableBeep ?? true) ? palette.brand600 : palette.brand400}
                    />
                  </View>

                  <View style={[styles.settingDivider, { backgroundColor: colors.border }]} />

                  <View style={styles.settingRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.settingLabel, { color: colors.text }, { color: colors.text }]}>Potong Kertas Otomatis (Auto-Cutter)</Text>
                      <Text style={[styles.settingSub, { color: colors.gold }, { color: colors.textSecondary }]}>Khusus printer 80mm yang memiliki pisau pemotong otomatis</Text>
                    </View>
                    <Switch
                      value={config?.enableCut ?? false}
                      onValueChange={(val) => handleToggleOption('enableCut', val)}
                      trackColor={{ false: isDark ? palette.brand900 : palette.neutral200, true: palette.brand300 }}
                      thumbColor={(config?.enableCut ?? false) ? palette.brand600 : palette.brand400}
                    />
                  </View>
                </View>

                <View style={[styles.infoBox, { backgroundColor: isDark ? alpha(palette.brand600, 0.16) : palette.neutral100 }]}>
                  <Info size={16} color={colors.gold} />
                  <Text style={[styles.infoText, { color: colors.gold }, { color: colors.gold }]}>
                    Aplikasi mendukung protokol standar internasional ESC/POS yang kompatibel dengan printer thermal Bluetooth mini 58mm (Goojprt, EPPOS, VSC, Panda, Kassen, Iware, ZJiang) dan printer kasir meja 80mm (Epson, Star, Xprinter, Bixolon).
                  </Text>
                </View>
              </ScrollView>
            )}
          </View>

          {/* Footer Test Print */}
          {config?.mac && (
            <View style={[styles.footer, { borderTopColor: colors.border }]}>
              <TouchableOpacity 
                style={[styles.testBtn, loading && styles.testBtnDisabled]} 
                onPress={handleTestPrint}
                disabled={loading}
              >
                <FileText size={18} color="#fff" />
                <Text style={styles.testBtnText}>Cetak Struk Uji Coba (Test Print)</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    height: '82%',
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 6,
    backgroundColor: palette.neutral100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  headerSub: {
    fontSize: 12,
    color: colors.gold,
    marginTop: 1,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 6,
    backgroundColor: palette.neutral100,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: palette.neutral100,
    borderRadius: 6,
    padding: 4,
    marginBottom: 12,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 6,
  },
  tabItemActive: {
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.gold,
  },
  tabTextActive: {
    color: colors.gold,
    fontWeight: '700',
  },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: palette.neutral50,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    borderRadius: 6,
    padding: 12,
    marginBottom: 12,
  },
  statusInfo: {
    flex: 1,
    marginRight: 8,
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.gold,
    letterSpacing: 0.5,
  },
  statusName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginTop: 2,
  },
  statusMeta: {
    fontSize: 12,
    color: colors.gold,
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: palette.neutral50,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: palette.success200,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: palette.success800,
  },
  body: {
    flex: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.gold,
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: palette.neutral100,
  },
  refreshBtnText: {
    fontSize: 12,
    color: colors.gold,
    fontWeight: '600',
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    color: colors.gold,
    fontSize: 13,
  },
  noDataText: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    marginTop: 12,
  },
  hintText: {
    color: colors.gold,
    fontSize: 12,
    textAlign: 'left',
    marginTop: 8,
    lineHeight: 18,
  },
  deviceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    backgroundColor: '#fff',
    borderRadius: 6,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
  },
  deviceItemSelected: {
    borderColor: palette.brand600,
    backgroundColor: palette.neutral100,
  },
  deviceIcon: {
    width: 38,
    height: 38,
    borderRadius: 6,
    backgroundColor: palette.neutral100,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  deviceIconSelected: {
    backgroundColor: palette.brand100,
  },
  deviceName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  deviceMac: {
    fontSize: 12,
    color: colors.gold,
    marginTop: 2,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  deviceMatch: {
    fontSize: 12,
    color: colors.gold,
    marginTop: 2,
    fontWeight: '500',
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: palette.brand600,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  activeText: {
    color: TEXT_ON_PRIMARY,
    fontSize: 12,
    fontWeight: '700',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: palette.neutral100,
  },
  filterChipActive: {
    backgroundColor: palette.brand600,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.gold,
  },
  filterChipTextActive: {
    color: TEXT_ON_PRIMARY,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#fff',
    borderRadius: 6,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
  },
  profileCardSelected: {
    borderColor: palette.brand600,
    backgroundColor: palette.neutral100,
  },
  profileBrand: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.gold,
    textTransform: 'uppercase',
  },
  profileName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    marginTop: 2,
  },
  profileDesc: {
    fontSize: 12,
    color: colors.gold,
    marginTop: 2,
  },
  profileCheck: {
    marginLeft: 8,
  },
  tag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  tag58: {
    backgroundColor: palette.brand100,
  },
  tag80: {
    backgroundColor: palette.warning100,
  },
  tagCut: {
    backgroundColor: palette.success100,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  settingCard: {
    backgroundColor: '#fff',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    padding: 14,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  settingLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  settingSub: {
    fontSize: 12,
    color: colors.gold,
    marginTop: 2,
    marginRight: 10,
  },
  settingDivider: {
    height: 1,
    backgroundColor: palette.neutral100,
    marginVertical: 10,
  },
  infoBox: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: palette.neutral100,
    borderRadius: 6,
    padding: 12,
    marginTop: 14,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    color: colors.gold,
    lineHeight: 16,
  },
  footer: {
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: GOLD_DIVIDER,
  },
  testBtn: {
    backgroundColor: palette.brand600,
    height: 48,
    borderRadius: 6,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    shadowColor: palette.brand600,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  testBtnDisabled: {
    backgroundColor: palette.neutral300,
    shadowOpacity: 0,
    elevation: 0,
  },
  testBtnText: {
    color: TEXT_ON_PRIMARY,
    fontSize: 14,
    fontWeight: '700',
  },
});
