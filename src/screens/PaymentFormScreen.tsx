import { goBackSafe } from '../utils/goBackSafe';
import Modal from '../components/SafeModal';
import { roleLabel } from '../utils/roleLabel';
import React, { useMemo, useState, useEffect } from 'react';
import { StyleSheet, View, Text, ScrollView, TextInput, ActivityIndicator, StatusBar, KeyboardAvoidingView, TouchableWithoutFeedback, Platform, FlatList } from 'react-native';
import TouchableOpacity from '../components/TouchableScale';
import { 
  ArrowLeft, 
  User, 
  CreditCard, 
  Calendar, 
  FileText, 
  Search,
  ChevronRight,
  Banknote,
  Navigation,
  Printer,
  Settings,
  CheckCircle2,
  ChevronDown,
  PauseCircle,
  RotateCcw,
  Share2,
  MessageCircle
} from 'lucide-react-native';
import { useReceiptShare } from '../components/ReceiptShareHost';
import { useNavigation, useRoute } from '@react-navigation/native';
import apiClient from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useAlert } from '../context/AlertContext';
import PrinterSettingsModal from '../components/PrinterSettingsModal';
import { printReceipt } from '../utils/printer';
import { COLORS } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import CyberGlowBackground from '../components/CyberGlowBackground';
import GradientHeader from '../components/GradientHeader';
import { resolveUrl } from '../utils/url';

import { palette, alpha, GOLD_BORDER, GOLD_DIVIDER } from '../theme/palette';

/** Tagihan yang masih belum lunas (untuk dicetak di struk). null jika gagal diambil. */
async function fetchUnpaid(username: string) {
  try {
    const r = await apiClient.get(`/api/billing/summary?username=${encodeURIComponent(username)}`);
    return (r.data?.outstandingInvoices || []).map((i: any) => ({ period: i.period, amount: Number(i.amount) || 0 }));
  } catch {
    return null;
  }
}

