import BottomSearchDock from '../components/BottomSearchDock';
import { goBackSafe } from '../utils/goBackSafe';
import React, { useMemo, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import TouchableOpacity from '../components/TouchableScale';
import { ClipboardList, Wifi, WifiOff, Clock, Search, Filter } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/client';
import GradientHeader from '../components/GradientHeader';
import { useTheme } from '../context/ThemeContext';
import CyberGlowBackground from '../components/CyberGlowBackground';
import { resolveUrl } from '../utils/url';
import { TextInput, StatusBar, Platform } from 'react-native';

import { palette, alpha, GOLD_BORDER } from '../theme/palette';
export default function LogsScreen() {
  const { isDark, colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation();
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchLogs = async () => {
    try {
      const response = await apiClient.get('/api/logs');
      setLogs(response.data);
    } catch (error) {
      console.error('Failed to fetch logs', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchLogs();
    const interval = setInterval(fetchLogs, 30000); // Auto refresh every 30s
    return () => clearInterval(interval);
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchLogs();
  };

  const filteredLogs = logs.filter(log => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      (log.username && log.username.toLowerCase().includes(search)) ||
      (log.message && log.message.toLowerCase().includes(search))
    );
  });

  const renderItem = ({ item }: { item: any }) => {
    const isConnected = item.status === 'connected';
    
    return (
      <View style={[styles.logItem, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: GOLD_BORDER }]}>
        <View style={[styles.statusIcon, { backgroundColor: isConnected ? (isDark ? alpha(palette.success500, 0.18) : palette.neutral50) : (isDark ? alpha(palette.danger500, 0.18) : palette.neutral100) }]}>
          {isConnected ? <Wifi size={18} color={palette.success500} /> : <WifiOff size={18} color={palette.danger500} />}
        </View>
        <View style={styles.logDetails}>
          <View style={styles.logHeader}>
            <Text style={[styles.username, { color: colors.text }, { color: colors.text }]}>{item.username || t('common.system')}</Text>
            <View style={styles.timeWrapper}>
              <Clock size={10} color={colors.gold} />
              <Text style={[styles.timeText, { color: colors.gold }, { color: colors.gold }]}>
                {new Date(item.time).toLocaleTimeString(language === 'id' ? 'id-ID' : 'en-US', { hour: '2-digit', minute: '2-digit', hour12: language === 'en' })}
              </Text>
            </View>
          </View>
          <Text style={[styles.message, { color: colors.gold }, { color: colors.textSecondary }]}>{item.message}</Text>
          <Text style={[styles.dateText, { color: colors.gold }, { color: colors.gold }]}>
            {new Date(item.time).toLocaleDateString(language === 'id' ? 'id-ID' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <CyberGlowBackground style={styles.container}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <GradientHeader 
        title={t('logs.title')}
        subtitle={t('logs.subtitle')}
        role={user?.role?.toUpperCase()}
        userAvatar={resolveUrl(user?.avatar)}
        onBackPress={() => goBackSafe(navigation, { name: 'Home', params: { screen: 'DashboardTab' } })}
      />

      <View style={styles.searchContainer}>
        <TouchableOpacity onPress={onRefresh} style={[styles.refreshBtn, { backgroundColor: isDark ? alpha(palette.brand600, 0.18) : palette.neutral100, borderColor: isDark ? alpha(palette.brand500, 0.35) : palette.brand100 }]}>
          <ClipboardList size={22} color={colors.gold} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.gold} />
        </View>
      ) : (
        <FlatList
          data={filteredLogs}
          renderItem={renderItem}
          keyExtractor={(item, index) => item.id || index.toString()}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[palette.brand600]} />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <ClipboardList size={48} color={palette.neutral300} />
              <Text style={[styles.emptyTitle, { color: colors.text }, { color: colors.text }]}>{t('logs.noLogs')}</Text>
              <Text style={[styles.emptyText, { color: colors.gold }, { color: colors.gold }]}>{t('logs.noLogsDesc')}</Text>
            </View>
          }
        />
      )}
      {/* Pencarian di bawah: naik mengikuti keyboard */}
      <BottomSearchDock>
        <View style={[styles.searchBar, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: GOLD_BORDER }]}>
          <Search size={20} color={colors.gold} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }, { color: colors.text }]}
            placeholder={t('systemUsers.searchPlaceholder')}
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
    backgroundColor: palette.neutral100,
    paddingHorizontal: 16,
    borderRadius: 6,
    height: 52,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 15,
    color: colors.text,
    fontWeight: '600',
  },
  refreshBtn: {
    width: 52,
    height: 52,
    borderRadius: 8,
    backgroundColor: palette.neutral100,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: palette.brand100,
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
  logItem: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 6,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1.2,
    borderColor: GOLD_BORDER,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.03,
        shadowRadius: 10,
      },
      android: {
        elevation: 1.5,
      },
    }),
  },
  statusIcon: {
    width: 48,
    height: 48,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  logDetails: {
    flex: 1,
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  username: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
  },
  timeWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timeText: {
    fontSize: 12,
    color: colors.gold,
    fontWeight: '700',
  },
  message: {
    fontSize: 13,
    color: colors.gold,
    marginBottom: 10,
    lineHeight: 18,
    fontWeight: '500',
  },
  dateText: {
    fontSize: 12,
    color: colors.gold,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 120,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
    marginTop: 20,
    letterSpacing: -0.5,
  },
  emptyText: {
    fontSize: 14,
    color: colors.gold,
    textAlign: 'center',
    paddingHorizontal: 40,
    marginTop: 10,
    lineHeight: 20,
    fontWeight: '500',
  }
});
