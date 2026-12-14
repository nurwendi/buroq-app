import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  FlatList, 
  TouchableOpacity, 
  ActivityIndicator, 
  RefreshControl,
  TextInput,
  SafeAreaView,
  Platform,
  Alert,
  Modal,
  ScrollView,
  StatusBar,
  TouchableWithoutFeedback,
  KeyboardAvoidingView,
  Keyboard
} from 'react-native';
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
  ChevronDown,
  CheckCircle2
} from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useAlert } from '../context/AlertContext';
import GradientHeader from '../components/GradientHeader';
import { resolveUrl } from '../utils/url';
import { COLORS } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import CyberGlowBackground from '../components/CyberGlowBackground';

import { palette, alpha } from '../theme/palette';
export default function SystemUsersScreen() {
  const { isDark, colors } = useTheme();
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
    address: '',
    role: 'staff',
    radiusPool: '',
    prefix: '',
    agentNumber: '',
    isAgent: false,
    agentRate: '0',
    isTechnician: false,
    technicianRate: '0'
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [roleModalVisible, setRoleModalVisible] = useState(false);

  const fetchUsers = async () => {
    try {
      const response = await apiClient.get('/api/admin/users');
      // If superadmin, show everything. If admin, show everything except superadmin.
      const filtered = response.data.filter((u: any) => {
        if (currentUser?.role === 'superadmin') return true;
        if (currentUser?.role === 'admin') return u.role !== 'superadmin';
        return false;
      });
      setUsers(filtered);
      setFilteredUsers(filtered);
    } catch (e) {
      console.error('Failed to fetch system users', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    let result = users;
    
    // 1. Initial filter based on role permissions (if currentUser is loaded)
    if (currentUser) {
      result = users.filter((u: any) => {
        if (currentUser.role === 'superadmin') return true;
        if (currentUser.role === 'admin') return u.role !== 'superadmin';
        return false;
      });
    }

    // 2. Search filter
    if (searchQuery.trim() !== '') {
      const query = searchQuery.toLowerCase();
      result = result.filter(u => 
        (u.fullName && u.fullName.toLowerCase().includes(query)) || 
        u.username.toLowerCase().includes(query) ||
        (u.email && u.email.toLowerCase().includes(query)) ||
        (u.ownerName && u.ownerName.toLowerCase().includes(query))
      );
    }
    
    setFilteredUsers(result);
  }, [searchQuery, users, currentUser]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchUsers();
    setRefreshing(false);
  };

  const handleOpenModal = (user: any = null) => {
    if (user) {
      setEditingUser(user);
      setFormData({
        username: user.username,
        password: '', 
        fullName: user.fullName || '',
        phone: user.phone || '',
        address: user.address || '',
        role: user.role || 'staff',
        radiusPool: user.radiusPool || '',
        prefix: user.prefix || '',
        agentNumber: user.agentNumber || '',
        isAgent: user.isAgent || false,
        agentRate: (user.agentRate || 0).toString(),
        isTechnician: user.isTechnician || false,
        technicianRate: (user.technicianRate || 0).toString()
      });
    } else {
      setEditingUser(null);
      setFormData({
        username: '',
        password: '',
        fullName: '',
        phone: '',
        address: '',
        role: 'staff',
        radiusPool: '',
        prefix: currentUser?.prefix || '',
        agentNumber: '',
        isAgent: false,
        agentRate: '0',
        isTechnician: false,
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
      const body = {
        ...formData,
        agentRate: parseFloat(formData.agentRate) || 0,
        technicianRate: parseFloat(formData.technicianRate) || 0
      };

      if (editingUser) {
        if (!body.password) delete (body as any).password;
        await apiClient.put(`/api/admin/users/${editingUser.id}`, body);
        showAlert({ title: t('common.success'), message: t('users.userUpdateSuccess'), type: 'success' });
      } else {
        await apiClient.post('/api/admin/users', body);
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
      case 'superadmin': return COLORS.error;
      case 'admin': return COLORS.primary;
      case 'owner': return COLORS.primary;
      case 'manager': return palette.brand500; // Violet-500
      case 'staff': return COLORS.success;
      case 'agent': return COLORS.warning;
      case 'technician': return palette.brand600; // Indigo-500
      default: return COLORS.slate[500];
    }
  };


  const renderItem = ({ item }: { item: any }) => (
    <View style={[styles.userCard, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : palette.neutral100, borderRadius: 22 }]}>
      <View style={styles.userHeader}>
        <View style={[styles.avatarContainer, { backgroundColor: getRoleColor(item.role) + '20' }]}>
          <User size={24} color={getRoleColor(item.role)} />
        </View>
        <View style={styles.userInfo}>
          <Text style={[styles.userName, { color: colors.text }]}>{item.fullName || item.username}</Text>
          <Text style={styles.userUsername}>{item.username}</Text>
          {item.ownerName && (
            <Text style={styles.ownerText}>{t('systemUsers.roles.admin')}: {item.ownerName}</Text>
          )}
        </View>
        <View style={[styles.roleBadge, { backgroundColor: getRoleColor(item.role) + '15' }]}>
          <Text style={[styles.roleText, { color: getRoleColor(item.role) }]}>
            {item.role?.toUpperCase()}
          </Text>
        </View>
      </View>

      <View style={[styles.userFooter, { borderTopColor: isDark ? 'rgba(255,255,255,0.08)' : palette.neutral100 }]}>
        <View style={{ flex: 1 }}>
          {item.phone && (
            <View style={styles.contactItem}>
              <Phone size={14} color={colors.textSecondary} />
              <Text style={[styles.contactText, { color: colors.textSecondary }]}>{item.phone}</Text>
            </View>
          )}
          {item.address && (
            <View style={styles.contactItem}>
              <Text style={[styles.contactText, { marginLeft: 20, color: colors.textSecondary }]}>{item.address}</Text>
            </View>
          )}
          <View style={styles.roleCapabilities}>
            {item.isAgent && (
              <View style={[styles.capabilityBadge, { backgroundColor: isDark ? alpha(palette.warning500, 0.2) : palette.warning100 }]}>
                <Text style={{ fontSize: 12, color: isDark ? palette.warning300 : palette.warning800, fontWeight: '700' }}>{t('systemUsers.asAgent').toUpperCase()} ({item.agentRate || 0}%)</Text>
              </View>
            )}
            {item.isTechnician && (
              <View style={[styles.capabilityBadge, { backgroundColor: isDark ? alpha(palette.brand600, 0.22) : palette.brand100 }]}>
                <Text style={{ fontSize: 12, color: isDark ? palette.brand300 : palette.brand900, fontWeight: '700' }}>{t('systemUsers.asTechnician').toUpperCase()} ({item.technicianRate || 0}%)</Text>
              </View>
            )}
          </View>
        </View>

        {(currentUser?.role === 'superadmin' || currentUser?.role === 'admin') && item.role !== 'superadmin' && (
          <View style={styles.actions}>
            <TouchableOpacity onPress={() => handleOpenModal(item)} style={[styles.actionBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : COLORS.slate[50], borderColor: isDark ? 'rgba(255,255,255,0.12)' : COLORS.slate[100] }]}>
              <Edit size={18} color={colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleDelete(item.id)} style={[styles.actionBtn, { backgroundColor: isDark ? alpha(palette.danger500, 0.12) : COLORS.slate[50], borderColor: isDark ? alpha(palette.danger500, 0.3) : COLORS.slate[100] }]}>
              <Trash2 size={18} color={palette.danger500} />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );

  return (
    <CyberGlowBackground style={[styles.container, { backgroundColor: 'transparent' }]}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <GradientHeader 
        title={t('systemUsers.title')}
        role={currentUser?.role?.toUpperCase()}
        userAvatar={resolveUrl(currentUser?.avatar)}
        onBackPress={() => navigation.goBack()}
      />

      <View style={[styles.searchContainer, { backgroundColor: 'transparent' }]}>
        <View style={[styles.searchBar, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : COLORS.slate[50], borderColor: isDark ? 'rgba(255,255,255,0.12)' : COLORS.slate[100] }]}>
          <Search size={20} color={palette.brand400} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder={t('systemUsers.searchPlaceholder')}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor={palette.brand400}
          />
        </View>
        {(currentUser?.role === 'superadmin' || currentUser?.role === 'admin') && (
          <TouchableOpacity onPress={() => handleOpenModal()} style={styles.floatingAddBtn}>
            <Plus size={24} color={COLORS.white} />
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={palette.brand600} />
        </View>
      ) : (
        <FlatList
          data={filteredUsers}
          renderItem={renderItem}
          keyExtractor={(item) => item.id.toString()}
          initialNumToRender={12}
          maxToRenderPerBatch={15}
          windowSize={5}
          removeClippedSubviews={Platform.OS === 'android'}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Users size={64} color={palette.neutral300} />
              <Text style={styles.emptyText}>{t('users.noUsersFound')}</Text>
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
          <View style={[styles.modalContent, { backgroundColor: isDark ? palette.neutral900 : '#ffffff', borderColor: isDark ? alpha(palette.brand500, 0.4) : palette.neutral200, borderWidth: 1 }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {editingUser ? t('users.editUserModal') : t('users.addUserModal')}
              </Text>
              <TouchableOpacity onPress={() => { Keyboard.dismiss(); setModalVisible(false); }}>
                <CloseIcon size={24} color={palette.brand600} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={[styles.label, { color: colors.text }]}>{t('users.username')}</Text>
              <TextInput
                style={[styles.modalInput, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : palette.neutral200, color: colors.text }]}
                value={formData.username}
                onChangeText={(text) => setFormData({...formData, username: text})}
                autoCapitalize="none"
              />

              <Text style={[styles.label, { color: colors.text }]}>{editingUser ? t('users.passwordHint') : t('users.password')}</Text>
              <TextInput
                style={[styles.modalInput, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : palette.neutral200, color: colors.text }]}
                value={formData.password}
                onChangeText={(text) => setFormData({...formData, password: text})}
                secureTextEntry
              />

              <Text style={[styles.label, { color: colors.text }]}>{t('users.fullName')}</Text>
              <TextInput
                style={[styles.modalInput, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : palette.neutral200, color: colors.text }]}
                value={formData.fullName}
                onChangeText={(text) => setFormData({...formData, fullName: text})}
              />

              <Text style={[styles.label, { color: colors.text }]}>{t('users.phone')}</Text>
              <TextInput
                style={[styles.modalInput, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : palette.neutral200, color: colors.text }]}
                value={formData.phone}
                onChangeText={(text) => setFormData({...formData, phone: text})}
                keyboardType="phone-pad"
              />

              <Text style={[styles.label, { color: colors.text }]}>{t('users.address')}</Text>
              <TextInput
                style={[styles.modalInput, { height: 80, textAlignVertical: 'top', paddingTop: 12, backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : palette.neutral200, color: colors.text }]}
                value={formData.address}
                onChangeText={(text) => setFormData({...formData, address: text})}
                multiline
              />

              <View style={styles.row}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={[styles.label, { color: colors.text }]}>{t('users.prefix')}</Text>
                  <TextInput
                    style={[styles.modalInput, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : palette.neutral200, color: colors.text }]}
                    value={formData.prefix}
                    onChangeText={(text) => setFormData({...formData, prefix: text})}
                    placeholder="BUROQ-..."
                  />
                </View>
                <View style={{ flex: 1, marginLeft: 8 }}>
                  <Text style={[styles.label, { color: colors.text }]}>{t('users.agentId')}</Text>
                  <TextInput
                    style={[styles.modalInput, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : palette.neutral200, color: colors.text }]}
                    value={formData.agentNumber}
                    onChangeText={(text) => setFormData({...formData, agentNumber: text})}
                  />
                </View>
              </View>

              <Text style={[styles.label, { color: colors.text }]}>{t('users.poolRadius')}</Text>
              <TextInput
                style={[styles.modalInput, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : palette.neutral200, color: colors.text }]}
                value={formData.radiusPool}
                placeholder="P-Radius-..."
                onChangeText={(text) => setFormData({...formData, radiusPool: text})}
              />

              <Text style={[styles.label, { color: colors.text }]}>{t('systemUsers.systemRole')}</Text>
              <TouchableOpacity
                style={[styles.dropdownTrigger, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : COLORS.slate[50], borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : COLORS.slate[100] }]}
                onPress={() => setRoleModalVisible(true)}
              >
                <Text style={[styles.dropdownTriggerText, { color: colors.text }]}>
                  {formData.role === 'staff' ? "Staff (Agent/Technician)" : t(`systemUsers.roles.${formData.role}`)}
                </Text>
                <ChevronDown size={20} color={colors.textSecondary} />
              </TouchableOpacity>
              <Text style={[styles.roleHint, { color: colors.textSecondary }]}>{t('systemUsers.adminHint')}</Text>

              <View style={[styles.businessRoleContainer, { borderTopColor: isDark ? 'rgba(255,255,255,0.1)' : COLORS.slate[100] }]}>
                <Text style={[styles.businessRoleTitle, { color: colors.text }]}>{t('systemUsers.businessRole')}</Text>
                
                <TouchableOpacity 
                  style={styles.businessRoleOption} 
                  onPress={() => setFormData({...formData, isAgent: !formData.isAgent})}
                >
                  <View style={[styles.customCheckbox, { borderColor: isDark ? 'rgba(255,255,255,0.25)' : COLORS.slate[300] }, formData.isAgent && [styles.customCheckboxActive, { backgroundColor: colors.primary, borderColor: colors.primary }]]}>
                    {formData.isAgent && <CheckCircle2 size={16} color="#ffffff" />}
                  </View>
                  <Text style={[styles.businessRoleLabel, { color: colors.text }]}>{t('systemUsers.asAgent')}</Text>
                </TouchableOpacity>

                {formData.isAgent && (
                  <View style={styles.commissionInputWrapper}>
                    <Text style={[styles.labelSmall, { color: colors.textSecondary }]}>{t('users.agentRate')}</Text>
                    <TextInput
                      style={[styles.modalInputSmall, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : COLORS.slate[50], borderColor: isDark ? 'rgba(255,255,255,0.12)' : COLORS.slate[100], color: colors.text }]}
                      value={formData.agentRate}
                      onChangeText={(text) => setFormData({...formData, agentRate: text})}
                      keyboardType="numeric"
                      placeholder="0"
                      placeholderTextColor={palette.brand400}
                    />
                  </View>
                )}

                <TouchableOpacity 
                  style={styles.businessRoleOption} 
                  onPress={() => setFormData({...formData, isTechnician: !formData.isTechnician})}
                >
                  <View style={[styles.customCheckbox, { borderColor: isDark ? 'rgba(255,255,255,0.25)' : COLORS.slate[300] }, formData.isTechnician && [styles.customCheckboxActive, { backgroundColor: colors.primary, borderColor: colors.primary }]]}>
                    {formData.isTechnician && <CheckCircle2 size={16} color="#ffffff" />}
                  </View>
                  <Text style={[styles.businessRoleLabel, { color: colors.text }]}>{t('systemUsers.asTechnician')}</Text>
                </TouchableOpacity>

                {formData.isTechnician && (
                  <View style={styles.commissionInputWrapper}>
                    <Text style={[styles.labelSmall, { color: colors.textSecondary }]}>{t('users.technicianRate')}</Text>
                    <TextInput
                      style={[styles.modalInputSmall, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : COLORS.slate[50], borderColor: isDark ? 'rgba(255,255,255,0.12)' : COLORS.slate[100], color: colors.text }]}
                      value={formData.technicianRate}
                      onChangeText={(text) => setFormData({...formData, technicianRate: text})}
                      keyboardType="numeric"
                      placeholder="0"
                      placeholderTextColor={palette.brand400}
                    />
                  </View>
                )}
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
                    <Text style={styles.saveButtonText}>{t('systemUsers.save')}</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Role Selection Modal */}
      <Modal visible={roleModalVisible} transparent animationType="fade">
        <TouchableWithoutFeedback onPress={() => setRoleModalVisible(false)}>
          <View style={styles.roleModalOverlay}>
            <View style={[styles.roleSelectionBox, { backgroundColor: isDark ? palette.neutral900 : COLORS.white, borderWidth: 1, borderColor: isDark ? alpha(palette.brand500, 0.4) : COLORS.slate[100] }]}>
              <Text style={[styles.roleModalTitle, { color: colors.text }]}>{t('systemUsers.selectRole') || 'Select System Role'}</Text>
              {['admin', 'manager', 'staff', 'partner', 'viewer', 'technician'].filter(r => {
                if (currentUser?.role === 'superadmin') return true;
                if (currentUser?.role === 'admin') return r !== 'admin' && r !== 'superadmin';
                return false;
              }).map((r) => (
                <TouchableOpacity 
                   key={r} 
                   style={[styles.roleSelectItem, formData.role === r && { backgroundColor: isDark ? alpha(palette.brand500, 0.18) : palette.neutral100 }]}
                   onPress={() => {
                     setFormData({...formData, role: r});
                     setRoleModalVisible(false);
                   }}
                >
                  <Text style={[styles.roleSelectText, { color: colors.textSecondary }, formData.role === r && { color: colors.primary, fontWeight: '800' }]}>
                    {r === 'staff' ? "Staff (Agent/Technician)" : t(`systemUsers.roles.${r}`)}
                  </Text>
                  {formData.role === r && <CheckCircle2 size={18} color={colors.primary} />}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </CyberGlowBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.slate[50],
    paddingHorizontal: 16,
    borderRadius: 12,
    height: 52,
    borderWidth: 1.5,
    borderColor: COLORS.slate[100],
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 15,
    color: COLORS.slate[900],
    fontWeight: '600',
  },
  floatingAddBtn: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  row: {
    flexDirection: 'row',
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
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1.2,
    borderColor: COLORS.slate[100],
    ...Platform.select({
      ios: {
        shadowColor: COLORS.black,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.03,
        shadowRadius: 10,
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
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '800',
    color: palette.neutral900,
    letterSpacing: -0.3,
  },
  userUsername: {
    fontSize: 13,
    color: palette.brand400,
    marginTop: 2,
    fontWeight: '600',
  },
  ownerText: {
    fontSize: 12,
    color: COLORS.primary,
    marginTop: 4,
    fontWeight: '700',
  },
  roleBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  roleText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  userFooter: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: palette.neutral100,
    paddingTop: 16,
    gap: 16,
    alignItems: 'flex-end',
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  contactText: {
    fontSize: 12,
    color: COLORS.slate[500],
    fontWeight: '600',
  },
  roleCapabilities: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
    paddingLeft: 22,
  },
  capabilityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 120,
  },
  emptyText: {
    marginTop: 20,
    fontSize: 16,
    color: palette.brand400,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.slate[50],
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.slate[100],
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
    height: '92%',
    padding: 28,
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
    color: COLORS.slate[900],
    letterSpacing: -0.5,
  },
  modalBody: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.slate[400],
    marginBottom: 8,
    marginTop: 20,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginLeft: 4,
  },
  modalInput: {
    backgroundColor: COLORS.slate[50],
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 56,
    fontSize: 15,
    color: COLORS.slate[900],
    fontWeight: '600',
    borderWidth: 1.2,
    borderColor: COLORS.slate[100],
  },
  modalFooter: {
    marginTop: 24,
    paddingBottom: Platform.OS === 'ios' ? 20 : 10,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    height: 60,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    elevation: 4,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
  },
  saveButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  rolePickerContainer: {
    marginBottom: 12,
  },
  roleOption: {
    paddingHorizontal: 20,
    height: 48,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: palette.neutral100,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  roleOptionActive: {
    backgroundColor: palette.brand600,
    borderColor: palette.brand600,
  },
  roleOptionText: {
    fontSize: 14,
    color: palette.brand600,
    fontWeight: '700',
  },
  roleOptionTextActive: {
    color: '#ffffff',
  },
  roleHint: {
    fontSize: 12,
    color: palette.brand400,
    marginTop: 8,
    fontStyle: 'italic',
    marginLeft: 4,
  },
  businessRoleContainer: {
    marginTop: 32,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: COLORS.slate[100],
  },
  businessRoleTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.slate[900],
    marginBottom: 16,
  },
  businessRoleOption: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    padding: 4,
  },
  businessRoleLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.slate[700],
    marginLeft: 12,
  },
  customCheckbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.slate[300],
    justifyContent: 'center',
    alignItems: 'center',
  },
  customCheckboxActive: {
    backgroundColor: palette.brand600,
    borderColor: palette.brand600,
  },
  commissionInputWrapper: {
    marginLeft: 36,
    marginBottom: 20,
  },
  labelSmall: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.slate[400],
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  modalInputSmall: {
    backgroundColor: COLORS.slate[50],
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
    fontSize: 14,
    color: COLORS.slate[900],
    fontWeight: '700',
    borderWidth: 1.2,
    borderColor: COLORS.slate[100],
    width: 120,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.slate[50],
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 56,
    borderWidth: 1.2,
    borderColor: COLORS.slate[100],
  },
  dropdownTriggerText: {
    fontSize: 15,
    color: COLORS.slate[900],
    fontWeight: '600',
  },
  roleModalOverlay: {
    flex: 1,
    backgroundColor: alpha(palette.neutral900, 0.4),
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  roleSelectionBox: {
    width: '100%',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 24,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  roleModalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.slate[900],
    marginBottom: 20,
    textAlign: 'center',
  },
  roleSelectItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 4,
  },
  roleSelectItemActive: {
    backgroundColor: palette.neutral100,
  },
  roleSelectText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.slate[600],
  },
  roleSelectTextActive: {
    color: palette.brand600,
    fontWeight: '800',
  },
});
