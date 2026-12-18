import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions, Platform } from 'react-native';
import TouchableOpacity from './TouchableScale';
import { Modal } from 'react-native';
import { 
  X, 
  Home, 
  Users, 
  CreditCard, 
  Settings, 
  Activity, 
  Bell, 
  WifiOff, 
  Server, 
  Shield, 
  Database,
  Globe,
  FileText,
  ClipboardList
} from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { useNavigation } from '@react-navigation/native';
import Animated, { SlideInDown, SlideOutDown, Easing } from 'react-native-reanimated';
import { BlurView } from './LiteBlur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { palette, alpha, GOLD_BORDER } from '../theme/palette';
const { width } = Dimensions.get('window');

interface Props {
  visible: boolean;
  onClose: () => void;
}

export default function AppLauncherModal({ visible, onClose }: Props) {
  const { user } = useAuth();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { t } = useLanguage();
  const role = String(user?.role || 'customer').toLowerCase();

  // Similar to Web version launcher items
  const allItems = [
    { name: t('sidebar.dashboard'), icon: Home, nav: 'Home', roles: ['superadmin', 'admin', 'manager', 'partner', 'viewer', 'customer', 'staff', 'technician', 'agent'] },
    { name: t('monitor.title'), icon: Activity, nav: 'PppoeNotify', roles: ['superadmin', 'admin', 'manager', 'partner', 'staff', 'technician', 'agent'] },
    { name: t('menu.chat'), icon: ClipboardList, nav: 'Chat', roles: ['superadmin', 'admin', 'manager', 'partner', 'staff', 'technician', 'agent'] },
    { name: t('sidebar.billing'), icon: CreditCard, nav: 'BillingTab', roles: ['admin', 'manager', 'partner', 'staff', 'technician'] },
    { name: t('sidebar.reports'), icon: Activity, nav: 'FinancialReport', roles: ['superadmin', 'admin'] },
    { name: t('sidebar.users'), icon: Users, nav: 'CustomerList', roles: ['admin', 'manager', 'partner', 'viewer', 'staff', 'technician'] },
    { name: t('menu.allUsers'), icon: Globe, nav: 'AllUsers', roles: ['superadmin', 'admin'] },
    { name: t('menu.pppoeProfiles'), icon: Server, nav: 'PppoeProfiles', roles: ['admin', 'manager', 'superadmin'] },
    { name: t('menu.routerManagement'), icon: Server, nav: 'RouterManagement', roles: ['admin', 'manager', 'superadmin'] },
    { name: t('menu.systemUsers'), icon: Shield, nav: 'SystemUsers', roles: ['superadmin', 'admin'] },
    { name: t('menu.backupDb'), icon: Database, nav: null, roles: ['superadmin'] },
    { name: t('menu.invoice'), icon: FileText, nav: 'BillingTab', roles: ['superadmin'] },
    { name: t('sidebar.settings'), icon: Settings, nav: 'SettingsTab', roles: ['superadmin', 'admin', 'manager', 'partner', 'staff', 'technician'] },
    { name: t('sidebar.notification'), icon: Bell, nav: 'Notification', roles: ['superadmin', 'admin', 'manager', 'partner', 'staff', 'technician', 'customer'] },
  ];

  const visibleItems = allItems.filter(item => item.roles.includes(role));

  const handleNavigate = (navTarget: string | null) => {
    onClose();
    if (navTarget) {
      navigation.navigate(navTarget);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
        
        {visible && (
          <Animated.View 
            entering={SlideInDown.duration(400).easing(Easing.out(Easing.poly(4)))} 
            exiting={SlideOutDown.duration(300).easing(Easing.in(Easing.poly(4)))}
            style={styles.modalContentWrapper}
          >
            <BlurView intensity={90} tint={isDark ? "dark" : "light"} style={[styles.modalContent, { backgroundColor: isDark ? (Platform.OS === 'android' ? colors.card : alpha(palette.neutral900, 0.92)) : (Platform.OS === 'android' ? '#ffffff' : 'rgba(255, 255, 255, 0.85)'), borderColor: colors.border }, { paddingBottom: insets.bottom + 120 }]}>
            <View style={styles.header}>
              <Text style={[styles.title, { color: colors.text }, { color: colors.text }]}>{t('menu.applications')}</Text>
            </View>

            <View style={styles.gridContainer}>
              {visibleItems.map((item, index) => {
                const Icon = item.icon;
                return (
                  <TouchableOpacity 
                    key={index} 
                    style={styles.gridItem}
                    onPress={() => handleNavigate(item.nav)}
                  >
                    <View style={[styles.iconContainer, { backgroundColor: colors.subtle, borderColor: colors.border }]}>
                      <Icon size={32} color={colors.gold} />
                    </View>
                    <Text style={[styles.itemText, { color: colors.gold }, { color: colors.text }]} numberOfLines={1}>{item.name}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.footer}>
              <TouchableOpacity onPress={onClose} style={styles.bottomCloseButton}>
                <X size={28} color="#ffffff" />
              </TouchableOpacity>
              <Text style={[styles.closeText, { color: colors.gold }, { color: colors.gold }]}>{t('common.close')}</Text>
            </View>

            </BlurView>
          </Animated.View>
        )}
      </View>
    </Modal>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.1)', // Lighter backdrop for blur to show
  },
  modalContentWrapper: {
    width: '100%',
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 20,
  },
  modalContent: {
    paddingTop: 24,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 40 : 25,
    backgroundColor: 'rgba(255, 255, 255, 0.5)', // Translucent base for blur
    minHeight: Dimensions.get('window').height * 0.6,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
    paddingHorizontal: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  footer: {
    alignItems: 'center',
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 40 : 25, // Align with common dock position
    left: 0,
    right: 0,
  },
  bottomCloseButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: palette.neutral800,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 8,
    marginBottom: 8,
  },
  closeText: {
    fontSize: 12,
    color: colors.gold,
    fontWeight: '600',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
  },
  gridItem: {
    width: (width - 40) / 4, // 4 items per row
    alignItems: 'center',
    marginBottom: 24,
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.8)', // Glassy icon container
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    shadowColor: palette.brand500,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  itemText: {
    fontSize: 13, // Slightly larger
    color: colors.gold,
    fontWeight: '600',
    textAlign: 'center',
  }
});
