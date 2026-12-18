import { goBackSafe } from '../utils/goBackSafe';
import React, { useMemo, useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Platform,
  Alert,
  SafeAreaView,
  ScrollView,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Linking,
} from 'react-native';
import TouchableOpacity from '../components/TouchableScale';
import {
  UserPlus,
  Edit,
  Trash2,
  Clock,
  CheckCircle,
  XCircle,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  User,
  MapPin,
  Phone,
  Shield,
  Layers,
  Info,
  AlertTriangle,
  ChevronRight,
  Navigation,
} from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import apiClient from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { useAlert } from '../context/AlertContext';
import { COLORS } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import CyberGlowBackground from '../components/CyberGlowBackground';
import GradientHeader from '../components/GradientHeader';

import { palette, alpha, GOLD_BORDER, GOLD_DIVIDER, TEXT_ON_PRIMARY } from '../theme/palette';
import ActivationShareModal, { ActivationInfo } from '../components/ActivationShareModal';
// ─── Interfaces ───────────────────────────────────────────────────────────────

interface Registration {
  id: string;
  type: 'register' | 'edit' | 'delete' | 'activation';
  username: string;        // PRIMARY KEY untuk backend (unique row key)
  targetUsername?: string; // username pelanggan yang dituju (untuk edit/delete)
  name?: string;
  address?: string;
  phone?: string;
  profile?: string;
  password?: string;
  service?: string;
  newValues?: string;      // JSON string
  agentId?: string;
  technicianId?: string;
  routerIds?: string;      // JSON string
  coordinates?: string;
  comment?: string;
  createdAt: string;
}

interface SystemUser {
  id: string;
  username: string;
  fullName?: string;
  isAgent: boolean;
  isTechnician: boolean;
  role?: string;
}

interface PppoeProfile {
  name: string;
  '.id'?: string;
}