export default function PaymentFormScreen() {
  const { isDark, colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { t } = useLanguage();
  const { showAlert } = useAlert();
  const { 
    customer: initialCustomer, 
    amount: initialAmount, 
    month: initialMonth, 
    year: initialYear,
    username: initialUsername
  } = route.params || {};

  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  
  // Selection State
  const [selectedCustomer, setSelectedCustomer] = useState<any>(initialCustomer || null);
  const [searchText, setSearchText] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);

  // Form State
  const [amount, setAmount] = useState(
    initialAmount ? String(initialAmount) : 
    (initialCustomer?.billing?.amount ? String(initialCustomer.billing.amount) : '')
  );
  const [billingStatus, setBillingStatus] = useState<'paid' | 'unpaid' | null>(
     initialCustomer?.billing?.status || null
  );
  // Data tagihan resmi pelanggan: nominal TIDAK diketik manual, selalu dari tagihan periode terpilih
  const [openInvoices, setOpenInvoices] = useState<any[]>([]);
  const [profilePrice, setProfilePrice] = useState<number>(0);
  const [method, setMethod] = useState('cash');
  const [notes, setNotes] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(
    initialMonth !== undefined ? initialMonth : 
    (initialCustomer?.billing?.month !== undefined ? initialCustomer.billing.month : new Date().getMonth())
  );
  const [selectedYear, setSelectedYear] = useState(
    initialYear || 
    (initialCustomer?.billing?.year || new Date().getFullYear())
  );

  // Printer State
  const [printerModalVisible, setPrinterModalVisible] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [lastPayment, setLastPayment] = useState<any>(null);
  const [monthModalVisible, setMonthModalVisible] = useState(false);
  // Tagihan yang dipilih untuk dibayar sekaligus (kunci "tahun-bulan"); bisa bulan apa saja (cicil)
  const [picked, setPicked] = useState<string[]>([]);
  const periodKey = (i: any) => `${i.year}-${i.month}`;
  const [yearModalVisible, setYearModalVisible] = useState(false);

  const years = [
    new Date().getFullYear() - 1,
    new Date().getFullYear(),
    new Date().getFullYear() + 1,
    new Date().getFullYear() + 2
  ];

  // Resolve customer if only username is provided
  useEffect(() => {
    if (!selectedCustomer && initialUsername) {
       resolveCustomer(initialUsername);
    }
  }, [initialUsername]);

  const resolveCustomer = async (username: string) => {
    try {
      setSearching(true);
      const response = await apiClient.get(`/api/customers?lite=true`);
      const all = Object.values(response.data);
      const found = all.find((c: any) => c.username === username);
      if (found) {
        setSelectedCustomer(found);
      }
    } catch (e) {
      console.error('Failed to resolve customer', e);
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    if (selectedCustomer) {
      fetchCustomerBilling(selectedCustomer.username);
    }
  }, [selectedCustomer]);

  const fetchCustomerBilling = async (username: string) => {
    try {
      setLoading(true);
      const response = await apiClient.get(`/api/customer/stats?customerId=${username}`);
      
      const bStatus = response.data?.billing?.status;
      setBillingStatus(bStatus || null);

      const invoices = response.data?.billing?.summary?.outstandingInvoices || [];
      setOpenInvoices(invoices);
      {
        const pre = (initialMonth !== undefined && initialMonth !== null && initialYear)
          ? invoices.find((i: any) => i.month === initialMonth && i.year === initialYear)
          : invoices[0];
        setPicked(pre ? [`${pre.year}-${pre.month}`] : []);
      }
      setProfilePrice(Number(response.data?.profilePrice) || 0);

      // Default periode = tagihan PALING LAMA yang belum lunas (kecuali periode dikirim dari layar sebelumnya)
      const oldest = invoices[0];
      const useInitialPeriod = (initialMonth !== undefined && initialMonth !== null) && !!initialYear;
      if (!useInitialPeriod) {
        setSelectedMonth(oldest ? oldest.month : new Date().getMonth());
        setSelectedYear(oldest ? oldest.year : new Date().getFullYear());
      }
    } catch (e) {
      console.error('Failed to fetch billing stats', e);
    } finally {
      setLoading(false);
    }
  };

  // Tagihan periode terpilih (jika ada) untuk fitur Tunda Bayar / Batal Tunda
  const selectedPeriodInvoice = openInvoices.find(
    (i: any) => i.month === selectedMonth && i.year === selectedYear
  );

  // Nominal otomatis mengikuti tagihan resmi periode terpilih (tidak bisa diubah petugas)
  const pickedInvoices = openInvoices.filter((i: any) => picked.includes(periodKey(i)));
  const pickedTotal = pickedInvoices.reduce((t: number, i: any) => t + (Number(i.amount) || 0), 0);

  useEffect(() => {
    if (!selectedCustomer) return;
    if (pickedInvoices.length > 0) {
      setAmount(String(pickedTotal));
    } else if (selectedPeriodInvoice) {
      setAmount(String(selectedPeriodInvoice.amount));
    } else if (initialAmount && initialMonth === selectedMonth && initialYear === selectedYear) {
      setAmount(String(initialAmount));
    } else if (profilePrice > 0) {
      setAmount(String(profilePrice));
    } else {
      setAmount('0');
    }
  }, [selectedPeriodInvoice, profilePrice, selectedMonth, selectedYear, selectedCustomer, pickedTotal, pickedInvoices.length]);

  const handleTogglePostpone = () => {
    if (!selectedCustomer || !selectedPeriodInvoice) return;
    const isPostponed = selectedPeriodInvoice.status === 'postponed';
    const nextStatus = isPostponed ? 'pending' : 'postponed';
    showAlert({
      title: isPostponed
        ? (t('billing.unpostponePay') || 'Batalkan Tunda Bayar')
        : (t('billing.postponePay') || 'Tunda Bayar'),
      message: isPostponed
        ? `Kembalikan tagihan ${selectedCustomer.name || selectedCustomer.username} periode ${months[selectedMonth]} ${selectedYear} ke status Belum Bayar?`
        : (t('billing.postponeConfirm') || `Tunda pembayaran tagihan ${selectedCustomer.name || selectedCustomer.username} periode ${months[selectedMonth]} ${selectedYear} agar tidak terisolir otomatis?`),
      type: 'warning',
      confirmText: isPostponed ? 'Ya, Batalkan Tunda' : 'Ya, Tunda Bayar',
      onConfirm: async () => {
        try {
          setLoading(true);
          await apiClient.put(`/api/billing/payments/${selectedPeriodInvoice.id}`, {
            status: nextStatus,
            ...(notes ? { notes } : {}),
          });
          await fetchCustomerBilling(selectedCustomer.username);
          showAlert({
            title: t('common.success'),
            message: isPostponed
              ? (t('billing.unpostponeSuccess') || 'Status tunda bayar dibatalkan.')
              : (t('billing.postponeSuccess') || 'Tagihan berhasil ditunda.'),
            type: 'success',
          });
        } catch (e: any) {
          showAlert({
            title: t('common.error'),
            message: e?.response?.data?.error || t('billing.postponeError') || 'Gagal mengubah status tunda bayar.',
            type: 'error',
          });
        } finally {
          setLoading(false);
        }
      },
    });
  };

  // Daftar pelanggan dimuat sekali; pencarian disaring di HP (cepat, tanpa memanggil server tiap ketik)
  const [allCustomers, setAllCustomers] = useState<any[]>([]);
  const [listLoading, setListLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const response = await apiClient.get(`/api/customers?lite=true`);
        if (alive) setAllCustomers(Object.values(response.data || {}).filter((c: any) => c && c.username));
      } catch (e) {
        console.error('Load customers failed', e);
      } finally {
        if (alive) setListLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const q = searchText.trim().toLowerCase();
    if (q.length === 0) {
      // Tanpa kata kunci: tampilkan pelanggan yang punya tunggakan (paling banyak bulan dulu)
      setSearchResults(
        allCustomers
          .filter((c: any) => Number(c.unpaidCount || 0) > 0)
          .sort((a: any, b: any) => Number(b.unpaidCount || 0) - Number(a.unpaidCount || 0))
          .slice(0, 30)
      );
      return;
    }
    setSearchResults(
      allCustomers
        .filter((c: any) =>
          String(c.name || '').toLowerCase().includes(q) ||
          String(c.username || '').toLowerCase().includes(q) ||
          String(c.customerId || '').toLowerCase().includes(q) ||
          String(c.phone || '').includes(q)
        )
        .slice(0, 30)
    );
  }, [searchText, allCustomers]);

  const handleSave = async () => {
    if (!selectedCustomer) {
      showAlert({ title: t('common.error'), message: t('billing.customerRequired'), type: 'error' });
      return;
    }
    if (!amount || isNaN(Number(amount))) {
      showAlert({ title: t('common.error'), message: t('billing.invalidAmount'), type: 'error' });
      return;
    }

    setLoading(true);
    try {
      const response = await apiClient.post('/api/billing/payments', {
        username: selectedCustomer.username,
        amount: Number(amount),
        method,
        notes,
        month: selectedMonth,
        year: selectedYear,
        ...(pickedInvoices.length > 0 ? { periods: pickedInvoices.map((i: any) => ({ month: i.month, year: i.year })) } : {}),
      });
      if (response.data?.partialError) {
        showAlert({ title: 'Sebagian berhasil', message: `${(response.data.payments || []).length} bulan tercatat. ${response.data.partialError}`, type: 'warning' });
      }
      
      // Simpan semua bulan yang dibayar (bisa lebih dari satu) untuk dicetak dalam satu struk
      setLastPayment({ ...response.data.payment, _all: response.data.payments || [response.data.payment], _total: response.data.totalPaid ?? response.data.payment?.amount });
      setShowSuccess(true);
      
      // If cash, automatically suggest printing?
      // For now, let the user trigger it.
    } catch (e: any) {
      showAlert({ title: t('common.error'), message: e.response?.data?.error || t('billing.savePaymentError'), type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const { shareReceipt, sendReceiptWhatsApp, receiptHost } = useReceiptShare();

  // Data struk yang sama untuk cetak thermal dan gambar yang dibagikan
  const buildReceipt = async () => {
      // Fetch enriched payment data to get the customer's assigned technician name (even if Admin records payment)
      const res = await apiClient.get(`/api/billing/payments?username=${selectedCustomer.username}`);
      const enrichedPayment = Array.isArray(res.data) ? res.data.find((p: any) => p.invoiceNumber === lastPayment.invoiceNumber) : null;
      
      const allPaid: any[] = lastPayment._all || [lastPayment];
      return {
        invoiceNumber: allPaid.map((p: any) => p.invoiceNumber).join(', '),
        customerName: selectedCustomer.name,
        username: selectedCustomer.username,
        customerId: selectedCustomer.customerId || undefined,
        verifyUrl: enrichedPayment?.verifyUrl || undefined,
        status: 'PAID',
        date: lastPayment.date || new Date().toISOString(),
        amount: Number(lastPayment._total ?? lastPayment.amount),
        paymentMethod: lastPayment.method === 'cash' ? t('billing.cash') : t('billing.transfer'),
        agentFullName: enrichedPayment?.agentFullName || user?.fullName || user?.name || user?.username,
        agentPhone: enrichedPayment?.agentPhone || (enrichedPayment?.agentFullName && enrichedPayment.agentFullName !== '-' ? '' : user?.phone),
        // Periode diambil dari tagihan yang benar-benar tercatat lunas (satu baris per bulan)
        periods: allPaid.map((p: any) => `${months[p.month]} ${p.year}`),
        unpaid: await fetchUnpaid(selectedCustomer.username),
      };
  };

  const handleShare = async () => {
    if (!lastPayment || !selectedCustomer) return;
    try {
      setLoading(true);
      await shareReceipt(await buildReceipt());
    } catch (e: any) {
      showAlert({ title: t('common.error'), message: e?.message || 'Gagal membagikan struk', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleWhatsApp = async () => {
    if (!lastPayment || !selectedCustomer) return;
    try {
      setLoading(true);
      await sendReceiptWhatsApp(await buildReceipt(), selectedCustomer.phone);
    } catch (e: any) {
      showAlert({ title: t('common.error'), message: e?.message || 'Gagal mengirim ke WhatsApp', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = async () => {
    if (!lastPayment || !selectedCustomer) return;

    try {
      setLoading(true);
      await printReceipt(await buildReceipt());
      showAlert({ title: t('common.success'), message: t('billing.printingReceipt'), type: 'success' });
    } catch (e: any) {
      const errorMsg = e?.message || String(e);
      if (errorMsg.includes('belum disetting')) {
        setPrinterModalVisible(true);
      } else {
        showAlert({ title: t('billing.printingFailed'), message: errorMsg || t('billing.printReceiptError'), type: 'error' });
      }
    } finally {
      setLoading(false);
    }
  };

  const months = [
    t('billing.january') || 'Januari', t('billing.february') || 'Februari', t('billing.march') || 'Maret', 
    t('billing.april') || 'April', t('billing.may') || 'Mei', t('billing.june') || 'Juni',
    t('billing.july') || 'Juli', t('billing.august') || 'Agustus', t('billing.september') || 'September', 
    t('billing.october') || 'Oktober', t('billing.november') || 'November', t('billing.december') || 'Desember'
  ];

  const { user } = useAuth();

  return (
    <CyberGlowBackground style={[styles.container, { backgroundColor: 'transparent' }]}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <GradientHeader 
        title={t('billing.recordPayment')}
        subtitle={selectedCustomer ? `${t('billing.selected')}: ${selectedCustomer.name}` : t('billing.selectCustomer')}
        role={roleLabel(user?.role, true)}
        userAvatar={resolveUrl(user?.avatar)}
        onBackPress={() => goBackSafe(navigation, { name: 'Home', params: { screen: 'DashboardTab' } })}
        rightElement={
          <TouchableOpacity onPress={() => setPrinterModalVisible(true)} style={[styles.headerBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : COLORS.primaryLight, borderColor: isDark ? GOLD_BORDER : palette.brand100 }]}>
            <Settings size={22} color={isDark ? '#ffffff' : COLORS.primary} />
          </TouchableOpacity>
        }
      />

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Customer Selection */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }, { color: colors.text }]}>{t('billing.selectCustomer')}</Text>
            {selectedCustomer ? (
              <View style={[styles.selectedCustomerCard, { backgroundColor: colors.card, borderColor: isDark ? alpha(palette.brand500, 0.35) : GOLD_BORDER, borderRadius: 8 }]}>
                 <View style={[styles.customerIcon, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : COLORS.white }]}>
                   <User size={24} color={colors.gold} />
                 </View>
                 <View style={{ flex: 1 }}>
                    <Text style={[styles.customerName, { color: colors.text }]}>{selectedCustomer.name}</Text>
                    <Text style={[styles.customerUser, { color: colors.gold }, { color: isDark ? palette.brand400 : COLORS.slate[500] }]}>{selectedCustomer.username}</Text>
                 </View>
                 <TouchableOpacity onPress={() => setSelectedCustomer(null)} style={styles.changeBtn}>
                    <Text style={[styles.changeText, { color: colors.gold }, { color: colors.gold }]}>{t('billing.changeCustomer')}</Text>
                 </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.searchContainer}>
                <View style={[styles.searchInputWrapper, { backgroundColor: colors.card, borderColor: GOLD_BORDER, borderRadius: 8 }]}>
                  <Search size={20} color={COLORS.slate[500]} style={{ marginLeft: 15 }} />
                  <TextInput 
                    style={[styles.searchInput, { color: colors.text }, { color: colors.text }]}
                    placeholder={t('billing.searchCustomerPlaceholder')}
                    value={searchText}
                    onChangeText={setSearchText}
                    placeholderTextColor={COLORS.slate[400]}
                  />
                  {(searching || listLoading) && <ActivityIndicator size="small" color={COLORS.primary} style={{ marginRight: 15 }} />}
                </View>
                <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 10, marginBottom: 4 }}>
                  {searchText.trim() ? `Hasil pencarian (${searchResults.length})` : 'Pelanggan dengan tunggakan'}
                </Text>
                {!listLoading && searchResults.length === 0 && (
                  <Text style={{ color: colors.textSecondary, fontSize: 13, paddingVertical: 12 }}>
                    {searchText.trim() ? 'Pelanggan tidak ditemukan.' : 'Tidak ada tunggakan. Cari nama, ID pelanggan, atau no HP di atas.'}
                  </Text>
                )}
                {searchResults.length > 0 && (
                  <View style={[styles.resultsList, { backgroundColor: isDark ? palette.neutral900 : '#ffffff', borderColor: GOLD_BORDER }]}>
                    {searchResults.map((item: any) => (
                      <TouchableOpacity 
                        key={item.username} 
                        style={[styles.resultItem, { borderBottomColor: GOLD_DIVIDER }]}
                        onPress={() => {
                          setSelectedCustomer(item);
                          setSearchText('');
                          setSearchResults([]);
                        }}
                      >
                        <View>
                           <Text style={[styles.resultName, { color: colors.text }, { color: colors.text }]}>{item.name}</Text>
                           <Text style={[styles.resultUser, { color: colors.textSecondary }, { color: isDark ? palette.brand400 : COLORS.slate[500] }]}>{item.customerId || item.username}</Text>
                           {Number(item.unpaidCount || 0) > 0 ? (
                             <Text style={{ color: colors.warningText, fontSize: 12, fontWeight: '700', marginTop: 2 }}>
                               Tunggakan {item.unpaidCount} bulan · Rp {Number(item.unpaidAmount || 0).toLocaleString('id-ID')}
                             </Text>
                           ) : (
                             <Text style={{ color: colors.successText, fontSize: 12, fontWeight: '700', marginTop: 2 }}>Lunas</Text>
                           )}
                        </View>
                        <ChevronRight size={18} color={COLORS.slate[400]} />
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            )}
          </View>

          {/* Payment Details */}
          {selectedCustomer && (
            <>
              <View style={[styles.formCard, { backgroundColor: colors.card, borderColor: GOLD_BORDER, borderRadius: 8 }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <Text style={[styles.sectionTitle, { color: colors.text }, { marginBottom: 0, color: colors.text }]}>{t('billing.paymentDetails')}</Text>
                  {billingStatus === 'paid' && (
                    <View style={{ backgroundColor: COLORS.success + '20', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 }}>
                      <Text style={{ color: COLORS.success, fontWeight: '800', fontSize: 13 }}>{t('billing.paid') || 'LUNAS!'}</Text>
                    </View>
                  )}
                </View>

                <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }, { color: colors.text }]}>{t('billing.paymentAmount')}</Text>
              <View style={[styles.inputWrapper, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: GOLD_BORDER }]}>
                <View style={[styles.iconBox, { borderRightColor: GOLD_BORDER }]}>
                  <Banknote size={20} color={colors.textSecondary} />
                </View>
                <TextInput 
                  style={[styles.input, { color: colors.text }, { color: colors.text, opacity: 0.8 }]}
                  value={amount ? `Rp ${Number(amount).toLocaleString('id-ID')}` : ''}
                  editable={false}
                  placeholder="Otomatis dari tagihan"
                  placeholderTextColor={COLORS.slate[400]}
                />
              </View>
              <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 4 }}>
                Nominal otomatis sesuai tagihan periode terpilih dan tidak bisa diubah.
                {openInvoices.length > 1 ? ` Pelanggan punya ${openInvoices.length} tagihan terbuka.` : ''}
              </Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }, { color: colors.text }]}>{t('billing.paymentMethod')}</Text>
              <View style={[styles.methodToggle, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : palette.neutral100 }]}>
                <TouchableOpacity 
                  style={[
      styles.methodBtn,
      method === 'cash' && (isDark ? { backgroundColor: palette.brand600, shadowColor: palette.brand500 } : styles.methodBtnActive)
    ]}
                  onPress={() => setMethod('cash')}
                >
                   <Text style={[styles.methodText, { color: colors.textSecondary }, { color: isDark ? palette.neutral300 : COLORS.slate[600] }, method === 'cash' && { color: colors.textOnPrimary, fontWeight: '800' }]}>{t('billing.cash')}</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[
      styles.methodBtn,
      method === 'transfer' && (isDark ? { backgroundColor: palette.accent500, shadowColor: palette.accent500 } : styles.methodBtnActive)
    ]}
                  onPress={() => setMethod('transfer')}
                >
                   <Text style={[styles.methodText, { color: colors.textSecondary }, { color: isDark ? palette.neutral300 : COLORS.slate[600] }, method === 'transfer' && { color: colors.textOnPrimary, fontWeight: '800' }]}>{t('billing.transfer')}</Text>
                </TouchableOpacity>
              </View>
            </View>

            {openInvoices.length > 0 && (
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.textSecondary }, { color: colors.text }]}>Tagihan belum lunas — pilih bulan yang dibayar</Text>
                <View style={{ gap: 8 }}>
                  {openInvoices.map((inv: any) => {
                    const key = periodKey(inv);
                    const on = picked.includes(key);
                    return (
                      <TouchableOpacity
                        key={key}
                        onPress={() => setPicked((p) => (on ? p.filter((k) => k !== key) : [...p, key]))}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: on }}
                        style={{
                          flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 6, borderWidth: 1,
                          borderColor: on ? palette.brand500 : (GOLD_BORDER),
                          backgroundColor: on ? alpha(palette.brand500, isDark ? 0.16 : 0.1) : 'transparent',
                        }}
                      >
                        <View style={{ width: 22, height: 22, borderRadius: 4, borderWidth: 2, borderColor: on ? palette.brand500 : (isDark ? palette.neutral400 : palette.neutral400), backgroundColor: on ? palette.brand500 : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                          {on && <Text style={{ color: '#000', fontWeight: '900', fontSize: 13 }}>✓</Text>}
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: colors.text, fontWeight: '700', fontSize: 15 }}>{months[inv.month]} {inv.year}</Text>
                          <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                            {inv.invoiceNumber}{inv.status === 'postponed' ? ' · ditunda' : ''}
                          </Text>
                        </View>
                        <Text style={{ color: colors.text, fontWeight: '700' }}>Rp {Number(inv.amount || 0).toLocaleString('id-ID')}</Text>
                      </TouchableOpacity>
                    );
                  })}
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4, paddingTop: 4 }}>
                    <Text style={{ color: colors.textSecondary }}>{pickedInvoices.length} dari {openInvoices.length} bulan dipilih</Text>
                    <Text style={{ color: colors.text, fontWeight: '800' }}>Rp {pickedTotal.toLocaleString('id-ID')}</Text>
                  </View>
                </View>
              </View>
            )}

            {pickedInvoices.length === 0 && (
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }, { color: colors.text }]}>{t('billing.billingPeriod')}</Text>
              <View style={styles.periodRow}>
                 <TouchableOpacity 
                    style={[styles.inputWrapper, { flex: 1.5, marginRight: 10, backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: GOLD_BORDER }]}
                    onPress={() => setMonthModalVisible(true)}
                 >
                    <View style={[styles.iconBox, { borderRightColor: GOLD_BORDER }]}>
                      <Calendar size={20} color={colors.textSecondary} />
                    </View>
                    <Text style={[styles.dropdownValue, { color: colors.text }, { color: colors.text }]}>{months[selectedMonth]}</Text>
                    <ChevronDown size={18} color={COLORS.slate[400]} style={{ marginRight: 16 }} />
                 </TouchableOpacity>
                 <TouchableOpacity 
                    style={[styles.inputWrapper, { flex: 0.8, backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: GOLD_BORDER }]}
                    onPress={() => setYearModalVisible(true)}
                 >
                    <Text style={[styles.dropdownValue, { color: colors.text }, { textAlign: 'center', marginLeft: 16, color: colors.text }]}>{selectedYear}</Text>
                    <ChevronDown size={18} color={COLORS.slate[400]} style={{ marginRight: 16 }} />
                 </TouchableOpacity>
              </View>
            </View>
            )}

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }, { color: colors.text }]}>{t('billing.notesOptional')}</Text>
              <View style={[styles.inputWrapper, { height: 100, alignItems: 'flex-start', paddingTop: 10, backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: GOLD_BORDER }]}>
                <View style={[styles.iconBox, { height: 40, borderRightColor: GOLD_BORDER }]}>
                  <FileText size={20} color={colors.textSecondary} />
                </View>
                <TextInput 
                  style={[styles.input, { color: colors.text }, { height: '100%', textAlignVertical: 'top', color: colors.text }]}
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="Contoh: Titipan tetangga"
                  multiline
                  placeholderTextColor={COLORS.slate[400]}
                />
              </View>
            </View>
          </View>
            </>
          )}

          {selectedCustomer && (
            <View style={{ gap: 12 }}>
              <TouchableOpacity 
                style={styles.saveButton} 
                onPress={handleSave}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <Text style={styles.saveButtonText}>{t('billing.confirmPayment')}</Text>
                )}
              </TouchableOpacity>

              {selectedPeriodInvoice && (
                <TouchableOpacity
                  style={[
                    styles.saveButton,
                    {
                      marginTop: 0,
                      backgroundColor: isDark ? alpha(palette.warning500, 0.2) : palette.warning100,
                      borderWidth: 1.5,
                      borderColor: palette.warning500,
                      flexDirection: 'row',
                      gap: 8,
                      shadowOpacity: 0,
                      elevation: 0,
                    },
                  ]}
                  onPress={handleTogglePostpone}
                  disabled={loading}
                >
                  {selectedPeriodInvoice.status === 'postponed' ? (
                    <>
                      <RotateCcw size={18} color={colors.warningText} />
                      <Text style={[styles.saveButtonText, { color: colors.warningText }]}>
                        {t('billing.unpostponePay') || 'Batalkan Tunda Bayar'}
                      </Text>
                    </>
                  ) : (
                    <>
                      <PauseCircle size={18} color={colors.warningText} />
                      <Text style={[styles.saveButtonText, { color: colors.warningText }]}>
                        {t('billing.postponePay') || 'Tunda Bayar'}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              )}
            </View>
          )}
          
          {/* Close conditional from Payment Details section */}
          {selectedCustomer && <View style={{ height: 0 }} />}
          
          <View style={{ height: 40 }} />
        </ScrollView>

        {/* Success Overlay */}
        {showSuccess && (
          <View style={[styles.successOverlay, { backgroundColor: isDark ? alpha(palette.neutral950, 0.92) : 'rgba(255,255,255,0.95)' }]}>
             <View style={[styles.successCard, { backgroundColor: isDark ? palette.neutral900 : '#ffffff', borderColor: isDark ? alpha(palette.success500, 0.4) : GOLD_BORDER, borderWidth: 1 }]}>
                <CheckCircle2 size={70} color={COLORS.success} />
                <Text style={[styles.successTitle, { color: colors.text }, { color: colors.text }]}>{t('billing.paymentSuccess')}</Text>
                <Text style={[styles.successSub, { color: colors.textSecondary }, { color: colors.textSecondary }]}>{t('billing.dataSavedServer')}</Text>
                
                <View style={[styles.invoicePreview, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : palette.neutral50, borderColor: GOLD_BORDER, borderWidth: 1 }]}>
                   <Text style={[styles.previewLabel, { color: colors.textSecondary }, { color: colors.textSecondary }]}>{t('billing.invoice')}</Text>
                   <Text style={[styles.previewValue, { color: colors.text }, { color: colors.text }]}>{lastPayment?.invoiceNumber}</Text>
                   <View style={[styles.previewDivider, { backgroundColor: colors.border }]} />
                   <Text style={[styles.previewLabel, { color: colors.textSecondary }, { color: colors.textSecondary }]}>{t('billing.totalPay')}</Text>
                   <Text style={styles.previewAmount}>Rp {lastPayment?.amount?.toLocaleString('id-ID')}</Text>
                </View>

                <View style={styles.successActions}>
                   <TouchableOpacity style={styles.printBtnAction} onPress={handlePrint}>
                      <Printer size={20} color={COLORS.white} />
                      <Text style={styles.printBtnText}>{t('billing.printReceipt')}</Text>
                   </TouchableOpacity>

                   <TouchableOpacity style={[styles.printBtnAction, { backgroundColor: colors.primary, shadowColor: colors.primary }]} onPress={handleShare}>
                      <Share2 size={20} color={COLORS.white} />
                      <Text style={styles.printBtnText}>Bagikan struk</Text>
                   </TouchableOpacity>

                   <TouchableOpacity style={[styles.printBtnAction, { backgroundColor: '#1fa855', shadowColor: '#1fa855' }]} onPress={handleWhatsApp}>
                      <MessageCircle size={20} color={COLORS.white} />
                      <Text style={styles.printBtnText}>Kirim ke WhatsApp</Text>
                   </TouchableOpacity>
                   
                   <TouchableOpacity 
                     style={[styles.doneBtn, { borderColor: colors.border }]} 
                     onPress={() => {
                        setShowSuccess(false);
                        navigation.goBack();
                     }}
                   >
                      <Text style={[styles.doneBtnText, { color: colors.textSecondary }, { color: colors.textSecondary }]}>{t('billing.done')}</Text>
                   </TouchableOpacity>
                </View>
             </View>
          </View>
        )}

        <PrinterSettingsModal 
          visible={printerModalVisible} 
          onClose={() => setPrinterModalVisible(false)} 
        />

        {/* Month Selection Modal */}
        <Modal
          visible={monthModalVisible}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setMonthModalVisible(false)}
        >
          <TouchableWithoutFeedback onPress={() => setMonthModalVisible(false)}>
            <View style={[styles.modalOverlay, { backgroundColor: isDark ? 'rgba(0,0,0,0.75)' : 'rgba(0,0,0,0.5)' }]}>
              <View style={[styles.selectionModal, { backgroundColor: isDark ? palette.neutral900 : '#ffffff', borderColor: isDark ? alpha(palette.brand500, 0.4) : GOLD_BORDER, borderWidth: 1, borderRadius: 8 }]}>
                <View style={[styles.modalHeader, { borderBottomColor: GOLD_DIVIDER }]}>
                  <Text style={[styles.modalTitle, { color: colors.text }, { color: colors.text }]}>{t('billing.selectMonth') || 'Pilih Bulan'}</Text>
                </View>
                <ScrollView contentContainerStyle={styles.selectionList}>
                  {months.map((m, idx) => (
                    <TouchableOpacity 
                      key={m} 
                      style={[
                        styles.selectionItem,
                        { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : palette.neutral50, borderColor: GOLD_BORDER, borderWidth: 1 },
                        selectedMonth === idx && (isDark ? { backgroundColor: alpha(palette.brand500, 0.2), borderColor: palette.brand500 } : styles.selectionItemActive)
                      ]}
                      onPress={() => {
                        setSelectedMonth(idx);
                        setMonthModalVisible(false);
                      }}
                    >
                      <Text style={[
                        styles.selectionText,
                        { color: isDark ? '#ffffff' : COLORS.slate[700] },
                        selectedMonth === idx && (isDark ? { color: colors.gold, fontWeight: '800' } : styles.selectionTextActive)
                      ]}>{m}</Text>
                      {selectedMonth === idx && <CheckCircle2 size={18} color={colors.gold} />}
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </Modal>

        {/* Year Selection Modal */}
        <Modal
          visible={yearModalVisible}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setYearModalVisible(false)}
        >
          <TouchableWithoutFeedback onPress={() => setYearModalVisible(false)}>
            <View style={[styles.modalOverlay, { backgroundColor: isDark ? 'rgba(0,0,0,0.75)' : 'rgba(0,0,0,0.5)' }]}>
              <View style={[styles.selectionModal, { backgroundColor: isDark ? palette.neutral900 : '#ffffff', borderColor: isDark ? alpha(palette.brand500, 0.4) : GOLD_BORDER, borderWidth: 1, borderRadius: 8 }]}>
                <View style={[styles.modalHeader, { borderBottomColor: GOLD_DIVIDER }]}>
                  <Text style={[styles.modalTitle, { color: colors.text }, { color: colors.text }]}>{t('billing.selectYear') || 'Pilih Tahun'}</Text>
                </View>
                <View style={styles.selectionList}>
                  {years.map((y) => (
                    <TouchableOpacity 
                      key={y} 
                      style={[
      styles.selectionItem,
      { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : palette.neutral50, borderColor: GOLD_BORDER, borderWidth: 1 },
      selectedYear === y && (isDark ? { backgroundColor: alpha(palette.brand500, 0.2), borderColor: palette.brand500 } : styles.selectionItemActive)
    ]}
                      onPress={() => {
                        setSelectedYear(y);
                        setYearModalVisible(false);
                      }}
                    >
                      <Text style={[
      styles.selectionText,
      { color: isDark ? '#ffffff' : COLORS.slate[700] },
      selectedYear === y && (isDark ? { color: colors.gold, fontWeight: '800' } : styles.selectionTextActive)
    ]}>{y}</Text>
                      {selectedYear === y && <CheckCircle2 size={18} color={COLORS.primary} />}
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </Modal>

      </KeyboardAvoidingView>
      {receiptHost}
    </CyberGlowBackground>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 16,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 6,
    backgroundColor: COLORS.surface,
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
  headerBtn: {
    width: 44,
    height: 44,
    borderRadius: 6,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: palette.brand100,
  },
  scrollContent: {
    padding: 24,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 16,
  },
  selectedCustomerCard: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: 6,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    borderWidth: 1,
    borderColor: palette.brand200,
  },
  customerIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  customerName: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  customerUser: {
    fontSize: 13,
    color: colors.gold,
    marginTop: 2,
    fontWeight: '500',
  },
  changeBtn: {
    padding: 8,
  },
  changeText: {
    color: colors.gold,
    fontWeight: '700',
    fontSize: 14,
  },
  searchContainer: {
    zIndex: 10,
  },
  searchInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    height: 56,
    shadowColor: COLORS.slate[500],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    paddingHorizontal: 16,
    fontSize: 15,
    color: colors.text,
  },
  resultsList: {
    backgroundColor: COLORS.white,
    marginTop: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    overflow: 'hidden',
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    elevation: 5,
    shadowColor: COLORS.slate[500],
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  resultItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  resultName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  resultUser: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  formCard: {
    backgroundColor: COLORS.white,
    borderRadius: 6,
    padding: 24,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    shadowColor: COLORS.slate[500],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 10,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    borderRadius: 8,
    height: 56,
  },
  iconBox: {
    width: 56,
    justifyContent: 'center',
    alignItems: 'center',
    borderRightWidth: 1,
    borderRightColor: GOLD_BORDER,
  },
  input: {
    flex: 1,
    paddingHorizontal: 16,
    fontSize: 16,
    color: colors.text,
    fontWeight: '500',
  },
  methodToggle: {
    flexDirection: 'row',
    backgroundColor: COLORS.slate[100],
    padding: 6,
    borderRadius: 8,
  },
  methodBtn: {
    flex: 1,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 6,
    marginHorizontal: 4,
  },
  methodBtnActive: {
    backgroundColor: COLORS.white,
    shadowColor: COLORS.slate[500],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  methodText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  methodTextActive: {
    color: colors.gold,
    fontWeight: '700',
  },
  periodRow: {
    flexDirection: 'row',
  },
  chipScroll: {
    flex: 1,
    paddingHorizontal: 8,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    marginRight: 10,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    minHeight: 44,
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  chipTextActive: {
    color: COLORS.white,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    height: 60,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 5,
  },
  saveButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '800',
  },
  successOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
    padding: 30,
  },
  successCard: {
    width: '100%',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 32,
    padding: 32,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
    marginTop: 24,
  },
  successSub: {
    fontSize: 15,
    color: colors.textSecondary,
    marginTop: 8,
    marginBottom: 32,
  },
  invoicePreview: {
    backgroundColor: COLORS.surface,
    width: '100%',
    padding: 24,
    borderRadius: 6,
    marginBottom: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: GOLD_BORDER,
  },
  previewLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 4,
    fontWeight: '500',
  },
  previewValue: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 16,
  },
  previewDivider: {
    height: 1,
    width: '100%',
    backgroundColor: COLORS.slate[200],
    marginBottom: 16,
  },
  previewAmount: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.success,
  },
  successActions: {
    width: '100%',
    gap: 12,
  },
  printBtnAction: {
    backgroundColor: COLORS.success,
    height: 56,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    shadowColor: COLORS.success,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 4,
  },
  printBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  doneBtn: {
    height: 56,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  doneBtnText: {
    color: colors.textSecondary,
    fontSize: 16,
    fontWeight: '700',
  },
  dropdownValue: {
    flex: 1,
    paddingHorizontal: 16,
    fontSize: 16,
    color: colors.text,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  selectionModal: {
    width: '100%',
    backgroundColor: COLORS.white,
    borderRadius: 6,
    maxHeight: '70%',
    overflow: 'hidden',
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: GOLD_DIVIDER,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  selectionList: {
    padding: 12,
  },
  selectionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    marginBottom: 4,
  },
  selectionItemActive: {
    backgroundColor: COLORS.primaryLight,
  },
  selectionText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  selectionTextActive: {
    color: colors.gold,
    fontWeight: '700',
  },
});
