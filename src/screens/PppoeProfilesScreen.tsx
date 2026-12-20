import BottomSearchDock from '../components/BottomSearchDock';
import Modal from '../components/SafeModal';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import React, { useMemo, useState, useEffect } from 'react';
import { StyleSheet, View, Text, FlatList, ActivityIndicator, RefreshControl, TextInput, SafeAreaView, Platform, Alert, ScrollView, KeyboardAvoidingView, Keyboard } from 'react-native';
import TouchableOpacity from '../components/TouchableScale';
import { 
  Gauge, 
  Search, 
  Plus,
  Bell,
  Trash2,
  Edit,
  Save,
  X as CloseIcon,
  ArrowLeft,
  ArrowUpCircle,
  ArrowDownCircle,
  Hash,
  MapPin,
  ChevronRight,
  PlusCircle,
  AlertCircle
} from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import CyberGlowBackground from '../components/CyberGlowBackground';
import { useAlert } from '../context/AlertContext';

import { palette, alpha, GOLD_BORDER, GOLD_DIVIDER, TEXT_ON_PRIMARY } from '../theme/palette';
export default function PppoeProfilesScreen() {
  const insets = useSafeAreaInsets(); // jarak aman dari status bar Android
  const { isDark, colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { user } = useAuth();
  const navigation = useNavigation<any>();
  const { t } = useLanguage();
  const { showAlert } = useAlert();
  const [profiles, setProfiles] = useState<any[]>([]);
  const [pools, setPools] = useState<any[]>([]);
  const [filteredProfiles, setFilteredProfiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [editingProfile, setEditingProfile] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: '',
    price: '0',
    speedUp: '1024',
    speedDown: '2048',
    localAddress: '',
    remoteAddress: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchData = async () => {
    try {
      const [profilesRes, poolsRes] = await Promise.all([
        apiClient.get('/api/pppoe/profiles'),
        apiClient.get('/api/ip/pools')
      ]);

      // Parse Mikrotik style rate-limit
      const parsed = profilesRes.data.map((p: any) => {
        let down = 0, up = 0;
        if (p['rate-limit']) {
          const parts = p['rate-limit'].split('/');
          if (parts.length >= 1) up = parseSpeed(parts[0]);
          if (parts.length >= 2) down = parseSpeed(parts[1]);
        }
        return {
          ...p,
          speedUp: up.toString(),
          speedDown: down.toString(),
          localAddress: p['local-address'] || '',
          remoteAddress: p['remote-address'] || ''
        };
      });

      setProfiles(parsed);
      setFilteredProfiles(parsed);
      setPools(poolsRes.data || []);
    } catch (e) {
      console.error('Failed to fetch PPPoE profiles', e);
      showAlert({ title: t('common.error'), message: t('pppoe.fetchError'), type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const parseSpeed = (str: string) => {
    if (!str) return 0;
    str = str.toLowerCase();
    if (str.endsWith('m')) return parseFloat(str) * 1024;
    if (str.endsWith('k')) return parseFloat(str);
    return parseFloat(str);
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    const query = searchTerm.toLowerCase();
    const filtered = profiles.filter(p => 
      p.name.toLowerCase().includes(query)
    );
    setFilteredProfiles(filtered);
  }, [searchTerm, profiles]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const handleOpenModal = (profile: any = null) => {
    if (profile) {
      setEditingProfile(profile);
      setFormData({
        name: profile.name,
        price: (profile.price || 0).toString(),
        speedUp: profile.speedUp,
        speedDown: profile.speedDown,
        localAddress: profile.localAddress,
        remoteAddress: profile.remoteAddress,
      });
    } else {
      setEditingProfile(null);
      setFormData({
        name: '',
        price: '0',
        speedUp: '1024',
        speedDown: '2048',
        localAddress: '',
        remoteAddress: '',
      });
    }
    setModalVisible(true);
  };

  const handleSubmit = async () => {
    if (!formData.name) {
      showAlert({ title: t('common.error'), message: t('pppoe.nameRequired'), type: 'error' });
      return;
    }

    setIsSubmitting(true);
    try {
      const rateLimit = `${formData.speedUp}k/${formData.speedDown}k`;
      const body: any = {
        name: formData.name.replace(/\s+/g, '_'),
        price: parseInt(formData.price) || 0,
        rateLimit: rateLimit,
        localAddress: formData.localAddress,
        remoteAddress: formData.remoteAddress,
        comment: `price:${formData.price}`
      };

      if (editingProfile) {
        body.id = editingProfile['.id'];
        await apiClient.patch('/api/pppoe/profiles', body);
        showAlert({ title: t('common.success'), message: t('pppoe.profileUpdateSuccess'), type: 'success' });
      } else {
        await apiClient.post('/api/pppoe/profiles', body);
        showAlert({ title: t('common.success'), message: t('pppoe.profileAddSuccess'), type: 'success' });
      }
      setModalVisible(false);
      fetchData();
    } catch (e: any) {
      showAlert({ title: t('common.error'), message: e.response?.data?.error || t('pppoe.profileSaveError'), type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = (profile: any) => {
    showAlert({
      title: t('pppoe.deleteConfirmTitle'),
      message: t('pppoe.deleteConfirmMsg').replace('{name}', profile.name),
      type: 'error',
      confirmText: t('common.delete'),
      onConfirm: async () => {
        try {
          await apiClient.delete('/api/pppoe/profiles', { 
            params: { 
              id: profile['.id'],
              name: profile.name 
            } 
          });
          fetchData();
        } catch (e) {
          showAlert({ title: t('common.error'), message: t('pppoe.deleteError'), type: 'error' });
        }
      }
    });
  };

  const renderItem = ({ item }: { item: any }) => (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: GOLD_BORDER }]}>
      <View style={styles.cardHeader}>
        <View style={[styles.iconContainer, { backgroundColor: isDark ? alpha(palette.brand600, 0.18) : palette.neutral100 }]}>
          <Gauge size={22} color={colors.gold} />
        </View>
        <View style={styles.nameContainer}>
          <Text style={[styles.profileName, { color: colors.text }, { color: colors.text }]}>{item.name}</Text>
          <Text style={[styles.priceText, { color: colors.gold }, isDark && { color: colors.gold }]}>
            Rp {parseInt(item.price || 0).toLocaleString('id-ID')}
          </Text>
        </View>
        <View style={styles.actions}>
          <TouchableOpacity onPress={() => handleOpenModal(item)} style={[styles.actionBtn, { borderColor: colors.border, backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'transparent' }]}>
            <Edit size={16} color={colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleDelete(item)} style={[styles.actionBtn, styles.deleteBtn, isDark && { backgroundColor: alpha(palette.danger500, 0.14), borderColor: alpha(palette.danger500, 0.35) }]}>
            <Trash2 size={16} color={palette.danger500} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={[styles.cardBody, { borderTopColor: colors.border }]}>
        <View style={styles.speedSection}>
          <View style={styles.speedItem}>
            <View style={[styles.miniIcon, { backgroundColor: isDark ? alpha(palette.success500, 0.18) : palette.neutral50 }]}>
               <ArrowDownCircle size={14} color={palette.success500} />
            </View>
            <View>
               <Text style={[styles.speedLabel, { color: colors.gold }, { color: colors.textSecondary }]}>Download</Text>
               <Text style={[styles.speedValue, { color: colors.text }, { color: colors.text }]}>{item.speedDown} Kbps</Text>
            </View>
          </View>
          <View style={[styles.speedDivider, { backgroundColor: colors.border }]} />
          <View style={styles.speedItem}>
            <View style={[styles.miniIcon, { backgroundColor: isDark ? alpha(palette.brand500, 0.18) : palette.neutral100 }]}>
               <ArrowUpCircle size={14} color={colors.gold} />
            </View>
            <View>
               <Text style={[styles.speedLabel, { color: colors.gold }, { color: colors.textSecondary }]}>Upload</Text>
               <Text style={[styles.speedValue, { color: colors.text }, { color: colors.text }]}>{item.speedUp} Kbps</Text>
            </View>
          </View>
        </View>
        
        <View style={styles.poolSection}>
          <View style={styles.poolEntry}>
            <MapPin size={12} color={colors.gold} />
            <Text style={[styles.poolLabel, { color: colors.gold }, { color: colors.gold }]}>Local:</Text>
            <Text style={[styles.poolValue, { color: colors.gold }, { color: colors.textSecondary }]}>{item.localAddress || '-'}</Text>
          </View>
          <View style={styles.poolEntry}>
            <MapPin size={12} color={colors.gold} />
            <Text style={[styles.poolLabel, { color: colors.gold }, { color: colors.gold }]}>Remote:</Text>
            <Text style={[styles.poolValue, { color: colors.gold }, { color: colors.textSecondary }]}>{item.remoteAddress || '-'}</Text>
          </View>
        </View>
      </View>
    </View>
  );


  const handleApplyNotify = async () => {
    try {
      setLoading(true);
      const res = await apiClient.post('/api/pppoe/profiles/apply-notify');
      showAlert({
        title: 'Berhasil',
        message: `Script notifikasi PPPoE berhasil diterapkan ke ${res.data?.updated ?? 0} profil (owner: ${res.data?.owner || '-'}).`,
        type: 'success',
      });
    } catch (err: any) {
      showAlert({
        title: 'Gagal',
        message: err?.response?.data?.error || err.message || 'Gagal menerapkan script notifikasi',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <CyberGlowBackground style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }, { backgroundColor: colors.card, borderBottomColor: GOLD_DIVIDER }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.backButton, { borderColor: colors.border, backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'transparent' }]}>
          <ArrowLeft size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }, { color: colors.text, flex: 1, marginHorizontal: 12 }]} numberOfLines={1}>{t('pppoe.title')}</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity onPress={handleApplyNotify} style={[styles.addButton, { backgroundColor: palette.warning500, shadowColor: palette.warning500 }]}>
            <Bell size={20} color="#ffffff" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleOpenModal()} style={styles.addButton}>
            <Plus size={24} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </View>


      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.gold} />
        </View>
      ) : (
        <FlatList
          data={filteredProfiles}
          renderItem={renderItem}
          keyExtractor={(item) => item['.id'] || item.name}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Gauge size={64} color={palette.neutral300} />
              <Text style={[styles.emptyText, { color: colors.gold }, { color: colors.gold }]}>{t('pppoe.noProfiles')}</Text>
            </View>
          }
        />
      )}

      <Modal visible={modalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={() => { Keyboard.dismiss(); setModalVisible(false); }} />
          <View style={[styles.modalContent, { backgroundColor: isDark ? palette.neutral900 : '#ffffff', borderColor: isDark ? alpha(palette.brand500, 0.4) : GOLD_BORDER, borderWidth: 1 }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }, { color: colors.text }]}>
                {editingProfile ? t('pppoe.editProfileModal') || 'Edit Profile' : t('pppoe.addProfileModal') || 'Tambah Profile'}
              </Text>
              <TouchableOpacity onPress={() => { Keyboard.dismiss(); setModalVisible(false); }}>
                <CloseIcon size={24} color={colors.gold} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={[styles.label, { color: colors.gold }, { color: colors.text }]}>{t('pppoe.name')}</Text>
              <TextInput
                style={[styles.modalInput, { color: colors.text }, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: GOLD_BORDER, color: colors.text }]}
                value={formData.name}
                onChangeText={(text) => setFormData({...formData, name: text.replace(/\s+/g, '_')})}
                placeholder="Contoh: Paket_5Mbps"
              />

              <View style={styles.gridRow}>
                <View style={styles.gridCol}>
                  <Text style={[styles.label, { color: colors.gold }, { color: colors.text }]}>{t('pppoe.localAddress')}</Text>
                  <TextInput
                    style={[styles.modalInput, { color: colors.text }, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: GOLD_BORDER, color: colors.text }]}
                    value={formData.localAddress}
                    onChangeText={(text) => setFormData({...formData, localAddress: text})}
                    placeholder="Pool/IP"
                  />
                </View>
                <View style={styles.gridCol}>
                  <Text style={[styles.label, { color: colors.gold }, { color: colors.text }]}>{t('pppoe.remoteAddress')}</Text>
                  <TextInput
                    style={[styles.modalInput, { color: colors.text }, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: GOLD_BORDER, color: colors.text }]}
                    value={formData.remoteAddress}
                    onChangeText={(text) => setFormData({...formData, remoteAddress: text})}
                    placeholder="Pool/IP"
                  />
                </View>
              </View>

              <View style={styles.gridRow}>
                <View style={styles.gridCol}>
                  <Text style={[styles.label, { color: colors.gold }, { color: colors.text }]}>{t('pppoe.download')}</Text>
                  <TextInput
                    style={[styles.modalInput, { color: colors.text }, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: GOLD_BORDER, color: colors.text }]}
                    value={formData.speedDown}
                    onChangeText={(text) => setFormData({...formData, speedDown: text})}
                    keyboardType="numeric"
                  />
                </View>
                <View style={styles.gridCol}>
                  <Text style={[styles.label, { color: colors.gold }, { color: colors.text }]}>{t('pppoe.upload')}</Text>
                  <TextInput
                    style={[styles.modalInput, { color: colors.text }, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: GOLD_BORDER, color: colors.text }]}
                    value={formData.speedUp}
                    onChangeText={(text) => setFormData({...formData, speedUp: text})}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <Text style={[styles.label, { color: colors.gold }, { color: colors.text }]}>{t('pppoe.price')}</Text>
              <TextInput
                style={[styles.modalInput, { color: colors.text }, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: GOLD_BORDER, color: colors.text }]}
                // Tampilkan titik ribuan (50.000 vs 500.000); yang disimpan tetap angka saja
                value={formData.price ? Number(String(formData.price).replace(/\D/g, '')).toLocaleString('id-ID') : ''}
                onChangeText={(text) => setFormData({...formData, price: text.replace(/\D/g, '')})}
                keyboardType="numeric"
              />
              
              <View style={{ height: 40 }} />
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity 
                style={[styles.saveButton, isSubmitting && { opacity: 0.7 }]}
                onPress={handleSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Save size={20} color="#fff" />
                    <Text style={styles.saveButtonText}>{t('pppoe.saveBtn')}</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      {/* Pencarian di bawah: naik mengikuti keyboard */}
      <BottomSearchDock>
        <View style={[styles.searchBar, { backgroundColor: colors.card, borderColor: GOLD_BORDER }]}>
          <Search size={18} color={colors.gold} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }, { color: colors.text }]}
            placeholder={t('pppoe.searchPlaceholder')}
            value={searchTerm}
            onChangeText={setSearchTerm}
            placeholderTextColor={palette.neutral500}
          />
        </View>
      </BottomSearchDock>
    </CyberGlowBackground>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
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
    borderBottomColor: alpha(palette.brand400, 0.15),
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 6,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 6,
    backgroundColor: palette.brand600,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: palette.brand600,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: alpha(palette.brand400, 0.15),
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: alpha(palette.brand400, 0.15),
    paddingHorizontal: 16,
    borderRadius: 8,
    height: 48,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 15,
    color: colors.text,
    fontWeight: '500',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 20,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 6,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: alpha(palette.brand400, 0.15),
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
    alignItems: 'center',
    marginBottom: 16,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: palette.neutral100,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  nameContainer: {
    flex: 1,
  },
  profileName: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.3,
  },
  priceText: {
    fontSize: 14,
    color: colors.gold,
    fontWeight: '700',
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    width: 36,
    height: 36,
    borderRadius: 6,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: GOLD_BORDER,
  },
  deleteBtn: {
     backgroundColor: palette.neutral100,
     borderColor: GOLD_BORDER,
  },
  cardBody: {
    borderTopWidth: 1,
    borderTopColor: GOLD_DIVIDER,
    paddingTop: 16,
  },
  speedSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  speedItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  miniIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  speedLabel: {
    fontSize: 12,
    color: colors.gold,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  speedValue: {
    fontSize: 13,
    color: colors.text,
    fontWeight: '700',
  },
  speedDivider: {
    width: 1,
    height: 30,
    backgroundColor: palette.neutral200,
    marginHorizontal: 4,
  },
  poolSection: {
    gap: 8,
  },
  poolEntry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  poolLabel: {
    fontSize: 12,
    color: colors.gold,
    fontWeight: '600',
    width: 50,
  },
  poolValue: {
    fontSize: 12,
    color: colors.gold,
    fontWeight: '500',
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 100,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
    color: colors.gold,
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
    height: '85%',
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
    marginBottom: 32,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.5,
  },
  modalBody: {
    flex: 1,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.gold,
    marginBottom: 8,
    marginTop: 20,
  },
  modalInput: {
    backgroundColor: 'transparent',
    borderRadius: 8,
    paddingHorizontal: 16,
    height: 56,
    fontSize: 15,
    color: colors.text,
    borderWidth: 1,
    borderColor: alpha(palette.brand400, 0.15),
    fontWeight: '500',
  },
  gridRow: {
    flexDirection: 'row',
    gap: 16,
  },
  gridCol: {
    flex: 1,
  },
  modalFooter: {
    paddingTop: 16,
    paddingBottom: Platform.OS === 'ios' ? 20 : 0,
  },
  saveButton: {
    backgroundColor: palette.brand600,
    height: 60,
    borderRadius: 6,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    elevation: 4,
    shadowColor: palette.brand600,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
  },
  saveButtonText: {
    color: TEXT_ON_PRIMARY,
    fontSize: 16,
    fontWeight: '800',
  }
});