interface ReviewFormData {
  username?: string;
  password?: string;
  profile?: string;
  service?: string;
  name?: string;
  address?: string;
  phone?: string;
  agentId?: string;
  technicianId?: string;
  coordinates?: string;
  comment?: string;
  routerIds?: string[];
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function PendingRegistrationsScreen() {
  const [activationShare, setActivationShare] = useState<ActivationInfo | null>(null);
  const { isDark, colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { t, language } = useLanguage();
  const navigation = useNavigation<any>();
  const { showAlert } = useAlert();

  // List state
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Supporting data
  const [systemUsers, setSystemUsers] = useState<SystemUser[]>([]);
  const [profiles, setProfiles] = useState<PppoeProfile[]>([]);

  // Review modal state
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedReg, setSelectedReg] = useState<Registration | null>(null);
  const [reviewForm, setReviewForm] = useState<ReviewFormData>({});
  const [submitting, setSubmitting] = useState(false);

  // Profile picker state (inside modal)
  const [showProfilePicker, setShowProfilePicker] = useState(false);

  // ─── Data Fetching ────────────────────────────────────────────────────────

  const fetchRegistrations = useCallback(async () => {
    try {
      const response = await apiClient.get('/api/registrations');
      setRegistrations(response.data);
    } catch (e) {
      console.error('Failed to fetch registrations', e);
      showAlert({ title: t('common.error'), message: t('registrations.fetchError'), type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchSystemUsers = useCallback(async () => {
    try {
      const res = await apiClient.get('/api/admin/users');
      setSystemUsers(res.data || []);
    } catch (e) {
      console.error('Failed to fetch system users', e);
    }
  }, []);

  const fetchProfiles = useCallback(async () => {
    try {
      const res = await apiClient.get('/api/pppoe/profiles');
      const data: PppoeProfile[] = (res.data || []).filter(
        (p: PppoeProfile) => p.name !== 'default' && p.name !== 'billing.default'
      );
      setProfiles(data);
    } catch (e) {
      console.error('Failed to fetch profiles', e);
    }
  }, []);

  useEffect(() => {
    fetchRegistrations();
    fetchSystemUsers();
    fetchProfiles();
  }, []);

  // Dibuka dari notifikasi: langsung buka formulir pendaftaran yang dimaksud
  const route = useRoute<any>();
  const openRegistration = route.params?.openRegistration;
  const openTs = route.params?.ts;
  useEffect(() => {
    if (!openRegistration || registrations.length === 0) return;
    const reg = registrations.find((r: any) => r.username === openRegistration || r.targetUsername === openRegistration);
    if (reg) handleReview(reg);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openRegistration, openTs, registrations]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchRegistrations(), fetchSystemUsers(), fetchProfiles()]);
    setRefreshing(false);
  };

  // ─── Review Modal Logic ───────────────────────────────────────────────────

  /**
   * Sama persis dengan handleReview() di web.
   * Isi form dari data registrasi, lalu buka modal.
   */
  const handleReview = (reg: Registration) => {
    setSelectedReg(reg);

    if (reg.type === 'edit' || reg.type === 'activation') {
      // Parse newValues JSON.
      // Aktivasi juga diperlakukan seperti edit (sama seperti versi web): username = username PPPoE asli
      // (targetUsername), BUKAN reg.username yang berisi ID internal pengajuan "act_<timestamp>_<username>".
      let values: any = {};
      try {
        values = typeof reg.newValues === 'string' ? JSON.parse(reg.newValues) : (reg.newValues || {});
      } catch { /* ignore */ }

      setReviewForm({
        username:     values.username     || reg.targetUsername || '',
        password:     values.password     || '',
        profile:      values.profile      || '',
        service:      values.service      || 'pppoe',
        name:         values.name         || reg.name        || '',
        address:      values.address      || reg.address     || '',
        phone:        values.phone        || reg.phone       || '',
        agentId:      values.agentId      || reg.agentId     || '',
        technicianId: values.technicianId || reg.technicianId || '',
        coordinates:  values.coordinates  || reg.coordinates || '',
        comment:      values.comment      || reg.comment     || '',
      });
    } else if (reg.type === 'delete') {
      // No form — just show warning
      setReviewForm({});
    } else {
      // register
      let routerIds: string[] = [];
      try {
        routerIds = reg.routerIds
          ? (typeof reg.routerIds === 'string' ? JSON.parse(reg.routerIds) : reg.routerIds)
          : [];
      } catch { /* ignore */ }

      setReviewForm({
        username:     reg.username     || '',
        password:     reg.password     || '',
        profile:      reg.profile      || '',
        service:      reg.service      || 'pppoe',
        name:         reg.name         || '',
        address:      reg.address      || '',
        phone:        reg.phone        || '',
        agentId:      reg.agentId      || '',
        technicianId: reg.technicianId || reg.agentId || '', // data lama mungkin hanya punya sales
        coordinates:  reg.coordinates  || '',
        comment:      reg.comment      || '',
        routerIds,
      });
    }

    setShowReviewModal(true);
  };

  /**
   * Sama persis dengan handleRegistrationAction() di web.
   * Selalu gunakan reg.username (bukan targetUsername) sebagai key untuk backend.
   */
  const handleRegistrationAction = async (action: 'approve' | 'reject') => {
    if (!selectedReg) return;

    const actionLabel = action === 'approve' ? t('registrations.approveVerb') : t('registrations.rejectVerb');
    const targetName = selectedReg.type === 'register'
      ? selectedReg.name
      : selectedReg.targetUsername;

    showAlert({
      title: t('common.confirm'),
      message: t('registrations.confirmAction', { action: actionLabel, name: targetName || '' }),
      type: action === 'approve' ? 'info' : 'warning',
      confirmText: action === 'approve' ? t('registrations.approveBtn') : t('registrations.rejectBtn'),
      onConfirm: async () => {
        setSubmitting(true);
        try {
          const body: any = {
            username: selectedReg.username,
            action,
          };

          if (action === 'approve') {
            body.updatedData = reviewForm;
          }

          const res = await apiClient.post('/api/registrations', body);

          if (res.data.success && res.data.activationCode) {
            // Pendaftaran disetujui: tampilkan kode aktivasi dengan pilihan kirim WhatsApp / salin
            setShowReviewModal(false);
            setSelectedReg(null);
            fetchRegistrations();
            setActivationShare({ name: res.data.name, customerId: res.data.customerId, code: res.data.activationCode, phone: res.data.phone, expiresText: res.data.expiresText });
          } else if (res.data.success) {
            showAlert({ 
              title: t('common.success'), 
              message: res.data.message || t('registrations.actionSuccess'), 
              type: 'success',
              onConfirm: () => {
                setShowReviewModal(false);
                setSelectedReg(null);
                fetchRegistrations();
              }
            });
          } else {
            showAlert({ title: t('common.error'), message: res.data.error || t('registrations.actionError'), type: 'error' });
          }
        } catch (err: any) {
          showAlert({ title: t('common.error'), message: err.response?.data?.error || t('registrations.actionError'), type: 'error' });
        } finally {
          setSubmitting(false);
        }
      }
    });
  };

  // ─── Helpers ─────────────────────────────────────────────────────────────

  const getAgentName = (agentId?: string) => {
    if (!agentId) return '-';
    const found = systemUsers.find(u => u.id === agentId);
    return found ? (found.fullName || found.username) : agentId;
  };

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID', { day: '2-digit', month: 'short', year: 'numeric' });

  // ─── Review Modal Render ─────────────────────────────────────────────────

  const renderReviewModal = () => {
    if (!selectedReg) return null;
    const isDelete = selectedReg.type === 'delete';
    const isEdit   = selectedReg.type === 'edit';

    return (
      <Modal visible={showReviewModal} animationType="slide" transparent>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[styles.modalContainer, { backgroundColor: isDark ? palette.neutral900 : '#ffffff', borderColor: isDark ? alpha(palette.brand500, 0.35) : GOLD_BORDER, borderWidth: 1 }]}>
            {/* Header */}
            <View style={[styles.modalHeader, { borderBottomColor: GOLD_DIVIDER }]}>
              <Text style={[styles.modalTitle, { color: colors.text }, { color: colors.text }]}>
                {isDelete ? t('registrations.reviewDelete') :
                 isEdit   ? t('registrations.reviewEdit') :
                            t('registrations.reviewRegister')}
              </Text>
              <TouchableOpacity onPress={() => setShowReviewModal(false)}>
                <XCircle size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>

              {/* ── DELETE: hanya warning ── */}
              {isDelete ? (
                <View style={[styles.deleteWarningBox, isDark && { backgroundColor: alpha(palette.danger500, 0.14), borderColor: alpha(palette.danger500, 0.35) }]}>
                  <AlertTriangle size={32} color={palette.danger500} />
                  <Text style={[styles.deleteWarningTitle, isDark && { color: palette.danger400 }]}>{t('registrations.confirmDeleteTitle')}</Text>
                  <Text style={[styles.deleteWarningBody, isDark && { color: palette.danger200 }]}>
                    {t('registrations.confirmDeleteBody', { name: selectedReg.targetUsername || '' })}
                  </Text>
                </View>
              ) : (
                <>
                  {/* ── PPPoE Account ── */}
                  <View style={[styles.formSection, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : palette.neutral50, borderColor: GOLD_BORDER }]}>
                    <View style={styles.formSectionHeader}>
                      <Shield size={16} color={colors.gold} />
                      <Text style={[styles.formSectionTitle, { color: colors.textSecondary }, { color: colors.text }]}>{t('registrations.pppoeAccount')}</Text>
                    </View>

                    <View style={styles.fieldRow}>
                      <View style={styles.fieldHalf}>
                        <Text style={[styles.fieldLabel, { color: colors.textSecondary }, { color: colors.textSecondary }]}>Username</Text>
                        <TextInput
                          style={[styles.input, { color: colors.text }, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#ffffff', borderColor: GOLD_BORDER, color: colors.text }]}
                          value={reviewForm.username}
                          onChangeText={v => setReviewForm(f => ({ ...f, username: v }))}
                          autoCapitalize="none"
                        />
                      </View>
                      <View style={styles.fieldHalf}>
                        <Text style={[styles.fieldLabel, { color: colors.textSecondary }, { color: colors.textSecondary }]}>Password</Text>
                        <TextInput
                          style={[styles.input, { color: colors.text }, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#ffffff', borderColor: GOLD_BORDER, color: colors.text }]}
                          value={reviewForm.password}
                          onChangeText={v => setReviewForm(f => ({ ...f, password: v }))}
                          autoCapitalize="none"
                        />
                      </View>
                    </View>

                    <View style={styles.fieldRow}>
                      <View style={styles.fieldHalf}>
                        <Text style={[styles.fieldLabel, { color: colors.textSecondary }, { color: colors.textSecondary }]}>{t('registrations.profilePackage')}</Text>
                        <TouchableOpacity
                          style={[styles.pickerButton, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#ffffff', borderColor: GOLD_BORDER }]}
                          onPress={() => setShowProfilePicker(!showProfilePicker)}
                        >
                          <Text style={[styles.pickerButtonText, { color: colors.text }, { color: colors.text }, !reviewForm.profile && { color: colors.textSecondary }]}>
                            {reviewForm.profile || t('registrations.selectProfile')}
                          </Text>
                          <ChevronDown size={16} color={colors.textSecondary} />
                        </TouchableOpacity>
                        {showProfilePicker && (
                          <View style={[styles.pickerDropdown, { backgroundColor: isDark ? palette.neutral900 : '#ffffff', borderColor: GOLD_BORDER }]}>
                            {profiles.map(p => (
                              <TouchableOpacity
                                key={p.name}
                                style={[
                                  styles.pickerItem,
                                  { borderBottomColor: GOLD_DIVIDER },
                                  reviewForm.profile === p.name && { backgroundColor: isDark ? alpha(palette.brand500, 0.18) : palette.neutral100 }
                                ]}
                                onPress={() => {
                                  setReviewForm(f => ({ ...f, profile: p.name }));
                                  setShowProfilePicker(false);
                                }}
                              >
                                <Text style={[styles.pickerItemText, { color: colors.text }, { color: colors.text }, reviewForm.profile === p.name && { color: colors.gold, fontWeight: '800' }]}>
                                  {p.name}
                                </Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                        )}
                      </View>
                      <View style={styles.fieldHalf}>
                        <Text style={[styles.fieldLabel, { color: colors.textSecondary }, { color: colors.textSecondary }]}>Service</Text>
                        <View style={styles.serviceRow}>
                          {['pppoe', 'any', 'hotspot', 'l2tp'].map(s => (
                            <TouchableOpacity
                              key={s}
                              style={[
                                styles.serviceChip,
                                { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#ffffff', borderColor: GOLD_BORDER },
                                reviewForm.service === s && [styles.serviceChipActive, { backgroundColor: colors.primary, borderColor: colors.primary }]
                              ]}
                              onPress={() => setReviewForm(f => ({ ...f, service: s }))}
                            >
                              <Text style={[styles.serviceChipText, { color: colors.textSecondary }, { color: colors.textSecondary }, reviewForm.service === s && styles.serviceChipTextActive]}>
                                {s}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      </View>
                    </View>
                  </View>

                  {/* ── Customer Info ── */}
                  <View style={[styles.formSection, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : palette.neutral50, borderColor: GOLD_BORDER }]}>
                    <View style={styles.formSectionHeader}>
                      <User size={16} color={colors.gold} />
                      <Text style={[styles.formSectionTitle, { color: colors.textSecondary }, { color: colors.text }]}>{t('registrations.customerInfo')}</Text>
                    </View>

                    <View style={styles.fieldRow}>
                      <View style={styles.fieldHalf}>
                        <Text style={[styles.fieldLabel, { color: colors.textSecondary }, { color: colors.textSecondary }]}>{t('users.fullName')}</Text>
                        <TextInput
                          style={[styles.input, { color: colors.text }, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#ffffff', borderColor: GOLD_BORDER, color: colors.text }]}
                          value={reviewForm.name}
                          onChangeText={v => setReviewForm(f => ({ ...f, name: v }))}
                        />
                      </View>
                      <View style={styles.fieldHalf}>
                        <Text style={[styles.fieldLabel, { color: colors.textSecondary }, { color: colors.textSecondary }]}>{t('users.phone')}</Text>
                        <TextInput
                          style={[styles.input, { color: colors.text }, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#ffffff', borderColor: GOLD_BORDER, color: colors.text }]}
                          value={reviewForm.phone}
                          onChangeText={v => setReviewForm(f => ({ ...f, phone: v }))}
                          keyboardType="phone-pad"
                        />
                      </View>
                    </View>

                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }, { color: colors.textSecondary }]}>{t('users.address')}</Text>
                    <TextInput
                      style={[styles.input, { color: colors.text }, styles.inputMultiline, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#ffffff', borderColor: GOLD_BORDER, color: colors.text }]}
                      value={reviewForm.address}
                      onChangeText={v => setReviewForm(f => ({ ...f, address: v }))}
                      multiline
                      numberOfLines={2}
                    />

                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }, { color: colors.textSecondary }]}>{t('users.coordinates')}</Text>
                    <TextInput
                      style={[styles.input, { color: colors.text }, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#ffffff', borderColor: GOLD_BORDER, color: colors.text }]}
                      value={reviewForm.coordinates}
                      onChangeText={v => setReviewForm(f => ({ ...f, coordinates: v }))}
                      placeholder="-6.1234, 106.1234"
                      placeholderTextColor={palette.neutral500}
                    />
                    {/^\s*-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?\s*$/.test(reviewForm.coordinates || '') && (
                      <TouchableOpacity
                        onPress={() => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent((reviewForm.coordinates || '').replace(/\s/g, ''))}`).catch(() => {})}
                        style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: 8, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 6, borderWidth: 1, borderColor: GOLD_BORDER }}
                      >
                        <Navigation size={16} color={colors.gold} />
                        <Text style={{ color: colors.gold, fontWeight: '700' }}>Buka di Google Maps</Text>
                      </TouchableOpacity>
                    )}

                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }, { color: colors.textSecondary }]}>{t('users.comment')}</Text>
                    <TextInput
                      style={[styles.input, { color: colors.text }, styles.inputMultiline, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#ffffff', borderColor: GOLD_BORDER, color: colors.text }]}
                      value={reviewForm.comment}
                      onChangeText={v => setReviewForm(f => ({ ...f, comment: v }))}
                      multiline
                      numberOfLines={2}
                    />
                  </View>

                  {/* ── Registration Info ── */}
                  <View style={[styles.formSection, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : palette.neutral50, borderColor: GOLD_BORDER }]}>
                    <View style={styles.formSectionHeader}>
                      <Layers size={16} color={colors.gold} />
                      <Text style={[styles.formSectionTitle, { color: colors.textSecondary }, { color: colors.text }]}>{t('registrations.registrationInfo')}</Text>
                    </View>

                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }, { color: colors.textSecondary }]}>Teknisi penanggung jawab</Text>
                    <View style={[styles.dropdownWrapper, { backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : '#ffffff', borderColor: GOLD_BORDER }]}>
                      {systemUsers.filter(u => u.isTechnician || u.isAgent || ['technician', 'staff', 'agent'].includes(u.role || '')).map(u => (
                        <TouchableOpacity
                          key={u.id}
                          style={[
                            styles.assignRow,
                            { borderBottomColor: GOLD_DIVIDER },
                            reviewForm.technicianId === u.id && { backgroundColor: isDark ? alpha(palette.brand500, 0.16) : palette.neutral100 }
                          ]}
                          onPress={() => setReviewForm(f => { const id = f.technicianId === u.id ? '' : u.id; return { ...f, technicianId: id, agentId: id }; })}
                        >
                          <View style={[styles.assignRadio, { borderColor: isDark ? palette.brand600 : GOLD_BORDER }, reviewForm.technicianId === u.id && [styles.assignRadioActive, { backgroundColor: colors.primary, borderColor: colors.primary }]]} />
                          <Text style={[styles.assignLabel, { color: colors.text }, { color: colors.text }]}>{u.fullName || u.username}</Text>
                        </TouchableOpacity>
                      ))}
                      {systemUsers.filter(u => u.isTechnician || u.isAgent || ['technician', 'staff', 'agent'].includes(u.role || '')).length === 0 && (
                        <Text style={[styles.emptyAgents, { color: colors.textMuted }, { color: colors.textSecondary }]}>{t('registrations.noTechs')}</Text>
                      )}
                    </View>
                  </View>
                </>
              )}
            </ScrollView>

            {/* Footer Actions */}
            <View style={[styles.modalFooter, { backgroundColor: isDark ? palette.neutral900 : '#ffffff', borderTopColor: GOLD_DIVIDER }]}>
              <TouchableOpacity
                style={styles.btnCancel}
                onPress={() => setShowReviewModal(false)}
                disabled={submitting}
              >
                <Text style={[styles.btnCancelText, { color: colors.textSecondary }, { color: colors.textSecondary }]}>{t('common.cancel')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.btnReject, { backgroundColor: isDark ? alpha(palette.danger500, 0.12) : '#ffffff', borderColor: isDark ? alpha(palette.danger500, 0.35) : GOLD_BORDER }, submitting && { opacity: 0.5 }]}
                onPress={() => handleRegistrationAction('reject')}
                disabled={submitting}
              >
                {submitting ? <ActivityIndicator size="small" color={palette.danger500} /> : <XCircle size={18} color={palette.danger500} />}
                <Text style={[styles.btnRejectText, isDark && { color: palette.danger400 }]}>{t('registrations.rejectBtn')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[isDelete ? styles.btnApproveRed : styles.btnApprove, submitting && { opacity: 0.5 }]}
                onPress={() => handleRegistrationAction('approve')}
                disabled={submitting}
              >
                {submitting ? <ActivityIndicator size="small" color="#fff" /> : <CheckCircle size={18} color="#fff" />}
                <Text style={styles.btnApproveText}>
                  {isDelete ? t('registrations.deleteNowBtn') : t('registrations.approveBtn')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    );
  };

  // ─── List Item Render ─────────────────────────────────────────────────────

  const renderItem = ({ item }: { item: Registration }) => {
    const isExpanded = expandedId === item.id;
    const isEdit     = item.type === 'edit';
    const isDelete   = item.type === 'delete';

    const displayName = item.type === 'register' ? item.name : item.targetUsername;
    const displayUser = item.type === 'register' ? item.username : item.targetUsername;

    let parsedNewValues: Record<string, any> = {};
    if (isEdit && item.newValues) {
      try { parsedNewValues = JSON.parse(item.newValues); } catch { /* ignore */ }
    }

    return (
      <View style={[styles.card, { backgroundColor: isDark ? alpha(palette.neutral900, 0.75) : '#ffffff', borderColor: GOLD_BORDER }, isEdit && styles.cardEdit, isDelete && styles.cardDelete]}>
        {/* Card Header */}
        <View style={styles.cardHeader}>
          <View style={[
            styles.typeBadge,
            isEdit
              ? { backgroundColor: isDark ? alpha(palette.warning500, 0.18) : palette.warning100 }
              : isDelete
              ? { backgroundColor: isDark ? alpha(palette.danger500, 0.18) : palette.neutral100 }
              : { backgroundColor: isDark ? alpha(palette.success500, 0.18) : palette.neutral50 },
          ]}>
            {item.type === 'register' ? <UserPlus size={13} color={colors.successText} /> :
             isEdit ? <Edit size={13} color={colors.warningText} /> :
             <Trash2 size={13} color={colors.dangerText} />}
            <Text style={[
              styles.typeText,
              isEdit ? { color: colors.warningText } : isDelete ? { color: colors.dangerText } : { color: colors.successText }
            ]}>
              {item.type === 'register' ? t('registrations.badgeRegister') : isEdit ? t('registrations.badgeEdit') : t('registrations.badgeDelete')}
            </Text>
          </View>
          <Text style={[styles.dateText, { color: colors.textMuted }, { color: colors.textSecondary }]}>{formatDate(item.createdAt)}</Text>
        </View>

        {/* Main Info */}
        <View style={styles.mainInfo}>
          <Text style={[styles.titleText, { color: colors.text }, { color: colors.text }]}>{displayName || displayUser}</Text>
          {displayName && displayUser && displayName !== displayUser && (
            <Text style={[styles.subtitleText, { color: colors.textSecondary }, { color: colors.textSecondary }]}>{displayUser}</Text>
          )}
          {(item.technicianId || item.agentId) && (
            <Text style={[styles.agentText, { color: colors.textMuted }, { color: colors.textSecondary }]}>Teknisi: {getAgentName(item.technicianId || item.agentId)}</Text>
          )}
        </View>

        {/* Expand Toggle */}
        <TouchableOpacity
          style={styles.expandToggle}
          onPress={() => setExpandedId(isExpanded ? null : item.id)}
        >
          <Text style={[styles.expandText, { color: colors.textMuted }, { color: colors.textSecondary }]}>{isExpanded ? t('registrations.hideDetail') : t('registrations.showDetail')}</Text>
          {isExpanded ? <ChevronUp size={16} color={colors.textSecondary} /> : <ChevronDown size={16} color={colors.textSecondary} />}
        </TouchableOpacity>

        {/* Expanded Detail */}
        {isExpanded && (
          <View style={[styles.detailsArea, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : palette.neutral50, borderColor: GOLD_BORDER, borderWidth: 1 }]}>
            {item.type === 'register' && (
              <>
                {item.profile && <View style={styles.detailRow}><Layers size={13} color={colors.textSecondary} /><Text style={[styles.detailLabel, { color: colors.textMuted }, { color: colors.textSecondary }]}>Profile:</Text><Text style={[styles.detailValue, { color: colors.textSecondary }, { color: colors.text }]}>{item.profile}</Text></View>}
                {item.address && <View style={styles.detailRow}><MapPin size={13} color={colors.textSecondary} /><Text style={[styles.detailLabel, { color: colors.textMuted }, { color: colors.textSecondary }]}>Alamat:</Text><Text style={[styles.detailValue, { color: colors.textSecondary }, { color: colors.text }]}>{item.address}</Text></View>}
                {item.phone && <View style={styles.detailRow}><Phone size={13} color={colors.textSecondary} /><Text style={[styles.detailLabel, { color: colors.textMuted }, { color: colors.textSecondary }]}>No. HP:</Text><Text style={[styles.detailValue, { color: colors.textSecondary }, { color: colors.text }]}>{item.phone}</Text></View>}
              </>
            )}
            {isEdit && Object.keys(parsedNewValues).length > 0 && (
              <View style={styles.changesContainer}>
                <Text style={[styles.changesHeader, { color: colors.textMuted }, { color: colors.textSecondary }]}>Perubahan Data:</Text>
                {Object.entries(parsedNewValues).map(([key, val]) => {
                  if (!val) return null;
                  const labelMap: Record<string, string> = {
                    username: 'Username PPPoE', name: 'Nama Pelanggan', profile: 'Paket/Profile',
                    password: 'Password', address: 'Alamat', phone: 'No. HP', service: 'Service',
                  };
                  return (
                    <View key={key} style={styles.changeItem}>
                      <View style={styles.changeDot} />
                      <Text style={[styles.changeKey, { color: colors.textSecondary }, { color: colors.textSecondary }]}>{labelMap[key] || key}:</Text>
                      <Text style={[styles.changeVal, { color: colors.text }, { color: colors.text }]}>{String(val)}</Text>
                    </View>
                  );
                })}
              </View>
            )}
            {isDelete && (
              <View style={[styles.deleteWarnInline, isDark && { backgroundColor: alpha(palette.danger500, 0.15) }]}>
                <Info size={14} color={colors.dangerText} />
                <Text style={[styles.deleteWarnText, isDark && { color: palette.danger200 }]}>{t('registrations.confirmDeleteBody', { name: displayUser || '' })}</Text>
              </View>
            )}
          </View>
        )}

        {/* Footer Actions */}
        <View style={styles.cardFooter}>
          <TouchableOpacity
            style={[styles.btn, styles.btnCardReject, { backgroundColor: isDark ? alpha(palette.danger500, 0.12) : '#ffffff', borderColor: isDark ? alpha(palette.danger500, 0.35) : GOLD_BORDER }]}
            onPress={() => {
              // Quick reject langsung tanpa modal (sama dengan web: Tolak dari list)
              showAlert({
                title: t('registrations.rejectBtn'),
                message: t('registrations.confirmAction', { action: t('registrations.rejectVerb'), name: displayName || displayUser || '' }),
                type: 'warning',
                confirmText: t('registrations.rejectBtn'),
                onConfirm: async () => {
                  try {
                    const res = await apiClient.post('/api/registrations', {
                      username: item.username,
                      action: 'reject',
                    });
                    if (res.data.success) {
                      showAlert({ title: t('common.success'), message: res.data.message || t('registrations.actionSuccess'), type: 'success' });
                      fetchRegistrations();
                    } else {
                      showAlert({ title: t('common.error'), message: res.data.error || t('registrations.actionError'), type: 'error' });
                    }
                  } catch (err: any) {
                    showAlert({ title: t('common.error'), message: err.response?.data?.error || t('registrations.actionError'), type: 'error' });
                  }
                }
              });
            }}
          >
            <XCircle size={16} color={palette.danger600} />
            <Text style={styles.btnTextReject}>{t('registrations.rejectBtn')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.btn, styles.btnCardReview]}
            onPress={() => handleReview(item)}
          >
            <Edit size={16} color="#ffffff" />
            <Text style={styles.btnTextReview}>{t('registrations.reviewBtn')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // ─── Main Render ─────────────────────────────────────────────────────────

  return (
    <CyberGlowBackground style={styles.container}>
      <GradientHeader
        title={t('registrations.title')}
        onBackPress={() => goBackSafe(navigation, { name: 'Home', params: { screen: 'DashboardTab' } })}
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }, { color: colors.textSecondary }]}>{t('common.loading')}</Text>
        </View>
      ) : (
        <FlatList
          data={registrations}
          renderItem={renderItem}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Clock size={64} color={colors.textSecondary} />
              <Text style={[styles.emptySubtitle, { color: colors.textMuted }, { color: colors.textSecondary }]}>{t('registrations.empty')}</Text>
            </View>
          }
        />
      )}

      {renderReviewModal()}
      <ActivationShareModal data={activationShare} onClose={() => setActivationShare(null)} />
    </CyberGlowBackground>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const createStyles = (colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, fontSize: 14, color: colors.textSecondary, fontWeight: '600' },
  listContent: { padding: 16, paddingBottom: 40 },

  // Card
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 6,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.06, shadowRadius: 8 },
      android: { elevation: 3 },
    }),
  },
  cardEdit:   { borderLeftWidth: 5, borderLeftColor: palette.warning500 },
  cardDelete: { borderLeftWidth: 5, borderLeftColor: palette.danger500 },

  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  typeBadge:  { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  badgeRegister: { backgroundColor: palette.neutral50 },
  badgeEdit:     { backgroundColor: palette.warning100 },
  badgeDelete:   { backgroundColor: palette.neutral100 },
  typeText: { fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },
  dateText: { fontSize: 12, color: colors.textMuted, fontWeight: '600' },

  mainInfo:    { marginBottom: 10 },
  titleText:   { fontSize: 17, fontWeight: '800', color: colors.text, letterSpacing: -0.3 },
  subtitleText:{ fontSize: 13, color: colors.textSecondary, fontWeight: '600', marginTop: 1 },
  agentText:   { fontSize: 12, color: colors.textMuted, marginTop: 3, fontWeight: '500' },

  expandToggle: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 10 },
  expandText:   { fontSize: 12, color: colors.textMuted, fontWeight: '700' },

  detailsArea:  { backgroundColor: palette.neutral50, borderRadius: 6, padding: 14, marginBottom: 14 },
  detailRow:    { flexDirection: 'row', alignItems: 'center', marginBottom: 7, gap: 7 },
  detailLabel:  { fontSize: 12, color: colors.textMuted, fontWeight: '600', width: 62 },
  detailValue:  { fontSize: 12, color: colors.textSecondary, fontWeight: '700', flex: 1 },

  changesContainer: { gap: 7 },
  changesHeader:    { fontSize: 12, fontWeight: '800', color: colors.textMuted, textTransform: 'uppercase', marginBottom: 3 },
  changeItem:       { flexDirection: 'row', alignItems: 'center', gap: 7 },
  changeDot:        { width: 6, height: 6, borderRadius: 3, backgroundColor: palette.warning500 },
  changeKey:        { fontSize: 12, color: colors.textSecondary, fontWeight: '600', width: 110 },
  changeVal:        { fontSize: 12, color: colors.text, fontWeight: '800', flex: 1 },

  deleteWarnInline: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: palette.neutral100, padding: 10, borderRadius: 6 },
  deleteWarnText:   { fontSize: 12, color: palette.danger800, fontWeight: '600', flex: 1 },

  cardFooter: { flexDirection: 'row', gap: 10, marginTop: 2 },
  btn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, height: 44, borderRadius: 6, borderWidth: 1,
  },
  btnCardReject: { backgroundColor: '#ffffff', borderColor: GOLD_BORDER },
  btnCardReview: { backgroundColor: palette.brand600, borderColor: palette.brand600 },
  btnTextReject: { fontSize: 13, fontWeight: '800', color: palette.danger600 },
  btnTextReview: { fontSize: 13, fontWeight: '800', color: TEXT_ON_PRIMARY },

  // Empty
  emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingTop: 100 },
  emptyTitle:     { fontSize: 22, fontWeight: '800', color: colors.text, marginTop: 20, letterSpacing: -0.8 },
  emptySubtitle:  { fontSize: 13, color: colors.textMuted, textAlign: 'center', marginTop: 8, paddingHorizontal: 40, lineHeight: 20, fontWeight: '500' },

  // ── Review Modal ──────────────────────────────────────────────────────────

  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContainer: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '92%',
    paddingTop: 8,
  },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 16,
    borderBottomWidth: 1, borderBottomColor: GOLD_DIVIDER,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: colors.text },

  formSection: {
    marginHorizontal: 16, marginTop: 16,
    backgroundColor: palette.neutral50, borderRadius: 8,
    padding: 16, borderWidth: 1, borderColor: GOLD_BORDER,
  },
  formSectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  formSectionTitle:  { fontSize: 13, fontWeight: '800', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },

  fieldRow:  { flexDirection: 'row', gap: 10, marginBottom: 10 },
  fieldHalf: { flex: 1 },
  fieldLabel:{ fontSize: 12, fontWeight: '600', color: colors.textSecondary, marginBottom: 4, textTransform: 'uppercase' },

  input: {
    backgroundColor: '#ffffff', borderWidth: 1, borderColor: GOLD_BORDER,
    borderRadius: 6, paddingHorizontal: 12, paddingVertical: 8,
    fontSize: 14, color: colors.text, fontWeight: '600',
  },
  inputMultiline: { height: 60, textAlignVertical: 'top', paddingTop: 8 },

  pickerButton: {
    backgroundColor: '#ffffff', borderWidth: 1, borderColor: GOLD_BORDER,
    borderRadius: 6, paddingHorizontal: 12, paddingVertical: 10,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  pickerButtonText: { fontSize: 13, fontWeight: '600', color: colors.text, flex: 1 },
  pickerDropdown: {
    backgroundColor: '#fff', borderWidth: 1, borderColor: GOLD_BORDER,
    borderRadius: 6, marginTop: 2, maxHeight: 180,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8 },
      android: { elevation: 4 },
    }),
  },
  pickerItem:       { paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: GOLD_DIVIDER },
  pickerItemActive: { backgroundColor: palette.neutral100 },
  pickerItemText:   { fontSize: 13, fontWeight: '600', color: colors.text },

  serviceRow:        { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 2 },
  serviceChip:       { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, borderWidth: 1, borderColor: GOLD_BORDER, backgroundColor: '#fff' },
  serviceChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  serviceChipText:       { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  serviceChipTextActive: { color: TEXT_ON_PRIMARY },

  dropdownWrapper: { backgroundColor: '#fff', borderRadius: 6, borderWidth: 1, borderColor: GOLD_BORDER, overflow: 'hidden' },
  assignRow:       { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: GOLD_DIVIDER },
  assignRowActive: { backgroundColor: palette.neutral100 },
  assignRadio:       { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: GOLD_BORDER },
  assignRadioActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  assignLabel:     { fontSize: 13, fontWeight: '600', color: colors.text },
  emptyAgents:     { fontSize: 12, color: colors.textMuted, padding: 12, textAlign: 'center' },

  deleteWarningBox: {
    margin: 16, backgroundColor: palette.neutral100, borderRadius: 8,
    padding: 24, alignItems: 'center', borderWidth: 2, borderColor: palette.danger200,
  },
  deleteWarningTitle: { fontSize: 18, fontWeight: '800', color: palette.danger600, marginTop: 12, marginBottom: 10 },
  deleteWarningBody:  { fontSize: 14, color: palette.danger900, textAlign: 'center', lineHeight: 22, fontWeight: '500' },

  modalFooter: {
    flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingVertical: 16,
    borderTopWidth: 1, borderTopColor: GOLD_DIVIDER,
    backgroundColor: '#fff',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: -2 }, shadowOpacity: 0.05, shadowRadius: 6 },
      android: { elevation: 4 },
    }),
  },
  btnCancel:      { paddingHorizontal: 16, height: 48, justifyContent: 'center', alignItems: 'center', borderRadius: 6 },
  btnCancelText:  { fontSize: 14, fontWeight: '700', color: colors.textSecondary },
  btnReject:      { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 48, borderRadius: 6, borderWidth: 1, borderColor: GOLD_BORDER, backgroundColor: '#fff' },
  btnRejectText:  { fontSize: 14, fontWeight: '800', color: palette.danger600 },
  btnApprove:     { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 48, borderRadius: 6, backgroundColor: palette.brand600 },
  btnApproveRed:  { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 48, borderRadius: 6, backgroundColor: palette.danger600 },
  btnApproveText: { fontSize: 14, fontWeight: '800', color: TEXT_ON_PRIMARY },
});
