import BottomSearchDock from '../components/BottomSearchDock';
import { goBackSafe } from '../utils/goBackSafe';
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
  Modal,
  ScrollView,
  StatusBar,
  Keyboard,
  KeyboardAvoidingView,
} from 'react-native';
import TouchableOpacity from '../components/TouchableScale';
import { 
  ArrowLeft, 
  Plus, 
  Search, 
  MessageSquare, 
  AlertCircle, 
  CheckCircle, 
  Clock, 
  X,
  HelpCircle,
  Shield
} from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import apiClient from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import GradientHeader from '../components/GradientHeader';
import { COLORS } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import CyberGlowBackground from '../components/CyberGlowBackground';

import { palette, alpha, GOLD_BORDER, GOLD_DIVIDER, TEXT_ON_PRIMARY } from '../theme/palette';
import { useAlert } from '../context/AlertContext';
export default function TicketScreen({ embedded = false }: { embedded?: boolean } = {}) {
  const { showAlert } = useAlert();
  const { isDark, colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<any>();
  const { t, language } = useLanguage();
  const { user } = useAuth();
  
  const [tickets, setTickets] = useState<any[]>([]);
  const [filteredTickets, setFilteredTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Create Ticket Modal State
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [newTicket, setNewTicket] = useState({
    title: '',
    category: 'teknis',
    description: '',
    priority: 'medium'
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchTickets = async () => {
    try {
      const res = await apiClient.get('/api/tickets');
      if (Array.isArray(res.data)) {
        setTickets(res.data);
        setFilteredTickets(res.data);
      }
    } catch (error) {
      console.error('Failed to fetch tickets:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchTickets();
  };

  const formatDate = (dateString: string) => {
    try {
      if (!dateString) return '-';
      const d = new Date(dateString);
      if (isNaN(d.getTime())) return '-';
      return d.toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID');
    } catch (e) {
      return '-';
    }
  };

  useEffect(() => {
    let result = Array.isArray(tickets) ? [...tickets] : [];
    
    if (searchTerm.trim() !== '') {
      const query = searchTerm.toLowerCase();
      result = result.filter(t => 
        (t.title && t.title.toLowerCase().includes(query)) ||
        (t.ticketId && t.ticketId.toLowerCase().includes(query)) ||
        (t.description && t.description.toLowerCase().includes(query)) ||
        (t.customer?.name && t.customer.name.toLowerCase().includes(query))
      );
    }

    if (statusFilter !== 'all') {
      result = result.filter(t => t.status === statusFilter);
    }

    setFilteredTickets(result);
  }, [searchTerm, statusFilter, tickets]);

  const handleCreateTicket = async () => {
    if (!newTicket.title.trim() || !newTicket.description.trim()) {
      showAlert({ title: t('common.error'), message: t('tickets.requiredError'), type: 'error' });
      return;
    }

    setIsSubmitting(true);
    try {
      await apiClient.post('/api/tickets', newTicket);
      showAlert({ title: t('common.success'), message: t('tickets.createSuccess'), type: 'success' });
      setCreateModalVisible(false);
      setNewTicket({ title: '', category: 'teknis', description: '', priority: 'medium' });
      fetchTickets();
    } catch (error: any) {
      console.error('Failed to create ticket:', error);
      showAlert({ title: t('common.error'), message: error.response?.data?.error || t('tickets.createError'), type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'open':
        return { bg: isDark ? alpha(palette.brand600, 0.2) : palette.neutral100, text: colors.gold, label: t('tickets.open') };
      case 'in_progress':
        return { bg: isDark ? alpha(palette.warning500, 0.2) : palette.neutral50, text: colors.warningText, label: t('tickets.inProgress') };
      case 'resolved':
        return { bg: isDark ? alpha(palette.success500, 0.2) : palette.neutral50, text: isDark ? palette.success400 : palette.success500, label: t('tickets.resolved') };
      case 'closed':
        return { bg: isDark ? 'rgba(255, 255, 255, 0.08)' : palette.neutral100, text: colors.gold, label: t('tickets.closed') };
      default:
        return { bg: isDark ? 'rgba(255, 255, 255, 0.08)' : palette.neutral100, text: colors.gold, label: status };
    }
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'teknis': return t('tickets.catTech');
      case 'tagihan': return t('tickets.catBilling');
      default: return t('tickets.catGeneral');
    }
  };

  return (
    <CyberGlowBackground style={styles.container}>
      <View />
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      
      {!embedded && (
        <GradientHeader 
          title={t('tickets.title')} 
          onBackPress={() => goBackSafe(navigation, { name: 'Home', params: { screen: 'DashboardTab' } })}
        />
      )}

      <View style={styles.content}>
        {/* Search & Filter Bar */}

        {/* Status Filters */}
        <View style={styles.filterScrollContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
            {[
              { id: 'all', label: t('tickets.all') },
              { id: 'open', label: t('tickets.open') },
              { id: 'in_progress', label: t('tickets.inProgress') },
              { id: 'resolved', label: t('tickets.resolved') },
              { id: 'closed', label: t('tickets.closed') }
            ].map(f => (
              <TouchableOpacity
                key={f.id}
                style={[
                  styles.filterChip,
                  { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: GOLD_BORDER },
                  statusFilter === f.id && [styles.filterChipActive, { backgroundColor: colors.primary, borderColor: colors.primary }]
                ]}
                onPress={() => setStatusFilter(f.id)}
              >
                <Text style={[styles.filterChipText, { color: colors.gold }, { color: colors.textSecondary }, statusFilter === f.id && styles.filterChipTextActive]}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Ticket List */}
        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : filteredTickets.length === 0 ? (
          <View style={styles.centerContainer}>
            <HelpCircle size={48} color={palette.neutral300} style={{ marginBottom: 12 }} />
            <Text style={[styles.emptyText, { color: colors.gold }, { color: colors.gold }]}>{t('tickets.empty')}</Text>
          </View>
        ) : (
          <FlatList
            data={filteredTickets}
            keyExtractor={item => item.id}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
            contentContainerStyle={{ padding: 16 }}
            renderItem={({ item }) => {
              const badge = getStatusBadge(item.status);
              return (
                <TouchableOpacity
                  style={[styles.ticketCard, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: GOLD_BORDER, borderRadius: 8 }]}
                  onPress={() => navigation.navigate('TicketDetail', { ticketId: item.id })}
                >
                  <View style={styles.ticketHeader}>
                    <Text style={[styles.ticketId, { color: colors.gold }, { color: colors.gold }]}>{item.ticketId}</Text>
                    <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
                      <Text style={[styles.statusText, { color: badge.text }]}>{badge.label}</Text>
                    </View>
                  </View>

                  <Text style={[styles.ticketTitle, { color: colors.text }, { color: colors.text }]} numberOfLines={1}>{item.title}</Text>
                  <Text style={[styles.ticketDesc, { color: colors.gold }, { color: isDark ? palette.neutral300 : palette.brand600 }]} numberOfLines={2}>{item.description}</Text>

                  <View style={[styles.ticketFooter, { borderTopColor: GOLD_DIVIDER }]}>
                    <Text style={[styles.ticketInfo, { color: colors.gold }, { color: colors.gold }]}>
                      {getCategoryLabel(item.category)} • {t('tickets.priority')}: {item.priority}
                    </Text>
                    <Text style={[styles.ticketDate, { color: colors.gold }, { color: colors.gold }]}>
                      {formatDate(item.createdAt)}
                    </Text>
                  </View>
                  {item.customer && user?.role !== 'customer' && (
                    <Text style={[styles.customerName, { color: colors.gold }, { color: colors.gold }]}>
                      {t('tickets.customerPrefix')}: {item.customer.name || item.customer.username}
                    </Text>
                  )}
                </TouchableOpacity>
              );
            }}
          />
        )}
      </View>

      {/* FAB to create ticket (for Customer only) */}
      {user?.role === 'customer' && (
        <TouchableOpacity
          style={[styles.fab, { backgroundColor: colors.primary }]}
          onPress={() => setCreateModalVisible(true)}
        >
          <Plus size={24} color="#ffffff" />
        </TouchableOpacity>
      )}

      <Modal
        visible={createModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setCreateModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => {
              Keyboard.dismiss();
              setCreateModalVisible(false);
            }}
          />
          <View style={[styles.modalContent, { backgroundColor: isDark ? palette.neutral900 : '#ffffff', borderColor: isDark ? alpha(palette.brand500, 0.3) : GOLD_BORDER, borderWidth: isDark ? 1 : 0 }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }, { color: colors.text }]}>{t('tickets.createTitle')}</Text>
              <TouchableOpacity onPress={() => {
                Keyboard.dismiss();
                setCreateModalVisible(false);
              }}>
                <X size={20} color={colors.gold} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.modalBody}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Text style={[styles.fieldLabel, { color: colors.gold }, { color: colors.text }]}>{t('tickets.categoryLabel')}</Text>
              <View style={styles.categoryRow}>
                {[
                  { id: 'teknis', label: t('tickets.catTech') },
                  { id: 'tagihan', label: t('tickets.catBilling') },
                  { id: 'umum', label: t('tickets.catGeneral') }
                ].map(cat => (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
      styles.catChip,
      { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : palette.neutral100, borderColor: GOLD_BORDER },
      newTicket.category === cat.id && (isDark ? { backgroundColor: alpha(palette.brand500, 0.2), borderColor: palette.brand500 } : styles.catChipActive)
    ]}
                    onPress={() => setNewTicket({ ...newTicket, category: cat.id })}
                  >
                    <Text style={[
      styles.catChipText,
      { color: isDark ? palette.neutral300 : palette.brand600 },
      newTicket.category === cat.id && (isDark ? { color: colors.gold, fontWeight: '800' } : styles.catChipTextActive)
    ]}>
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.fieldLabel, { color: colors.gold }, { color: colors.text }]}>{t('tickets.subjectLabel')}</Text>
              <TextInput
                style={[styles.modalInput, { color: colors.text }, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: GOLD_BORDER, color: colors.text }]}
                placeholder={t('tickets.subjectPlaceholder')}
                value={newTicket.title}
                onChangeText={text => setNewTicket({ ...newTicket, title: text })}
                placeholderTextColor={palette.neutral500}
                returnKeyType="next"
              />

              <Text style={[styles.fieldLabel, { color: colors.gold }, { color: colors.text }]}>{t('tickets.descLabel')}</Text>
              <TextInput
                style={[styles.modalInput, { color: colors.text }, styles.multilineInput, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: GOLD_BORDER, color: colors.text }]}
                placeholder={t('tickets.descPlaceholder')}
                value={newTicket.description}
                onChangeText={text => setNewTicket({ ...newTicket, description: text })}
                multiline
                numberOfLines={4}
                placeholderTextColor={palette.neutral500}
                textAlignVertical="top"
              />

              <TouchableOpacity
                style={[styles.submitButton, isDark && { backgroundColor: palette.brand500, shadowColor: palette.brand500 }]}
                onPress={handleCreateTicket}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#ffffff" size="small" />
                ) : (
                  <Text style={styles.submitButtonText}>{t('tickets.submitBtn')}</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      {/* Pencarian di bawah: naik mengikuti keyboard */}
      <BottomSearchDock>
        <View style={[styles.searchBar, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: GOLD_BORDER }]}>
          <Search size={18} color={colors.gold} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }, { color: colors.text }]}
            placeholder={t('tickets.searchPlaceholder')}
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
    backgroundColor: 'transparent'
  },
  content: {
    flex: 1
  },
  searchBarContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 6,
    paddingHorizontal: 12,
    height: 48,
    borderWidth: 1,
    borderColor: GOLD_BORDER
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    color: colors.text
  },
  filterScrollContainer: {
    height: 50,
    marginBottom: 8
  },
  filterScroll: {
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 8
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: GOLD_BORDER
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary
  },
  filterChipText: {
    fontSize: 13,
    color: colors.gold,
    fontWeight: '600'
  },
  filterChipTextActive: {
    color: TEXT_ON_PRIMARY
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32
  },
  emptyText: {
    fontSize: 14,
    color: colors.gold,
    textAlign: 'center'
  },
  ticketCard: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8
      },
      android: {
        elevation: 2
      }
    })
  },
  ticketHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8
  },
  ticketId: {
    fontSize: 12,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'mono',
    color: colors.gold
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6
  },
  statusText: {
    fontSize: 12,
    fontWeight: '800'
  },
  ticketTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4
  },
  ticketDesc: {
    fontSize: 13,
    color: colors.gold,
    lineHeight: 18,
    marginBottom: 12
  },
  ticketFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: GOLD_DIVIDER,
    paddingTop: 10
  },
  ticketInfo: {
    fontSize: 12,
    color: colors.gold,
    fontWeight: '600'
  },
  ticketDate: {
    fontSize: 12,
    color: colors.gold
  },
  customerName: {
    fontSize: 12,
    color: colors.gold,
    fontWeight: '700',
    marginTop: 6
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 6,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.18,
        shadowRadius: 6
      },
      android: {
        elevation: 6
      }
    })
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end'
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    padding: 24,
    maxHeight: '90%'
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text
  },
  modalBody: {
    marginBottom: 20
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.gold,
    marginBottom: 8,
    marginTop: 12
  },
  categoryRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12
  },
  catChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    alignItems: 'center',
    backgroundColor: palette.neutral50
  },
  catChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: palette.neutral100
  },
  catChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.gold
  },
  catChipTextActive: {
    color: colors.gold
  },
  modalInput: {
    backgroundColor: palette.neutral50,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    paddingHorizontal: 12,
    height: 48,
    fontSize: 14,
    color: colors.text
  },
  multilineInput: {
    height: 100,
    textAlignVertical: 'top',
    paddingTop: 12
  },
  submitButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 6,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 40
  },
  submitButtonText: {
    color: TEXT_ON_PRIMARY,
    fontSize: 15,
    fontWeight: '700'
  }
});
