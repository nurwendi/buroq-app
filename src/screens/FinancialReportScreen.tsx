import { goBackSafe } from '../utils/goBackSafe';
import React, { useMemo, useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  Platform,
  Dimensions,
  StatusBar,
  ScrollView,
  ImageBackground,
  Share,
  Modal,
  TouchableWithoutFeedback,
} from 'react-native';
import TouchableOpacity from '../components/TouchableScale';
import { 
  ArrowLeft, 
  DollarSign, 
  Users, 
  TrendingUp, 
  AlertCircle, 
  FileText,
  Calendar as CalendarIcon,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  PieChart,
  Printer,
  Share2,
  CheckCircle2,
  Clock,
  Download,
  ChevronDown,
  Calendar
} from 'lucide-react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useNavigation } from '@react-navigation/native';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { printReport } from '../utils/printer';
import { COLORS } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import CyberGlowBackground from '../components/CyberGlowBackground';
import GradientHeader from '../components/GradientHeader';

import { palette, alpha, GOLD_BORDER, GOLD_DIVIDER } from '../theme/palette';
import { useAlert } from '../context/AlertContext';
const { width } = Dimensions.get('window');

export default function FinancialReportScreen() {
  const { showAlert } = useAlert();
  const navigation = useNavigation<any>();
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const { isDark, colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [data, setData] = useState<any>(null);
  const [loginBgUrl, setLoginBgUrl] = useState('');
  
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [monthModalVisible, setMonthModalVisible] = useState(false);
  const [yearModalVisible, setYearModalVisible] = useState(false);

  const months = t('financial.months') as unknown as string[] || 
    ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  const years = Array.from({ length: 5 }, (_, i) => now.getFullYear() - i);

  const resolveUrl = (path: string) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    const baseUrl = apiClient.defaults.baseURL || '';
    return `${baseUrl}${path.startsWith('/') ? '' : '/'}${path}`;
  };

  const fetchSettings = async () => {
    try {
      const res = await apiClient.get('/api/app-settings');
      if (res.data.loginBgUrl) setLoginBgUrl(res.data.loginBgUrl);
    } catch (e) {
      console.log('Failed to fetch settings');
    }
  };

  const fetchReport = async () => {
    try {
      const response = await apiClient.get(`/api/reports/financial?month=${selectedMonth}&year=${selectedYear}`);
      setData(response.data);
    } catch (e) {
      console.error('Failed to fetch report', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchReport();
    fetchSettings();
  }, [selectedMonth, selectedYear]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchReport();
  };

  const handleShare = async () => {
    if (!data) return;
    
    const summary = `${t('financial.title') || 'Laporan Keuangan'} - ${(months[selectedMonth] || '').toUpperCase()} ${selectedYear}\n\n` +
      `- ${t('financial.revenue') || 'Revenue'}: ${formatCurrency(data?.summary?.totalRevenue)}\n` +
      `- ${t('financial.unpaid') || 'Unpaid'}: ${formatCurrency(data?.summary?.totalUnpaid)}\n` +
      `- ${t('financial.expenses') || 'Expenses'}: ${formatCurrency(data?.summary?.totalCommissions)}\n` +
      `*${(t('financial.netIncome') || 'Net Income').toUpperCase()}: ${formatCurrency(data?.summary?.netIncome)}*\n\n` +
      `_Sent from Buroq App_`;

    try {
      await Share.share({
        message: summary,
        title: `${t('financial.title') || 'Laporan'} ${months[selectedMonth]} ${selectedYear}`
      });
    } catch (error) {
      console.error('Sharing failed', error);
    }
  };

  const handleDownloadPDF = async () => {
    if (!data) return;
    setLoading(true);
    try {
      const html = `
        <html>
          <head>
            <style>
              body { font-family: 'Helvetica', sans-serif; padding: 40px; color: #334155; }
              .header { border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; margin-bottom: 30px; }
              .title { font-size: 24px; font-weight: bold; color: #0f172a; margin: 0; }
              .subtitle { font-size: 14px; color: #64748b; margin-top: 4px; }
              .summary-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; margin-bottom: 40px; }
              .card { background: #f8fafc; padding: 16px; border-radius: 8px; border: 1px solid #e2e8f0; }
              .card-label { font-size: 10px; font-weight: bold; color: #64748b; text-transform: uppercase; margin-bottom: 4px; }
              .card-value { font-size: 18px; font-weight: bold; color: #0f172a; }
              .section-title { font-size: 16px; font-weight: bold; margin-bottom: 12px; border-left: 4px solid #8a6a1f; padding-left: 10px; }
              table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
              th { text-align: left; font-size: 12px; color: #64748b; text-transform: uppercase; border-bottom: 2px solid #e2e8f0; padding: 10px 5px; }
              td { padding: 10px 5px; font-size: 12px; border-bottom: 1px solid #f1f5f9; }
              .text-right { text-align: right; }
              .footer { text-align: center; font-size: 10px; color: #94a3b8; margin-top: 50px; }
            </style>
          </head>
          <body>
            <div class="header">
              <h1 class="title">${t('financial.title') || 'Laporan Keuangan'}</h1>
              <p class="subtitle">${(months[selectedMonth] || '').toUpperCase()} ${selectedYear}</p>
            </div>
            
            <div class="summary-grid">
              <div class="card">
                <div class="card-label">${data?.isAgentView ? 'KOMISI SAYA' : 'NET OWNER'}</div>
                <div class="card-value">${formatCurrency(data?.summary?.netIncome)}</div>
              </div>
              <div class="card">
                <div class="card-label">${data?.isAgentView ? (t('financial.totalBilling') || 'TOTAL PENAGIHAN') : (t('financial.revenue') || 'TOTAL REVENUE')}</div>
                <div class="card-value">${formatCurrency(data?.summary?.totalRevenue)}</div>
              </div>
              ${data?.isAgentView ? `
                <div class="card">
                  <div class="card-label">PENDAPATAN ADMIN</div>
                  <div class="card-value">${formatCurrency((data?.summary?.totalRevenue || 0) - (data?.summary?.totalCommissions || 0))}</div>
                </div>
              ` : `
                <div class="card">
                  <div class="card-label">KOMISI TEKNISI</div>
                  <div class="card-value">${formatCurrency(data?.summary?.totalCommissions)}</div>
                </div>
              `}
            </div>

            ${!data?.isAgentView && data?.staffBreakdown?.length > 0 ? `
              <h2 class="section-title">${t('financial.staffPerformance') || 'Performa Staff'}</h2>
              <table>
                <thead>
                  <tr>
                    <th>Staff</th>
                    <th class="text-right">Trx</th>
                    <th class="text-right">Gross</th>
                    <th class="text-right">Comm</th>
                    <th class="text-right">Net</th>
                  </tr>
                </thead>
                <tbody>
                  ${data.staffBreakdown.map((s: any) => `
                    <tr>
                      <td>${s.name || s.username}</td>
                      <td class="text-right">${s.count}</td>
                      <td class="text-right">${formatCurrency(s.revenue || 0)}</td>
                      <td class="text-right">-${formatCurrency(s.commission || 0)}</td>
                      <td class="text-right">${formatCurrency((s.revenue || 0) - (s.commission || 0))}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            ` : ''}

            <h2 class="section-title">${t('financial.allPayments') || 'Detail Pembayaran'}</h2>
            <table>
              <thead>
                <tr>
                  <th>Pelanggan</th>
                  <th class="text-right">Jumlah</th>
                  <th class="text-right">Tanggal</th>
                </tr>
              </thead>
              <tbody>
                ${(data?.allPayments || []).map((p: any) => `
                  <tr>
                    <td>${p.customerName}</td>
                    <td class="text-right">${formatCurrency(p.amount)}</td>
                    <td class="text-right">${new Date(p.date).toLocaleDateString()}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>

            <div class="footer">
              <p>Generated by Buroq App on ${new Date().toLocaleString('id-ID')}</p>
            </div>
          </body>
        </html>
      `;
      
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
    } catch (error: any) {
      showAlert({ title: 'Gagal', message: error.message || 'Gagal generate PDF', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = async () => {
    if (!data) return;
    setPrinting(true);
    try {
      await printReport(months[selectedMonth], selectedYear, data);
      showAlert({ title: t('common.success') || 'Berhasil', message: t('financial.printSuccess') || 'Laporan berhasil dicetak', type: 'success' });
    } catch (error: any) {
      showAlert({ title: t('financial.printError') || 'Gagal Cetak', message: error.message || 'Pastikan printer sudah terhubung', type: 'error' });
    } finally {
      setPrinting(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat(language === 'id' ? 'id-ID' : 'en-US', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(amount || 0).replace('IDR', 'Rp').replace('Rp ', 'Rp ');
  };

  const SummaryCard = ({ title, amount, color, icon: Icon, isPrimary }: any) => (
    <View style={[styles.summaryCard, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : 'rgba(255, 255, 255, 0.9)', borderColor: GOLD_BORDER }, isPrimary && (isDark ? { backgroundColor: alpha(palette.brand500, 0.22), borderColor: palette.brand500 } : styles.summaryCardPrimary)]}>
      <View style={[styles.iconBox, { backgroundColor: isPrimary ? 'rgba(255,255,255,0.2)' : color + '15' }]}>
        <Icon size={18} color={isPrimary ? '#ffffff' : color} />
      </View>
      <Text style={[styles.cardLabel, { color: colors.textSecondary }, { color: isDark ? palette.brand400 : COLORS.slate[500] }, isPrimary && { color: 'rgba(255,255,255,0.9)' }]}>{title}</Text>
      <Text style={[styles.cardValue, isPrimary ? { color: colors.textOnPrimary } : { color: isDark ? '#ffffff' : color }]}>{formatCurrency(amount)}</Text>
    </View>
  );

  const renderHeader = () => (
    <View style={styles.headerSpacer}>
      <View style={styles.summaryGrid}>
        <View style={{ width: '100%', marginBottom: 12 }}>
          <SummaryCard 
            title={data?.isAgentView ? 'KOMISI SAYA' : 'NET OWNER'} 
            amount={data?.summary?.netIncome} 
            color="#ffffff" 
            icon={TrendingUp}
            isPrimary
          />
        </View>
        <View style={{ width: '48%' }}>
          <SummaryCard 
            title={data?.isAgentView ? (t('financial.totalBilling') || 'TOTAL PENAGIHAN') : (t('financial.revenue') || 'TOTAL REVENUE')} 
            amount={data?.summary?.totalRevenue} 
            color={COLORS.primary} 
            icon={DollarSign}
          />
        </View>
        <View style={{ width: '48%' }}>
          <SummaryCard 
            title={t('financial.unpaid_tagihan') || 'BELUM BAYAR'} 
            amount={data?.summary?.totalUnpaid} 
            color={COLORS.error} 
            icon={Clock}
          />
        </View>
        {data?.isAgentView && (
          <View style={{ width: '100%', marginTop: 12 }}>
             <SummaryCard 
                title={'PENDAPATAN ADMIN'} 
                amount={(data?.summary?.totalRevenue || 0) - (data?.summary?.totalCommissions || 0)} 
                color={COLORS.primary} 
                icon={DollarSign}
             />
          </View>
        )}
        {!data?.isAgentView && (
          <>
            <View style={{ width: '100%', marginTop: 12 }}>
               <SummaryCard 
                  title={t('financial.expenses') || 'PENGELUARAN (KOMISI)'} 
                  amount={data?.summary?.totalCommissions} 
                  color={COLORS.error} 
                  icon={ArrowDownRight}
               />
            </View>
          </>
        )}
      </View>

      {/* Body Action Buttons - Move here from absolute top */}
      <View style={styles.bodyActionsGrid}>
        <TouchableOpacity style={[styles.bodyActionButton, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: isDark ? GOLD_BORDER : 'rgba(0,0,0,0.03)' }]} onPress={handleDownloadPDF}>
          <View style={[styles.bodyActionIcon, { backgroundColor: COLORS.primary + '15' }]}>
            <Download size={22} color={COLORS.primary} />
          </View>
          <View style={styles.bodyActionTextContainer}>
             <Text style={[styles.bodyActionTitle, { color: colors.text }, { color: colors.text }]}>{t('financial.downloadPdf') || 'Download PDF'}</Text>
             <Text style={[styles.bodyActionSubtitle, { color: colors.textMuted }, { color: isDark ? palette.brand400 : COLORS.slate[400] }]}>{t('financial.saveSharePdf') || 'Simpan & Bagikan Laporan'}</Text>
          </View>
          <ChevronRight size={18} color={COLORS.slate[300]} />
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.bodyActionButton, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: isDark ? GOLD_BORDER : 'rgba(0,0,0,0.03)' }, printing && { opacity: 0.7 }]} 
          onPress={handlePrint} 
          disabled={printing}
        >
          <View style={[styles.bodyActionIcon, { backgroundColor: COLORS.success + '15' }]}>
            {printing ? <ActivityIndicator size="small" color={COLORS.success} /> : <Printer size={22} color={COLORS.success} />}
          </View>
          <View style={styles.bodyActionTextContainer}>
             <Text style={[styles.bodyActionTitle, { color: colors.text }, { color: colors.text }]}>{t('financial.printThermal') || 'Cetak Thermal'}</Text>
             <Text style={[styles.bodyActionSubtitle, { color: colors.textMuted }, { color: isDark ? palette.brand400 : COLORS.slate[400] }]}>{t('financial.printViaBluetooth') || 'Cetak struk via Bluetooth'}</Text>
          </View>
          <ChevronRight size={18} color={COLORS.slate[300]} />
        </TouchableOpacity>
      </View>

      {!data?.isAgentView && data?.staffBreakdown?.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Users size={18} color={colors.text} />
            <Text style={[styles.sectionTitle, { color: colors.text }, { color: colors.text }]}>{t('financial.staffPerformance') || 'Performa Staff'}</Text>
          </View>
          <View style={[styles.glassCard, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : 'rgba(255, 255, 255, 0.9)', borderColor: GOLD_BORDER }]}>
            <View style={[styles.tableHeader, { borderBottomColor: GOLD_DIVIDER }]}>
              <Text style={[styles.tableHeadText, { color: colors.textMuted }, { flex: 1.8 }]}>{t('financial.staff') || 'Staff'}</Text>
              <Text style={[styles.tableHeadText, { color: colors.textMuted }, { flex: 0.6, textAlign: 'center' }]}>Trx</Text>
              <Text style={[styles.tableHeadText, { color: colors.textMuted }, { flex: 1.2, textAlign: 'right' }]}>{t('financial.gross') || 'Gross'}</Text>
              <Text style={[styles.tableHeadText, { color: colors.textMuted }, { flex: 1.2, textAlign: 'right' }]}>{t('financial.commission') || 'Comm'}</Text>
              <Text style={[styles.tableHeadText, { color: colors.textMuted }, { flex: 1.2, textAlign: 'right' }]}>Net</Text>
            </View>
            {(data?.staffBreakdown || []).map((s: any, i: number) => (
              <View key={i} style={[styles.tableRow, i === (data?.staffBreakdown?.length || 0) - 1 && { borderBottomWidth: 0 }]}>
                <Text style={[styles.tableCellName, { color: colors.text }, { flex: 1.8, fontSize: 12, color: colors.text }]} numberOfLines={1}>{s.name || s.username}</Text>
                <Text style={[styles.tableCellText, { color: colors.textSecondary }, { flex: 0.6, textAlign: 'center', fontSize: 12, color: isDark ? palette.neutral300 : COLORS.slate[600] }]}>{s.count || 0}</Text>
                <Text style={[styles.tableCellText, { color: colors.textSecondary }, { flex: 1.2, textAlign: 'right', fontSize: 12, color: isDark ? palette.neutral300 : COLORS.slate[600] }]}>{((s.revenue || 0)/1000).toFixed(0)}k</Text>
                <Text style={[styles.tableCellText, { color: colors.textSecondary }, { flex: 1.2, textAlign: 'right', fontSize: 12, color: COLORS.error }]}>-{((s.commission || 0)/1000).toFixed(0)}k</Text>
                <Text style={[styles.tableCellProfit, { flex: 1.2, textAlign: 'right', fontSize: 12 }]}>
                  {(( (s.revenue || 0) - (s.commission || 0) )/1000).toFixed(0)}k
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

      <View style={styles.sectionHeader}>
        <FileText size={18} color={colors.text} />
        <Text style={[styles.sectionTitle, { color: colors.text }, { color: colors.text }]}>{t('financial.allPayments') || 'Detail Pembayaran'}</Text>
      </View>
    </View>
  );

  const renderPaymentItem = ({ item }: { item: any }) => (
    <View style={[styles.paymentCard, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : 'rgba(255, 255, 255, 0.95)', borderColor: GOLD_BORDER }]}>
      <View style={styles.paymentMain}>
        <View style={styles.paymentLeft}>
          <View style={[styles.statusIcon, { backgroundColor: item.status === 'completed' ? (isDark ? alpha(palette.success500, 0.2) : palette.success100) : item.status === 'postponed' ? (isDark ? alpha(palette.warning500, 0.2) : palette.warning100) : (isDark ? alpha(palette.danger500, 0.2) : palette.neutral200) }]}>
            {item.status === 'completed' ? <CheckCircle2 size={16} color={COLORS.success} /> : <Clock size={16} color={item.status === 'postponed' ? palette.warning500 : COLORS.error} />}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.customerName, { color: colors.text }, { color: colors.text }]} numberOfLines={1}>{item.customerName}</Text>
            <Text style={[styles.customerUser, { color: colors.textSecondary }, { color: isDark ? palette.brand400 : COLORS.slate[500] }]}>
              {item.invoiceNumber ? `${item.invoiceNumber} • ` : ''}{item.username}{item.status === 'postponed' ? ' • DITUNDA' : ''}
            </Text>
          </View>
        </View>
        <View style={styles.paymentRight}>
          <Text style={[styles.paymentAmount, { color: colors.gold }, item.status !== 'completed' && { color: COLORS.error }]}>
            {formatCurrency(item.amount)}
          </Text>
          <Text style={[styles.paymentDate, { color: colors.textMuted }, { color: colors.textMuted }]}>
            {new Date(item.date).toLocaleDateString(language === 'id' ? 'id-ID' : 'en-US', { day: '2-digit', month: 'short' })}
          </Text>
        </View>
      </View>
      <View style={[styles.paymentFooter, { borderTopColor: isDark ? GOLD_DIVIDER : 'rgba(0,0,0,0.03)' }]}>
        <View style={styles.footerItem}>
          <Users size={12} color={COLORS.slate[400]} />
          <Text style={[styles.footerText, { color: colors.textMuted }, { color: colors.textMuted }]}>{item.agentName || '-'}</Text>
        </View>
        <View style={styles.footerItem}>
          <PieChart size={12} color={COLORS.slate[400]} />
          <Text style={[styles.footerText, { color: colors.textMuted }, { color: colors.textMuted }]}>{item.method || 'Cash'}</Text>
        </View>
      </View>
    </View>
  );

  // Group payments
  const paidPayments = data?.allPayments?.filter((p: any) => p.status === 'completed') || [];
  const unpaidPayments = data?.allPayments?.filter((p: any) => p.status !== 'completed') || [];

  const groupedData = [
    { type: 'header' },
    { type: 'section_title', title: t('financial.paid') || 'LUNAS (MASUK)', count: paidPayments.length, color: COLORS.success },
    ...paidPayments.map((p: any) => ({ ...p, type: 'payment' })),
    { type: 'section_title', title: t('financial.unpaid_tagihan') || 'TAGIHAN (PENDING)', count: unpaidPayments.length, color: COLORS.error },
    ...unpaidPayments.map((p: any) => ({ ...p, type: 'payment' }))
  ];

  return (
    <CyberGlowBackground style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <GradientHeader 
        title={t('financial.title') || 'Laporan Keuangan'}
        onBackPress={() => goBackSafe(navigation, { name: 'Home', params: { screen: 'DashboardTab' } })}
      />

      {/* Month & Year Selectors (Dropdowns) */}
      <View style={[styles.filterBar, { backgroundColor: isDark ? alpha(palette.neutral900, 0.65) : 'rgba(255,255,255,0.8)', borderBottomColor: isDark ? GOLD_DIVIDER : 'rgba(0,0,0,0.05)' }]}>
        <View style={styles.dropdownContainer}>
           <TouchableOpacity 
             style={[styles.dropdownButton, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: isDark ? GOLD_BORDER : 'rgba(0,0,0,0.05)' }]} 
             onPress={() => setYearModalVisible(true)}
           >
             <View style={styles.dropdownIconBox}>
                <Calendar size={16} color={COLORS.primary} />
             </View>
             <Text style={[styles.dropdownText, { color: colors.textSecondary }, { color: colors.text }]}>{selectedYear}</Text>
             <ChevronDown size={18} color={COLORS.slate[400]} />
           </TouchableOpacity>

           <TouchableOpacity 
             style={[styles.dropdownButton, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: isDark ? GOLD_BORDER : 'rgba(0,0,0,0.05)' }]} 
             onPress={() => setMonthModalVisible(true)}
           >
             <View style={styles.dropdownIconBox}>
                <CalendarIcon size={16} color={COLORS.primary} />
             </View>
             <Text style={[styles.dropdownText, { color: colors.textSecondary }, { color: colors.text }]}>{months[selectedMonth]}</Text>
             <ChevronDown size={18} color={COLORS.slate[400]} />
           </TouchableOpacity>
        </View>
      </View>

      {/* Selectors Modals */}
      <Modal visible={monthModalVisible} transparent animationType="fade">
        <TouchableWithoutFeedback onPress={() => setMonthModalVisible(false)}>
          <View style={[styles.modalOverlay, { backgroundColor: isDark ? 'rgba(0,0,0,0.75)' : 'rgba(0,0,0,0.45)' }]}>
            <View style={[styles.modalContent, { backgroundColor: isDark ? palette.neutral900 : '#ffffff', borderColor: isDark ? alpha(palette.brand500, 0.3) : GOLD_BORDER, borderWidth: isDark ? 1 : 0 }]}>
              <Text style={[styles.modalTitle, { color: colors.text }, { color: colors.text }]}>{t('financial.selectMonth') || 'Pilih Bulan'}</Text>
              <ScrollView style={{ maxHeight: 400 }}>
                {months.map((m, i) => (
                  <TouchableOpacity 
                    key={m} 
                    style={[
      styles.modalOption,
      { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : palette.neutral50, borderColor: GOLD_BORDER, borderWidth: 1 },
      selectedMonth === i && (isDark ? { backgroundColor: alpha(palette.brand500, 0.2), borderColor: palette.brand500 } : styles.modalOptionActive)
    ]} 
                    onPress={() => {
                      setSelectedMonth(i);
                      setMonthModalVisible(false);
                    }}
                  >
                    <Text style={[
      styles.modalOptionText,
      { color: isDark ? '#ffffff' : COLORS.slate[700] },
      selectedMonth === i && (isDark ? { color: colors.gold, fontWeight: '800' } : styles.modalOptionActiveText)
    ]}>{m}</Text>
                    {selectedMonth === i && <CheckCircle2 size={18} color={COLORS.primary} />}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      <Modal visible={yearModalVisible} transparent animationType="fade">
        <TouchableWithoutFeedback onPress={() => setYearModalVisible(false)}>
          <View style={[styles.modalOverlay, { backgroundColor: isDark ? 'rgba(0,0,0,0.75)' : 'rgba(0,0,0,0.45)' }]}>
            <View style={[styles.modalContent, { backgroundColor: isDark ? palette.neutral900 : '#ffffff', borderColor: isDark ? alpha(palette.brand500, 0.3) : GOLD_BORDER, borderWidth: isDark ? 1 : 0 }]}>
              <Text style={[styles.modalTitle, { color: colors.text }, { color: colors.text }]}>{t('financial.selectYear') || 'Pilih Tahun'}</Text>
              <ScrollView>
                {years.map(y => (
                  <TouchableOpacity 
                    key={y} 
                    style={[
      styles.modalOption,
      { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : palette.neutral50, borderColor: GOLD_BORDER, borderWidth: 1 },
      selectedYear === y && (isDark ? { backgroundColor: alpha(palette.brand500, 0.2), borderColor: palette.brand500 } : styles.modalOptionActive)
    ]} 
                    onPress={() => {
                      setSelectedYear(y);
                      setYearModalVisible(false);
                    }}
                  >
                    <Text style={[
      styles.modalOptionText,
      { color: isDark ? '#ffffff' : COLORS.slate[700] },
      selectedYear === y && (isDark ? { color: colors.gold, fontWeight: '800' } : styles.modalOptionActiveText)
    ]}>{y}</Text>
                    {selectedYear === y && <CheckCircle2 size={18} color={COLORS.primary} />}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {loading && !refreshing ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }, { color: colors.textSecondary }]}>Memuat data...</Text>
        </View>
      ) : (
        <FlatList
          data={groupedData}
          keyExtractor={(item, index) => index.toString()}
          renderItem={({ item }: any) => {
            if (item.type === 'header') return renderHeader();
            if (item.type === 'section_title') return (
              <View style={styles.listSectionHeader}>
                <View style={[styles.sectionCountBadge, { backgroundColor: item.color + '15' }]}>
                  <Text style={[styles.sectionCountText, { color: item.color }]}>{item.count}</Text>
                </View>
                <Text style={[styles.listSectionTitle, { color: item.color }]}>{item.title}</Text>
              </View>
            );
            return renderPaymentItem({ item });
          }}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <PieChart size={64} color={colors.textSecondary} />
              <Text style={[styles.emptyText, { color: colors.textMuted }, { color: colors.textMuted }]}>{t('financial.noData') || 'Tidak ada data untuk periode ini'}</Text>
            </View>
          }
        />
      )}
    </CyberGlowBackground>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  filterBar: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  dropdownContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  dropdownButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: 'rgba(0,0,0,0.05)',
    gap: 10,
  },
  dropdownIconBox: {
    width: 32,
    height: 32,
    borderRadius: 6,
    backgroundColor: COLORS.primary + '10',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dropdownText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
    color: colors.textSecondary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 6,
    padding: 20,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 16,
    textAlign: 'center',
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 6,
    marginBottom: 4,
  },
  modalOptionActive: {
    backgroundColor: COLORS.primary + '08',
  },
  modalOptionText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  modalOptionActiveText: {
    color: colors.gold,
    fontWeight: '800',
  },
  bodyActionsGrid: {
    marginBottom: 24,
    gap: 12,
  },
  bodyActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 14,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: 'rgba(0,0,0,0.03)',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.03,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  bodyActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  bodyActionTextContainer: {
    flex: 1,
  },
  bodyActionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 2,
  },
  bodyActionSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '600',
  },
  listContent: {
    padding: 20,
    paddingTop: 10,
    paddingBottom: 40,
  },
  headerSpacer: {
    marginBottom: 20,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 20,
  },
  summaryCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    padding: 16,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: GOLD_BORDER,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  summaryCardPrimary: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOpacity: 0.18,
    elevation: 6,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  cardValue: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  section: {
    marginBottom: 28,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
    marginTop: 12,
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.3,
  },
  glassCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 6,
    padding: 16,
    borderWidth: 1.5,
    borderColor: GOLD_BORDER,
  },
  tableHeader: {
    flexDirection: 'row',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: GOLD_DIVIDER,
    marginBottom: 8,
  },
  tableHeadText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.03)',
    alignItems: 'center',
  },
  tableCellName: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
  },
  tableCellText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  tableCellProfit: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.success,
  },
  listSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 24,
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  listSectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sectionCountBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    minWidth: 28,
    alignItems: 'center',
  },
  sectionCountText: {
    fontSize: 12,
    fontWeight: '800',
  },
  paymentCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 6,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
  },
  paymentMain: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  paymentLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statusIcon: {
    width: 32,
    height: 32,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  customerName: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.3,
  },
  customerUser: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
    marginTop: 2,
  },
  paymentRight: {
    alignItems: 'flex-end',
  },
  paymentAmount: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.gold,
    letterSpacing: -0.5,
  },
  paymentDate: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '700',
    marginTop: 4,
  },
  paymentFooter: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.03)',
    paddingTop: 12,
    justifyContent: 'space-between',
  },
  footerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  footerText: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '700',
  },
  emptyContainer: {
    alignItems: 'center',
    marginVertical: 60,
    gap: 16,
  },
  emptyText: {
    fontSize: 14,
    color: colors.textMuted,
    fontWeight: '600',
    textAlign: 'center',
  }
});

