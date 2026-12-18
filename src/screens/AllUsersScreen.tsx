import BottomSearchDock from '../components/BottomSearchDock';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import React, { useMemo, useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  SafeAreaView,
  Platform,
  Alert,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
  Keyboard,
} from 'react-native';
import TouchableOpacity from '../components/TouchableScale';
import { 
  Users, 
  Search, 
  User, 
  Plus,
  Mail,
  Phone,
  ArrowLeft,
  Trash2,
  Edit,
  Save,
  X as CloseIcon,
  Shield,
  ShieldAlert,
  ChevronRight,
  PlusCircle,
  AlertCircle,
  Lock,
  Hash
} from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import CyberGlowBackground from '../components/CyberGlowBackground';
import { useAlert } from '../context/AlertContext';
import { resolveUrl } from '../utils/url';
import { Image } from 'react-native';

import { palette, alpha, GOLD_BORDER, GOLD_DIVIDER, TEXT_ON_PRIMARY } from '../theme/palette';
export default function AllUsersScreen() {
  const insets = useSafeAreaInsets(); // jarak aman dari status bar Android
  const { isDark, colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { user: currentUser } = useAuth();
  const navigation = useNavigation<any>();
  const { t } = useLanguage();
  const { showAlert } = useAlert();
  const [users, setUsers] = useState<any[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    fullName: '',
    phone: '',
    role: 'technician',
    radiusPool: '',
    prefix: '',
    agentNumber: '',
    agentRate: '0',
    technicianRate: '0'
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const roles = ['admin', 'technician', 'manager', 'editor'];
  const normalizeRole = (r?: string) => (['staff', 'agent', 'partner'].includes(r || '') ? 'technician' : (r || 'technician'));
  const roleDisplayLabel = (r?: string) => {
    const norm = normalizeRole(r);
    if (norm === 'technician') return 'TEKNISI';
    if (norm === 'admin') return 'ADMIN';
    if (norm === 'manager') return 'MANAGER';
    if (norm === 'editor') return 'EDITOR';
    return norm.toUpperCase();
  };

  const fetchUsers = async () => {
    try {
      const response = await apiClient.get('/api/admin/users');
      // No filtering for All Users
      setUsers(response.data);
      setFilteredUsers(response.data);
    } catch (e) {
      console.error('Failed to fetch users', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredUsers(users);
    } else {
      const query = searchQuery.toLowerCase();
      const filtered = users.filter(u => 
        (u.fullName && u.fullName.toLowerCase().includes(query)) || 
        u.username.toLowerCase().includes(query) ||
        (u.email && u.email.toLowerCase().includes(query)) ||
        (u.role && u.role.toLowerCase().includes(query))
      );
      setFilteredUsers(filtered);
    }
  }, [searchQuery, users]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchUsers();
    setRefreshing(false);
  };

  const handleOpenModal = (user: any = null) => {
    if (user) {
      const rateStr = String(user.technicianRate ?? user.agentRate ?? 0);
      setEditingUser(user);
      setFormData({
        username: user.username,
        password: '',
        fullName: user.fullName || '',
        phone: user.phone || '',
        role: normalizeRole(user.role),
        radiusPool: user.radiusPool || '',
        prefix: user.prefix || '',
        agentNumber: user.agentNumber || '',
        agentRate: rateStr,
        technicianRate: rateStr
      });
    } else {
      setEditingUser(null);
      setFormData({
        username: '',
        password: '',
        fullName: '',
        phone: '',
        role: 'technician',
        radiusPool: '',
        prefix: '',
        agentNumber: '',
        agentRate: '0',
        technicianRate: '0'
      });
    }
    setModalVisible(true);
  };

  const handleSubmit = async () => {
    if (!formData.username || (!editingUser && !formData.password)) {
      showAlert({ title: t('common.error'), message: t('users.requiredFields'), type: 'error' });
      return;
    }

    setIsSubmitting(true);
    try {
      const parsedRate = parseFloat(formData.technicianRate) || 0;
      const isTech = formData.role === 'technician';
      const payloadBase: any = {
        ...formData,
        agentRate: isTech ? parsedRate : 0,
        technicianRate: isTech ? parsedRate : 0,
        isAgent: isTech,
        isTechnician: isTech,
      };
      if (editingUser) {
        if (!payloadBase.password) delete payloadBase.password;
        await apiClient.put(`/api/admin/users/${editingUser.id}`, payloadBase);
        showAlert({ title: t('common.success'), message: t('users.userUpdateSuccess'), type: 'success' });
      } else {
        await apiClient.post('/api/admin/users', payloadBase);
        showAlert({ title: t('common.success'), message: t('users.userAddSuccess'), type: 'success' });
      }
      setModalVisible(false);
      fetchUsers();
    } catch (e: any) {
      showAlert({ title: t('common.error'), message: e.response?.data?.error || t('users.userSaveError'), type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = (id: string) => {
    showAlert({
      title: t('users.deleteConfirmTitle'),
      message: t('users.deleteConfirmMsg'),
      type: 'error',
      confirmText: t('users.deleteBtn'),
      onConfirm: async () => {
        try {
          await apiClient.delete(`/api/admin/users/${id}`);
          fetchUsers();
        } catch (e) {
          showAlert({ title: t('common.error'), message: t('users.userDeleteError'), type: 'error' });
        }
      }
    });
  };

  const getRoleColor = (role: string) => {
    switch (role?.toLowerCase()) {
      case 'superadmin': return palette.danger500;
      case 'admin': return palette.brand500;
      case 'manager': return palette.brand600;
      case 'editor': return palette.accent500;
      case 'staff': return palette.success500;
      case 'agent': return palette.warning500;
      case 'technician': return palette.brand500;
      case 'viewer': return palette.brand600;
      default: return palette.brand400;
    }
  };

  const renderItem = ({ item }: { item: any }) => (
    <View style={[styles.userCard, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: GOLD_BORDER, borderRadius: 8 }]}>
      <View style={styles.userHeader}>
        <View style={[styles.avatarContainer, { backgroundColor: getRoleColor(item.role) + '10' }]}>
          {item.avatar ? (
            <Image 
              source={{ uri: resolveUrl(item.avatar) }} 
              style={styles.avatarImage} 
            />
          ) : (
            <User size={24} color={getRoleColor(item.role)} />
          )}
        </View>
        <View style={styles.userInfo}>
          <View style={styles.nameRow}>
            <Text style={[styles.userName, { color: colors.text }, { color: colors.text }]} numberOfLines={1}>{item.fullName || item.username}</Text>
            <View style={[styles.roleBadge, { backgroundColor: getRoleColor(item.role) + '15' }]}>
              <Text style={[styles.roleText, { color: getRoleColor(item.role) }]}>
                {roleDisplayLabel(item.role)}
              </Text>
            </View>
          </View>
          <Text style={[styles.userUsername, { color: colors.gold }, { color: colors.gold }]}>{item.username}</Text>
          {item.ownerName && (
            <Text style={[styles.ownerText, { color: colors.gold }, { color: colors.gold }]}>Admin: {item.ownerName}</Text>
          )}
        </View>
      </View>

      <View style={[styles.cardInfoGrid, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : palette.neutral50, borderColor: GOLD_BORDER, borderWidth: 1 }]}>
        <View style={styles.infoRow}>
          <Shield size={14} color={colors.gold} />
          <Text style={[styles.infoLabel, { color: colors.gold }, { color: colors.gold }]}>{t('users.prefix')}:</Text>
          <Text style={[styles.infoValue, { color: colors.gold }, { color: colors.text }]}>{item.prefix || '-'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Phone size={14} color={colors.gold} />
          <Text style={[styles.infoLabel, { color: colors.gold }, { color: colors.gold }]}>{t('users.phone')}:</Text>
          <Text style={[styles.infoValue, { color: colors.gold }, { color: colors.text }]}>{item.phone || '-'}</Text>
        </View>
        {item.agentNumber && (
          <View style={styles.infoRow}>
            <Hash size={14} color={colors.gold} />
            <Text style={[styles.infoLabel, { color: colors.gold }, { color: colors.gold }]}>{t('users.agentId')}:</Text>
            <Text style={[styles.infoValue, { color: colors.gold }, { color: colors.text }]}>{item.agentNumber}</Text>
          </View>
        )}
      </View>

      {(currentUser?.role === 'superadmin' || currentUser?.role === 'admin') && item.role !== 'superadmin' && (
        <View style={[styles.cardFooter, { borderTopColor: GOLD_DIVIDER }]}>
          <TouchableOpacity onPress={() => handleOpenModal(item)} style={[styles.actionBtn, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: GOLD_BORDER }]}>
            <Edit size={16} color={colors.textSecondary} />
            <Text style={[styles.actionBtnText, { color: colors.gold }, { color: colors.text }]}>{t('common.edit') || 'Edit'}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleDelete(item.id)} style={[styles.actionBtn, styles.deleteBtn, isDark && { backgroundColor: alpha(palette.danger500, 0.14), borderColor: alpha(palette.danger500, 0.35) }]}>
            <Trash2 size={16} color={palette.danger500} />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  return (
    <CyberGlowBackground style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }, { backgroundColor: isDark ? alpha(palette.neutral900, 0.8) : '#ffffff', borderBottomColor: GOLD_DIVIDER }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.backButton, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : palette.neutral50, borderColor: GOLD_BORDER }]}>
          <ArrowLeft size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }, { color: colors.text }]}>{t('users.allSystemUsers')}</Text>
        {(currentUser?.role === 'superadmin' || currentUser?.role === 'admin') ? (
          <TouchableOpacity onPress={() => handleOpenModal()} style={styles.addButton}>
            <Plus size={24} color="#ffffff" />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>


      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.gold} />
        </View>
      ) : (
        <FlatList
          data={filteredUsers}
          renderItem={renderItem}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Users size={64} color={palette.neutral300} />
              <Text style={[styles.emptyText, { color: colors.gold }, { color: colors.gold }]}>{t('users.noUsersFound')}</Text>
            </View>
          }
          initialNumToRender={15}
          maxToRenderPerBatch={20}
          windowSize={5}
          removeClippedSubviews={true}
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
                {editingUser ? t('users.editUserModal') : t('users.addUserModal')}
              </Text>
              <TouchableOpacity onPress={() => { Keyboard.dismiss(); setModalVisible(false); }}>
                <CloseIcon size={24} color={colors.gold} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={[styles.label, { color: colors.gold }, { color: colors.text }]}>{t('users.username')}</Text>
              <TextInput
                style={[styles.modalInput, { color: colors.text }, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: GOLD_BORDER, color: colors.text }]}
                value={formData.username}
                onChangeText={(text) => setFormData({...formData, username: text})}
                autoCapitalize="none"
              />

              <Text style={[styles.label, { color: colors.gold }, { color: colors.text }]}>{editingUser ? t('users.passwordHint') : t('users.password')}</Text>
              <TextInput
                style={[styles.modalInput, { color: colors.text }, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: GOLD_BORDER, color: colors.text }]}
                value={formData.password}
                onChangeText={(text) => setFormData({...formData, password: text})}
                secureTextEntry
              />

              <Text style={[styles.label, { color: colors.gold }, { color: colors.text }]}>{t('users.fullName')}</Text>
              <TextInput
                style={[styles.modalInput, { color: colors.text }, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: GOLD_BORDER, color: colors.text }]}
                value={formData.fullName}
                onChangeText={(text) => setFormData({...formData, fullName: text})}
              />

              <View style={styles.row}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={[styles.label, { color: colors.gold }, { color: colors.text }]}>{t('users.phone')}</Text>
                  <TextInput
                    style={[styles.modalInput, { color: colors.text }, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: GOLD_BORDER, color: colors.text }]}
                    value={formData.phone}
                    onChangeText={(text) => setFormData({...formData, phone: text})}
                    keyboardType="phone-pad"
                  />
                </View>
                <View style={{ flex: 1, marginLeft: 8 }}>
                  <Text style={[styles.label, { color: colors.gold }, { color: colors.text }]}>{t('users.prefix')}</Text>
                  <TextInput
                    style={[styles.modalInput, { color: colors.text }, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: GOLD_BORDER, color: colors.text }]}
                    value={formData.prefix}
                    onChangeText={(text) => setFormData({...formData, prefix: text})}
                    placeholder="BUROQ-..."
                  />
                </View>
              </View>

              <View style={styles.row}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={[styles.label, { color: colors.gold }, { color: colors.text }]}>{t('users.agentId')}</Text>
                  <TextInput
                    style={[styles.modalInput, { color: colors.text }, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: GOLD_BORDER, color: colors.text }]}
                    value={formData.agentNumber}
                    onChangeText={(text) => setFormData({...formData, agentNumber: text})}
                    placeholder="Otomatis (01001)"
                    placeholderTextColor={palette.neutral500}
                  />
                </View>
                {formData.role === 'technician' ? (
                  <View style={{ flex: 1, marginLeft: 8 }}>
                    <Text style={[styles.label, { color: colors.gold }, { color: colors.text }]}>{t('users.technicianRate')}</Text>
                    <TextInput
                      style={[styles.modalInput, { color: colors.text }, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: GOLD_BORDER, color: colors.text }]}
                      value={formData.technicianRate}
                      onChangeText={(text) => setFormData({...formData, technicianRate: text, agentRate: text})}
                      keyboardType="numeric"
                    />
                  </View>
                ) : (
                  <View style={{ flex: 1, marginLeft: 8 }} />
                )}
              </View>

              <Text style={[styles.label, { color: colors.gold }, { color: colors.text }]}>{t('users.poolRadius')}</Text>
              <TextInput
                style={[styles.modalInput, { color: colors.text }, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: GOLD_BORDER, color: colors.text }]}
                value={formData.radiusPool}
                placeholder="P-Radius-..."
                onChangeText={(text) => setFormData({...formData, radiusPool: text})}
              />

              <Text style={[styles.label, { color: colors.gold }, { color: colors.text }]}>{t('users.role')}</Text>
              <View style={styles.roleGrid}>
                {roles.map((r) => (
                  <TouchableOpacity 
                    key={r}
                    style={[
                      styles.roleChip,
                      { borderColor: GOLD_BORDER, backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'transparent' },
                      formData.role === r && [styles.roleChipActive, { backgroundColor: colors.primary, borderColor: colors.primary }]
                    ]}
                    onPress={() => setFormData({...formData, role: r})}
                  >
                    <Text style={[styles.roleChipText, { color: colors.gold }, { color: colors.textSecondary }, formData.role === r && styles.roleChipTextActive]}>
                      {roleDisplayLabel(r)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              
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
                    <Text style={styles.saveButtonText}>{t('users.saveChanges')}</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      {/* Pencarian di bawah: naik mengikuti keyboard */}
      <BottomSearchDock>
        <View style={[styles.searchBar, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: GOLD_BORDER }]}>
          <Search size={20} color={colors.gold} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }, { color: colors.text }]}
            placeholder={t('users.searchUsersPlaceholder')}
            value={searchQuery}
            onChangeText={setSearchQuery}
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
    borderBottomColor: GOLD_DIVIDER,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 6,
    backgroundColor: palette.neutral50,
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
    borderBottomColor: GOLD_DIVIDER,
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
  userCard: {
    backgroundColor: '#ffffff',
    borderRadius: 6,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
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
  userHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarContainer: {
    width: 52,
    height: 52,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  userInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  userName: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.3,
    maxWidth: '65%',
  },
  userUsername: {
    fontSize: 13,
    color: colors.gold,
    marginTop: 2,
    fontWeight: '500',
  },
  ownerText: {
    fontSize: 12,
    color: colors.gold,
    marginTop: 4,
    fontWeight: '700',
  },
  roleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  roleText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  cardInfoGrid: {
    backgroundColor: palette.neutral50,
    borderRadius: 8,
    padding: 12,
    gap: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoLabel: {
    fontSize: 12,
    color: colors.gold,
    fontWeight: '600',
    width: 50,
  },
  infoValue: {
    fontSize: 12,
    color: colors.gold,
    fontWeight: '600',
  },
  cardFooter: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: GOLD_DIVIDER,
    marginTop: 16,
    paddingTop: 16,
    justifyContent: 'flex-end',
    gap: 8,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    height: 40,
    borderRadius: 6,
    backgroundColor: palette.neutral50,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.gold,
  },
  deleteBtn: {
    backgroundColor: palette.neutral100,
    borderColor: GOLD_BORDER,
    width: 40,
    justifyContent: 'center',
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
  row: {
    flexDirection: 'row',
    gap: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.gold,
    marginBottom: 8,
    marginTop: 20,
  },
  modalInput: {
    backgroundColor: palette.neutral50,
    borderRadius: 8,
    paddingHorizontal: 16,
    height: 56,
    fontSize: 15,
    color: colors.text,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    fontWeight: '500',
  },
  roleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 8,
  },
  roleChip: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    alignItems: 'center',
    flex: 1,
    minWidth: '30%',
  },
  roleChipActive: {
    backgroundColor: palette.brand600,
    borderColor: palette.brand600,
  },
  roleChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.gold,
  },
  roleChipTextActive: {
    color: TEXT_ON_PRIMARY,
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
