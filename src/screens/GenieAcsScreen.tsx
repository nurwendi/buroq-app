import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Modal,
  SafeAreaView,
  Platform,
} from 'react-native';
import TouchableOpacity from '../components/TouchableScale';
import { 
  Router, 
  Search, 
  Power, 
  Wifi, 
  Hourglass, 
  ArrowLeft,
  X as CloseIcon,
  ChevronRight,
  Info,
  Activity,
  Cpu,
  Database,
  Thermometer,
  Signal
} from 'lucide-react-native';
import apiClient from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import CyberGlowBackground from '../components/CyberGlowBackground';

import { palette, alpha } from '../theme/palette';
import { useAlert } from '../context/AlertContext';
import { alertButtons } from '../utils/alertButtons';
export default function GenieAcsScreen({ navigation }: any) {
  const { showAlert } = useAlert();
  const { isDark, colors } = useTheme();
  const { t } = useLanguage();
  const [devices, setDevices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [editingDevice, setEditingDevice] = useState<any>(null);
  const [wifiForm, setWifiForm] = useState({ ssid: '', password: '' });

  const fetchDevices = async (query = '') => {
    setLoading(true);
    try {
      const url = query ? `/api/genieacs/devices?search=${encodeURIComponent(query)}` : '/api/genieacs/devices';
      const res = await apiClient.get(url);
      setDevices(res.data || []);
    } catch (e) {
      console.error('Buroq ACS fetch error:', e);
      setDevices([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDevices();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchDevices(search);
    setRefreshing(false);
  };

  const handleReboot = async (deviceId: string, serial: string) => {
    showAlert({ title: t('common.confirm'), message: t('genieacs.rebootConfirm', { sn: serial }), type: 'warning', buttons: alertButtons([
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.yes'),
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await apiClient.post('/api/genieacs/reboot', { deviceId });
              const d: any = res.data || {};
              showAlert({ title: d.contacted === false ? 'Diantrekan' : t('common.success'), message: d.message || t('genieacs.rebootSuccess'), type: d.contacted === false ? 'warning' : 'success' });
            } catch (e: any) {
              showAlert({ title: t('common.error'), message: e?.response?.data?.error || e.message, type: 'error' });
            }
          }
        }
      ]) });
  };

  const openEditWifi = (device: any) => {
    setEditingDevice(device);
    setWifiForm({ ssid: device.ssid || '', password: '' });
  };

  const handleSaveWifi = async () => {
    if (!wifiForm.ssid) {
      showAlert({ title: t('common.error'), message: t('genieacs.ssidRequired'), type: 'error' });
      return;
    }

    showAlert({ title: t('common.confirm'), message: t('genieacs.wifiConfirm'), type: 'warning', buttons: alertButtons([
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.save'),
          onPress: async () => {
            try {
              const res = await apiClient.post('/api/genieacs/wifi', {
                deviceId: editingDevice.id,
                ssid: wifiForm.ssid,
                password: wifiForm.password
              });

              if (res.status === 200) {
                showAlert({ title: t('common.success'), message: t('genieacs.wifiSuccess'), type: 'success' });
                setEditingDevice(null);
                fetchDevices(search);
              } else {
                showAlert({ title: t('common.error'), message: t('genieacs.wifiError'), type: 'error' });
              }
            } catch (e: any) {
              showAlert({ title: t('common.error'), message: e.message, type: 'error' });
            }
          }
        }
      ]) });
  };

  const renderDeviceItem = ({ item }: { item: any }) => {
    const isOnline = (Date.now() - new Date(item.lastInform).getTime()) < 300000;
    const rx = parseFloat(item.rx_power);
    const rxColor = !isNaN(rx) && rx < -25 ? (isDark ? palette.danger400 : palette.danger700) : (isDark ? palette.success400 : palette.success700);

    return (
      <View style={[styles.deviceCard, { backgroundColor: isDark ? '#000000' : '#ffffff', borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)', borderRadius: 8 }]}>
        <View style={styles.cardHeader}>
          <View style={styles.modelInfo}>
            <View style={[styles.iconContainer, { backgroundColor: isDark ? alpha(palette.warning600, 0.18) : palette.neutral50 }]}>
              <Router size={22} color={palette.warning600} />
            </View>
            <View style={styles.modelTextContainer}>
              <Text style={[styles.modelName, { color: colors.text }]} numberOfLines={1}>{item.model || t('genieacs.unknownDevice')}</Text>
              <Text style={[styles.manufacturer, { color: isDark ? palette.brand300 : palette.brand700 }]}>{item.manufacturer}</Text>
            </View>
          </View>
          <View style={[styles.statusBadge, isOnline ? { backgroundColor: isDark ? alpha(palette.success500, 0.18) : palette.neutral50 } : { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : palette.neutral50, borderWidth: 1, borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)' }]}>
            <View style={[styles.statusDot, { backgroundColor: isOnline ? palette.success500 : palette.brand400 }]} />
            <Text style={[styles.statusText, { color: isOnline ? (isDark ? palette.success400 : palette.success700) : colors.textSecondary }]}>
              {isOnline ? t('genieacs.online') : t('genieacs.offline')}
            </Text>
          </View>
        </View>

        <View style={[styles.metadataGrid, { backgroundColor: isDark ? '#0a0a0a' : '#ffffff', borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)', borderWidth: 1 }]}>
          <View style={styles.metadataItem}>
            <View style={styles.metadataLabelRow}>
               <Text style={[styles.metadataLabel, { color: isDark ? palette.brand300 : palette.brand700 }]}>{t('genieacs.user')}</Text>
            </View>
            <Text style={[styles.metadataValue, { color: colors.text }]}>{item.pppoe_user || '-'}</Text>
          </View>
          <View style={[styles.metadataDivider, { backgroundColor: 'rgba(201, 162, 74, 0.35)' }]} />
          <View style={styles.metadataItem}>
            <View style={styles.metadataLabelRow}>
               <Text style={[styles.metadataLabel, { color: isDark ? palette.brand300 : palette.brand700 }]}>{t('genieacs.ip')}</Text>
            </View>
            <Text style={[styles.metadataValue, { color: colors.text }]}>{item.ip || '-'}</Text>
          </View>
        </View>

        <View style={styles.snRow}>
           <Text style={[styles.snLabel, { color: isDark ? palette.brand300 : palette.brand700 }]}>{t('genieacs.sn')}:</Text>
           <Text style={[styles.snValue, { color: colors.textSecondary }]}>{item.serial}</Text>
        </View>

        <View style={styles.metricsContainer}>
          <View style={[styles.metricCard, { backgroundColor: isDark ? '#0a0a0a' : '#ffffff', borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)' }]}>
            <View style={[styles.metricIconBox, { backgroundColor: isDark ? alpha(palette.brand500, 0.18) : palette.neutral100 }]}>
               <Wifi size={14} color={isDark ? palette.brand300 : palette.brand600} />
            </View>
            <Text style={[styles.metricMainText, { color: colors.text }]} numberOfLines={1}>{item.ssid || '-'}</Text>
            <Text style={[styles.metricSubText, { color: isDark ? palette.brand300 : palette.brand700 }]}>SSID</Text>
          </View>
          
          <View style={[styles.metricCard, { backgroundColor: isDark ? '#0a0a0a' : '#ffffff', borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)' }]}>
            <View style={[styles.metricIconBox, { backgroundColor: isNaN(rx) || rx < -25 ? (isDark ? alpha(palette.danger500, 0.18) : palette.neutral100) : (isDark ? alpha(palette.success500, 0.18) : palette.neutral50) }]}>
               <Signal size={14} color={rxColor} />
            </View>
            <Text style={[styles.metricMainText, { color: rxColor }]}>
              {item.rx_power !== '-' ? item.rx_power : '-'}
            </Text>
            <Text style={[styles.metricSubText, { color: isDark ? palette.brand300 : palette.brand700 }]}>dBm</Text>
          </View>

          <View style={[styles.metricCard, { backgroundColor: isDark ? '#0a0a0a' : '#ffffff', borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)' }]}>
            <View style={[styles.metricIconBox, { backgroundColor: isDark ? alpha(palette.brand600, 0.18) : palette.neutral100 }]}>
               <Thermometer size={14} color={isDark ? palette.brand300 : palette.brand600} />
            </View>
            <Text style={[styles.metricMainText, { color: colors.text }]}>
              {item.temp !== '-' ? item.temp + '°' : '-'}
            </Text>
            <Text style={[styles.metricSubText, { color: isDark ? palette.brand300 : palette.brand700 }]}>Temp</Text>
          </View>
        </View>

        <View style={styles.cardActions}>
          <TouchableOpacity 
            style={[styles.actionButton, styles.wifiButton, isDark && { backgroundColor: alpha(palette.brand600, 0.18), borderColor: alpha(palette.brand500, 0.35) }]}
            onPress={() => openEditWifi(item)}
          >
            <Wifi size={16} color={isDark ? palette.brand400 : palette.brand600} />
            <Text style={[styles.wifiButtonText, isDark && { color: palette.brand600 }]}>{t('users.wifiSettingsShort')}</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.actionButton, styles.rebootButton, isDark && { backgroundColor: alpha(palette.danger500, 0.15), borderColor: alpha(palette.danger500, 0.35) }]}
            onPress={() => handleReboot(item.id, item.serial)}
          >
            <Power size={16} color={palette.danger500} />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <CyberGlowBackground style={styles.container}>
      <View style={[styles.header, { backgroundColor: isDark ? alpha(palette.neutral900, 0.8) : '#ffffff', borderBottomColor: isDark ? 'rgba(201, 162, 74, 0.22)' : 'rgba(201, 162, 74, 0.22)' }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.backButton, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : palette.neutral50, borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)' }]}>
          <ArrowLeft size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: isDark ? palette.neutral50 : palette.neutral900 }]}>{t('genieacs.title')}</Text>
        <TouchableOpacity onPress={() => fetchDevices(search)} style={[styles.refreshButton, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)' }]}>
          <Hourglass size={20} color={palette.brand600} />
        </TouchableOpacity>
      </View>

      <View style={[styles.searchSection, { backgroundColor: isDark ? alpha(palette.neutral900, 0.5) : '#ffffff', borderBottomColor: isDark ? 'rgba(201, 162, 74, 0.22)' : 'rgba(201, 162, 74, 0.22)' }]}>
        <View style={[styles.searchBar, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)' }]}>
          <Search size={18} color={palette.brand500} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder={t('genieacs.placeholder')}
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={() => fetchDevices(search)}
            placeholderTextColor={palette.neutral500}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => { setSearch(''); fetchDevices(''); }} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <CloseIcon size={18} color={palette.brand500} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {loading && !refreshing ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={palette.brand600} />
        </View>
      ) : (
        <FlatList
          data={devices}
          keyExtractor={(item) => item.id}
          renderItem={renderDeviceItem}
          contentContainerStyle={styles.listContent}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={5}
          removeClippedSubviews={Platform.OS === 'android'}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Router size={48} color={palette.neutral300} />
              <Text style={styles.emptyText}>{t('genieacs.noDevices')}</Text>
            </View>
          }
        />
      )}

      {/* Edit WiFi Modal */}
      <Modal
        visible={!!editingDevice}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setEditingDevice(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: isDark ? palette.neutral900 : '#ffffff', borderColor: isDark ? alpha(palette.brand500, 0.4) : 'rgba(201, 162, 74, 0.35)', borderWidth: 1 }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>{t('genieacs.editWifiTitle')}</Text>
              <TouchableOpacity onPress={() => setEditingDevice(null)}>
                <CloseIcon size={24} color={palette.brand600} />
              </TouchableOpacity>
            </View>
            
            <View style={[styles.snBadge, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : palette.neutral100 }]}>
              <Text style={[styles.snBadgeText, { color: colors.textSecondary }]}>{t('genieacs.sn')}: {editingDevice?.serial}</Text>
            </View>

            <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
              {t('genieacs.wifiNote')}
            </Text>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.text }]}>{t('genieacs.ssidName')}</Text>
              <TextInput
                style={[styles.input, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : palette.neutral50, borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)', color: colors.text }]}
                value={wifiForm.ssid}
                onChangeText={(text) => setWifiForm({ ...wifiForm, ssid: text })}
                placeholderTextColor={palette.neutral500}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.text }]}>{t('genieacs.newPassword')}</Text>
              <TextInput
                style={[styles.input, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : palette.neutral50, borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)', color: colors.text }]}
                value={wifiForm.password}
                onChangeText={(text) => setWifiForm({ ...wifiForm, password: text })}
                placeholder={t('genieacs.leaveEmpty')}
                placeholderTextColor={palette.neutral500}
                secureTextEntry
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity 
                style={[styles.cancelButton, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : palette.neutral100 }]} 
                onPress={() => setEditingDevice(null)}
              >
                <Text style={[styles.cancelButtonText, { color: colors.textSecondary }]}>{t('common.cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.saveButton} 
                onPress={handleSaveWifi}
              >
                <Text style={styles.saveButtonText}>{t('common.save')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </CyberGlowBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 10 : 20,
    paddingBottom: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(201, 162, 74, 0.22)',
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 6,
    backgroundColor: palette.neutral50,
    borderWidth: 1,
    borderColor: 'rgba(201, 162, 74, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: palette.neutral900,
  },
  refreshButton: {
    width: 44,
    height: 44,
    borderRadius: 6,
    backgroundColor: palette.neutral50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchSection: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(201, 162, 74, 0.22)',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.neutral100,
    paddingHorizontal: 16,
    borderRadius: 8,
    height: 48,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 15,
    color: palette.neutral900,
    fontWeight: '500',
  },
  listContent: {
    padding: 20,
    paddingBottom: 40,
  },
  deviceCard: {
    backgroundColor: '#ffffff',
    borderRadius: 6,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(201, 162, 74, 0.35)',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modelInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: palette.neutral50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modelTextContainer: {
    flex: 1,
  },
  modelName: {
    fontSize: 16,
    fontWeight: '800',
    color: palette.neutral900,
    letterSpacing: -0.3,
  },
  manufacturer: {
    fontSize: 12,
    color: palette.brand600,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 6,
  },
  onlineBadge: {
    backgroundColor: palette.neutral50,
  },
  offlineBadge: {
    backgroundColor: palette.neutral50,
    borderWidth: 1,
    borderColor: 'rgba(201, 162, 74, 0.35)',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  onlineText: {
    color: palette.success700,
  },
  offlineText: {
    color: palette.brand600,
  },
  metadataGrid: {
    flexDirection: 'row',
    backgroundColor: palette.neutral50,
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  metadataItem: {
    flex: 1,
  },
  metadataLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  metadataLabel: {
    fontSize: 12,
    color: palette.brand600,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  metadataValue: {
    fontSize: 13,
    fontWeight: '700',
    color: palette.brand900,
  },
  metadataDivider: {
    width: 1,
    height: '100%',
    backgroundColor: palette.neutral200,
    marginHorizontal: 16,
  },
  snRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  snLabel: {
    fontSize: 12,
    color: palette.brand600,
    fontWeight: '600',
  },
  snValue: {
    fontSize: 12,
    color: palette.brand700,
    fontWeight: '700',
  },
  metricsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  metricCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(201, 162, 74, 0.35)',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  metricIconBox: {
    width: 32,
    height: 32,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  metricMainText: {
    fontSize: 14,
    fontWeight: '800',
    color: palette.neutral900,
  },
  metricSubText: {
    fontSize: 12,
    color: palette.brand600,
    fontWeight: '600',
    marginTop: 2,
  },
  cardActions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    height: 48,
    borderRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
  },
  wifiButton: {
    flex: 1,
    backgroundColor: palette.neutral100,
    borderColor: palette.brand100,
  },
  wifiButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: palette.brand600,
  },
  rebootButton: {
    width: 48,
    backgroundColor: palette.neutral100,
    borderColor: 'rgba(201, 162, 74, 0.35)',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 100,
    gap: 20,
  },
  emptyText: {
    fontSize: 16,
    color: palette.brand600,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: alpha(palette.neutral900, 0.4),
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    height: '70%',
    padding: 24,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
      },
      android: {
        elevation: 20,
      },
    }),
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: palette.neutral900,
    letterSpacing: -0.5,
  },
  snBadge: {
    alignSelf: 'flex-start',
    backgroundColor: palette.neutral100,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginBottom: 16,
  },
  snBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: palette.brand700,
  },
  modalSubtitle: {
    fontSize: 14,
    color: palette.brand600,
    lineHeight: 20,
    marginBottom: 32,
    fontWeight: '500',
  },
  formGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: palette.brand900,
    marginBottom: 8,
  },
  input: {
    backgroundColor: palette.neutral50,
    borderRadius: 8,
    paddingHorizontal: 16,
    height: 56,
    fontSize: 15,
    color: palette.neutral900,
    borderWidth: 1,
    borderColor: 'rgba(201, 162, 74, 0.35)',
    fontWeight: '500',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 'auto',
    paddingBottom: Platform.OS === 'ios' ? 20 : 0,
  },
  cancelButton: {
    flex: 1,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: palette.neutral100,
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: palette.brand700,
  },
  saveButton: {
    flex: 2,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: palette.brand600,
    elevation: 4,
    shadowColor: palette.brand600,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#fff',
  },
});
