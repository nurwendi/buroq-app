import { goBackSafe } from '../utils/goBackSafe';
import Modal from '../components/SafeModal';
import { roleLabel } from '../utils/roleLabel';
import React, { useMemo, useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, FlatList, TextInput, Platform, StatusBar, KeyboardAvoidingView } from 'react-native';
import TouchableOpacity from '../components/TouchableScale';
import { 
  Plus, 
  Server, 
  Edit2, 
  Shield,
  X as CloseIcon,
  Save
} from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import apiClient from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { resolveUrl } from '../utils/url';
import GradientHeader from '../components/GradientHeader';
import { COLORS } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import CyberGlowBackground from '../components/CyberGlowBackground';

import { palette, alpha, GOLD_BORDER, GOLD_DIVIDER } from '../theme/palette';
import { useAlert } from '../context/AlertContext';
export default function NasManagementScreen() {
  const { showAlert } = useAlert();
  const { isDark, colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<any>();
  const { t } = useLanguage();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [nasList, setNasList] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    id: null,
    nasname: '',
    shortname: '',
    secret: '',
    description: ''
  });

  useEffect(() => {
    fetchNas();
  }, []);

  const fetchNas = async () => {
    try {
      const response = await apiClient.get('/api/radius/nas');
      setNasList(response.data);
    } catch (error) {
      console.error('Failed to fetch NAS:', error);
      showAlert({ title: t('common.error'), message: t('nas.fetchError'), type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!form.nasname || !form.secret) {
      showAlert({ title: t('common.error'), message: t('nas.validationError'), type: 'error' });
      return;
    }
    setSaving(true);
    try {
      await apiClient.post('/api/radius/nas', form);
      fetchNas();
      setModalVisible(false);
      resetForm();
    } catch (error) {
      console.error('Failed to save NAS:', error);
      showAlert({ title: t('common.error'), message: t('nas.saveError'), type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setForm({
      id: null,
      nasname: '',
      shortname: '',
      secret: '',
      description: ''
    });
  };

  const renderNasItem = ({ item }: any) => (
    <View style={[styles.nasCard, { backgroundColor: colors.card, borderColor: GOLD_BORDER, borderRadius: 8 }]}>
      <View style={styles.nasHeader}>
        <View style={[styles.nasIconContainer, { backgroundColor: isDark ? alpha(palette.brand500, 0.16) : COLORS.primaryLight, borderColor: isDark ? alpha(palette.brand500, 0.3) : palette.brand100 }]}>
          <Server size={20} color={colors.gold} />
        </View>
        <View style={styles.nasInfo}>
          <Text style={[styles.nasName, { color: colors.text }, { color: colors.text }]}>{item.nasname}</Text>
          <Text style={[styles.nasShortname, { color: colors.textMuted }, { color: colors.textSecondary }]}>{item.shortname || '-'}</Text>
        </View>
        <View style={styles.nasActions}>
          <TouchableOpacity 
            onPress={() => { setForm(item); setModalVisible(true); }} 
            style={[styles.actionButton, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : COLORS.slate[50], borderColor: GOLD_BORDER }]}
          >
            <Edit2 size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>
      <View style={[styles.nasFooter, { borderTopColor: GOLD_DIVIDER }]}>
        <View style={[styles.secretBadge, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : COLORS.slate[50], borderColor: GOLD_BORDER }]}>
          <Shield size={12} color={colors.gold} style={{ marginRight: 4 }} />
          <Text style={[styles.secretText, { color: colors.textSecondary }, { color: colors.textSecondary }]}>{item.secret}</Text>
        </View>
        <Text style={[styles.nasDescription, { color: colors.textMuted }, { color: colors.textSecondary }]} numberOfLines={1}>{item.description || t('nas.noDesc')}</Text>
      </View>
    </View>
  );

  return (
    <CyberGlowBackground style={[styles.container, { backgroundColor: 'transparent' }]}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <GradientHeader 
        title={t('nas.title')}
        subtitle={nasList.length > 0 ? `${nasList.length} ${t('nas.countSuffix') || 'Routers'}` : t('nas.subtitle')}
        role={roleLabel(user?.role, true)}
        userAvatar={resolveUrl(user?.avatar)}
        onBackPress={() => goBackSafe(navigation, { name: 'Home', params: { screen: 'DashboardTab' } })}
        rightElement={
          <TouchableOpacity 
            onPress={() => { resetForm(); setModalVisible(true); }} 
            style={[styles.headerAddBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : COLORS.primaryLight, borderColor: isDark ? GOLD_BORDER : palette.brand100 }]}
          >
            <Plus size={24} color={isDark ? '#ffffff' : COLORS.primary} />
          </TouchableOpacity>
        }
      />

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={nasList}
          keyExtractor={(item: any) => item.id?.toString()}
          renderItem={renderNasItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Server size={48} color={COLORS.slate[300]} />
              <Text style={[styles.emptyText, { color: colors.textMuted }, { color: colors.textMuted }]}>{t('nas.emptyList')}</Text>
            </View>
          }
        />
      )}

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
            style={[styles.modalContent, { backgroundColor: isDark ? palette.neutral900 : '#ffffff', borderColor: isDark ? alpha(palette.brand500, 0.4) : GOLD_BORDER, borderWidth: 1 }]}
          >
            <View style={styles.modalTopHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }, { color: colors.text }]}>
                {form.id ? t('nas.editTitle') : t('nas.addTitle')}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <CloseIcon size={24} color={COLORS.slate[400]} />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.formContent} showsVerticalScrollIndicator={false}>
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.textMuted }, { color: colors.textSecondary }]}>{t('nas.ipAddress')}</Text>
                <TextInput
                  style={[styles.input, { color: colors.text }, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : COLORS.slate[50], borderColor: GOLD_BORDER, color: colors.text }]}
                  value={form.nasname}
                  onChangeText={(text) => setForm({ ...form, nasname: text })}
                  placeholder="192.168.88.1"
                  placeholderTextColor={palette.neutral500}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.textMuted }, { color: colors.textSecondary }]}>{t('nas.secret')}</Text>
                <TextInput
                  style={[styles.input, { color: colors.text }, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : COLORS.slate[50], borderColor: GOLD_BORDER, color: colors.text }]}
                  value={form.secret}
                  onChangeText={(text) => setForm({ ...form, secret: text })}
                  placeholder="radius-secret"
                  placeholderTextColor={palette.neutral500}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.textMuted }, { color: colors.textSecondary }]}>{t('nas.shortname')}</Text>
                <TextInput
                  style={[styles.input, { color: colors.text }, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : COLORS.slate[50], borderColor: GOLD_BORDER, color: colors.text }]}
                  value={form.shortname}
                  onChangeText={(text) => setForm({ ...form, shortname: text })}
                  placeholder="mikrotik-pusat"
                  placeholderTextColor={palette.neutral500}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.textMuted }, { color: colors.textSecondary }]}>{t('nas.description')}</Text>
                <TextInput
                  style={[styles.input, { color: colors.text }, styles.textArea, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : COLORS.slate[50], borderColor: GOLD_BORDER, color: colors.text }]}
                  value={form.description}
                  onChangeText={(text) => setForm({ ...form, description: text })}
                  placeholder="Keterangan router..."
                  placeholderTextColor={palette.neutral500}
                  multiline
                />
              </View>
              <View style={{ height: 20 }} />
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity 
                onPress={handleSave} 
                disabled={saving}
                style={[styles.saveBtnFull, saving && { opacity: 0.7 }]}
              >
                {saving ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <>
                    <Save size={20} color={COLORS.white} />
                    <Text style={styles.saveBtnText}>{t('nas.saveBtn')}</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </CyberGlowBackground>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  headerAddBtn: {
    width: 44,
    height: 44,
    borderRadius: 6,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: palette.brand100,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 24,
    paddingBottom: 40,
  },
  nasCard: {
    backgroundColor: COLORS.white,
    borderRadius: 32,
    padding: 24,
    marginBottom: 20,
    borderWidth: 1.5,
    borderColor: GOLD_BORDER,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.04,
        shadowRadius: 16,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  nasHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  nasIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    borderWidth: 1,
    borderColor: palette.brand100,
  },
  nasInfo: {
    flex: 1,
  },
  nasName: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.3,
  },
  nasShortname: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '700',
    marginTop: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  nasActions: {
    flexDirection: 'row',
  },
  actionButton: {
    width: 38,
    height: 38,
    borderRadius: 6,
    backgroundColor: COLORS.slate[50],
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: GOLD_BORDER,
  },
  nasFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1.5,
    borderTopColor: GOLD_DIVIDER,
  },
  secretBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.slate[50],
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginRight: 12,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
  },
  secretText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textSecondary,
    letterSpacing: 0.5,
  },
  nasDescription: {
    flex: 1,
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '600',
  },
  emptyContainer: {
    paddingTop: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    marginTop: 20,
    fontSize: 15,
    color: colors.textMuted,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: alpha(palette.neutral900, 0.4),
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    padding: 28,
    paddingTop: 32,
    maxHeight: '92%',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
      },
      android: {
        elevation: 20,
      },
    }),
  },
  modalTopHeader: {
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
  formContent: {
    marginBottom: 24,
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textMuted,
    marginBottom: 10,
    marginLeft: 4,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  input: {
    backgroundColor: COLORS.slate[50],
    borderRadius: 8,
    paddingHorizontal: 16,
    height: 56,
    fontSize: 15,
    color: colors.text,
    fontWeight: '700',
    borderWidth: 1.5,
    borderColor: GOLD_BORDER,
  },
  textArea: {
    height: 100,
    paddingTop: 16,
    textAlignVertical: 'top',
  },
  modalFooter: {
    paddingBottom: Platform.OS === 'ios' ? 20 : 10,
  },
  saveBtnFull: {
    backgroundColor: COLORS.primary,
    height: 64,
    borderRadius: 6,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 15,
    elevation: 8,
  },
  saveBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
