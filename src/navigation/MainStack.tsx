import { onLiveEvent } from '../utils/liveEvents';
import React, { useEffect, useRef, useState } from 'react';
import { Linking, Animated, AppState } from 'react-native';
import apiClient from '../api/client';
import TouchableScale from '../components/TouchableScale';
import ScreenErrorBoundary from '../components/ScreenErrorBoundary';
import { useNavigation } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Home, Users, LayoutGrid, MessageSquare, Settings, ScanLine, LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import ScanScreen from '../screens/ScanScreen';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import MenuScreen from '../screens/MenuScreen';
import RouterManagementScreen from '../screens/RouterManagementScreen';

import DashboardScreen from '../screens/DashboardScreen';
import CustomerListScreen from '../screens/CustomerListScreen';
import SettingsScreen from '../screens/SettingsScreen';
import BillingScreen from '../screens/BillingScreen';
import CommunicationScreen from '../screens/CommunicationScreen';
import SystemUsersScreen from '../screens/SystemUsersScreen';
import CustomerDetailScreen from '../screens/CustomerDetailScreen';
import CustomerFormScreen from '../screens/CustomerFormScreen';
import PaymentFormScreen from '../screens/PaymentFormScreen';
import PaymentHistoryScreen from '../screens/PaymentHistoryScreen';
import BillingSummaryScreen from '../screens/BillingSummaryScreen';
import AllUsersScreen from '../screens/AllUsersScreen';
import FinancialReportScreen from '../screens/FinancialReportScreen';
import PaymentGatewaySettingsScreen from '../screens/PaymentGatewaySettingsScreen';
import UnpaidBillsScreen from '../screens/UnpaidBillsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import SystemSettingsScreen from '../screens/SystemSettingsScreen';
import NasManagementScreen from '../screens/NasManagementScreen';
import ChangePasswordScreen from '../screens/ChangePasswordScreen';
import ServerSettingsScreen from '../screens/ServerSettingsScreen';
import AboutScreen from '../screens/AboutScreen';
import PppoeProfilesScreen from '../screens/PppoeProfilesScreen';
import NotificationScreen from '../screens/NotificationScreen';
import BroadcastScreen from '../screens/BroadcastScreen';
import GenieAcsScreen from '../screens/GenieAcsScreen';
import SuperadminCustomerListScreen from '../screens/SuperadminCustomerListScreen';
import PendingRegistrationsScreen from '../screens/PendingRegistrationsScreen';
import TicketScreen from '../screens/TicketScreen';
import PppoeNotifyScreen from '../screens/PppoeNotifyScreen';
import ChatScreen from '../screens/ChatScreen';
import TicketDetailScreen from '../screens/TicketDetailScreen';
import MapScreen from '../screens/MapScreen';

import { palette } from '../theme/palette';
function AnimatedTabIcon({
  Icon,
  color,
  size,
  focused,
}: {
  Icon: LucideIcon;
  color: string;
  size: number;
  focused: boolean;
}) {
  const scale = useRef(new Animated.Value(focused ? 1.12 : 1)).current;
  const translateY = useRef(new Animated.Value(focused ? -2 : 0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: focused ? 1.14 : 1,
        speed: 24,
        bounciness: 9,
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: focused ? -2 : 0,
        speed: 24,
        bounciness: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, [focused, scale, translateY]);

  return (
    <Animated.View style={{ transform: [{ scale }, { translateY }] }}>
      <Icon size={size} color={color} />
    </Animated.View>
  );
}

const Tab = createBottomTabNavigator();

// Layar tab yang bisa di-swipe kiri/kanan untuk pindah tab.
// Daftar pelanggan tidak dibungkus: di sana geser kiri/kanan sudah dipakai untuk pindah filter.
const DashboardTabScreen = DashboardScreen;
const MenuTabScreen = MenuScreen;
const EmptyTab = () => null;
const ChatTabScreen = ChatScreen;
const SettingsTabScreen = SettingsScreen;

function MainTabs() {
  const { isDark, colors } = useTheme();
  const { user } = useAuth();
  const { t } = useLanguage();
  const isCustomer = user?.role?.toLowerCase() === 'customer';
  const insets = useSafeAreaInsets();
  const [unreadChatCount, setUnreadChatCount] = useState(0);

  useEffect(() => {
    if (isCustomer) return;
    let mounted = true;
    const fetchUnreadChats = async () => {
      if (AppState.currentState !== 'active') return;
      try {
        const res = await apiClient.get('/api/chat/rooms?summary=1');
        if (!mounted) return;
        setUnreadChatCount(Number(res.data?.totalUnread) || 0);
      } catch {
        // silent
      }
    };
    fetchUnreadChats();
    const off = onLiveEvent('chat', () => { fetchUnreadChats(); });
    const timer = setInterval(fetchUnreadChats, 120000); // cadangan; pembaruan utama lewat saluran langsung
    return () => {
      mounted = false;
      off();
      clearInterval(timer);
    };
  }, [isCustomer]);

  return (
    <Tab.Navigator
      screenLayout={({ children, route }: any) => <ScreenErrorBoundary name={route?.name}>{children}</ScreenErrorBoundary>}
      screenOptions={{
        headerShown: false,
        // Layar yang tidak terlihat dibekukan: thread JS lebih lega, animasi tetap mulus
        freezeOnBlur: true,
        tabBarHideOnKeyboard: true, // keyboard chat tidak tertutup dock
        // Tanpa efek ripple kotak Android; diganti animasi tekan halus
        tabBarButton: (props: any) => <DockButton {...props} />,
        tabBarActiveTintColor: colors.gold,
        tabBarInactiveTintColor: isDark ? palette.neutral400 : palette.neutral500,
        tabBarStyle: {
          backgroundColor: isDark ? '#000000' : '#ffffff',
          borderTopColor: isDark ? 'rgba(201,162,74,0.35)' : '#e8dcc0',
          height: 60 + Math.max(insets.bottom, 6),
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
      }}
    >
      <Tab.Screen
        name="DashboardTab"
        component={DashboardTabScreen}
        options={{
          tabBarLabel: t('sidebar.dashboard'),
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon Icon={Home} color={color} size={size} focused={focused} />
          ),
        }}
      />
      {!isCustomer && (
        <Tab.Screen
          name="CustomerListTab"
          component={CustomerListScreen}
          options={{
            tabBarLabel: t('sidebar.users'),
            tabBarIcon: ({ color, size, focused }) => (
              <AnimatedTabIcon Icon={Users} color={color} size={size} focused={focused} />
            ),
          }}
        />
      )}
      {isCustomer ? (
        <Tab.Screen
          name="MenuTab"
          component={MenuTabScreen}
          options={{
            tabBarLabel: t('sidebar.menu'),
            tabBarIcon: ({ color, size, focused }) => (
              <AnimatedTabIcon Icon={LayoutGrid} color={color} size={size} focused={focused} />
            ),
          }}
        />
      ) : (
        /* Tombol tengah: scan kode QR pelanggan (membuka kamera layar penuh) */
        <Tab.Screen
          name="ScanTab"
          component={EmptyTab}
          listeners={({ navigation }: any) => ({
            tabPress: (e: any) => { e.preventDefault(); navigation.navigate('Scan'); },
          })}
          options={{
            tabBarLabel: 'Scan',
            tabBarIcon: () => (
              <View style={{ width: 52, height: 52, borderRadius: 26, marginTop: -18, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: isDark ? '#0b0a08' : '#ffffff', elevation: 6 }}>
                <ScanLine size={26} color={isDark ? '#1c160c' : '#ffffff'} />
              </View>
            ),
          }}
        />
      )}
      {!isCustomer && (
        <Tab.Screen
          name="ChatTab"
          component={ChatTabScreen}
          options={{
            tabBarLabel: t('sidebar.chat') || 'Chat',
            tabBarBadge: unreadChatCount > 0 ? (unreadChatCount > 99 ? '99+' : unreadChatCount) : undefined,
            tabBarBadgeStyle: {
              backgroundColor: palette.danger500,
              color: colors.textOnPrimary,
              fontSize: 12,
              fontWeight: '800',
            },
            tabBarIcon: ({ color, size, focused }) => (
              <AnimatedTabIcon Icon={MessageSquare} color={color} size={size} focused={focused} />
            ),
          }}
        />
      )}
      <Tab.Screen
        name="SettingsDockTab"
        component={SettingsTabScreen}
        options={{
          tabBarLabel: t('sidebar.settings'),
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon Icon={Settings} color={color} size={size} focused={focused} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

/** Tombol dock bawah: animasi tekan halus, tanpa kotak ripple Android */
function DockButton({ children, style, onPress, onLongPress, accessibilityState, accessibilityLabel, testID }: any) {
  return (
    <TouchableScale
      style={style}
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="tab"
      accessibilityState={accessibilityState}
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      scaleTo={0.9}
      activeOpacity={0.9}
    >
      {children}
    </TouchableScale>
  );
}

const Stack = createNativeStackNavigator();

export default function MainStack() {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();

  useEffect(() => {
    const handleUrl = (url: string | null) => {
      if (url && url.includes('offline')) {
        navigation.navigate('CustomerList', { initialFilter: 'offline' });
      }
    };

    Linking.getInitialURL().then(handleUrl).catch(() => {});
    const sub = Linking.addEventListener('url', (event) => handleUrl(event.url));
    return () => sub.remove();
  }, [navigation]);

  return (
    <Stack.Navigator
      screenLayout={({ children, route }: any) => <ScreenErrorBoundary name={route?.name}>{children}</ScreenErrorBoundary>}
      screenOptions={{
        headerShown: false,
        // Layar yang tidak terlihat dibekukan: thread JS lebih lega, animasi tetap mulus
        freezeOnBlur: true,
        // Geser kiri/kanan dimatikan (bentrok dengan scroll di beberapa halaman); kembali lewat tombol/back
        gestureEnabled: false,
        contentStyle: { backgroundColor: colors.background },
        // Transisi native (thread UI): geser dari kanan, halus walau halaman berat
        animation: 'ios_from_right',
        animationDuration: 280,
      }}
    >
      <Stack.Screen name="Home" component={MainTabs} />
      <Stack.Screen name="CustomerList" component={CustomerListScreen} />
      <Stack.Screen name="CustomerDetail" component={CustomerDetailScreen} />
      <Stack.Screen name="CustomerForm" component={CustomerFormScreen} />
      <Stack.Screen name="BillingTab" component={BillingScreen} />
      <Stack.Screen name="Communication" component={CommunicationScreen} />
      <Stack.Screen name="SettingsTab" component={SettingsScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="SystemUsers" component={SystemUsersScreen} />
      <Stack.Screen name="AllUsers" component={AllUsersScreen} />
      <Stack.Screen name="PaymentForm" component={PaymentFormScreen} />
      <Stack.Screen name="Scan" component={ScanScreen} options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="PaymentHistory" component={PaymentHistoryScreen} />
      <Stack.Screen name="BillingSummary" component={BillingSummaryScreen} />
      <Stack.Screen name="PppoeNotify" component={PppoeNotifyScreen} />
      <Stack.Screen name="RouterManagement" component={RouterManagementScreen} />
      <Stack.Screen name="PppoeProfiles" component={PppoeProfilesScreen} />
      <Stack.Screen name="FinancialReport" component={FinancialReportScreen} />
      <Stack.Screen name="PaymentGatewaySettings" component={PaymentGatewaySettingsScreen} />
      <Stack.Screen name="UnpaidBills" component={UnpaidBillsScreen} />
      <Stack.Screen name="MapScreen" component={MapScreen} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="SystemSettings" component={SystemSettingsScreen} />
      <Stack.Screen name="NasManagement" component={NasManagementScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      <Stack.Screen name="ServerSettings" component={ServerSettingsScreen} />
      <Stack.Screen name="About" component={AboutScreen} />
      <Stack.Screen name="Notification" component={NotificationScreen} />
      <Stack.Screen name="Broadcast" component={BroadcastScreen} />
      <Stack.Screen name="GenieACS" component={GenieAcsScreen} />
      <Stack.Screen name="SuperadminCustomerList" component={SuperadminCustomerListScreen} />
      <Stack.Screen name="PendingRegistrations" component={PendingRegistrationsScreen} />
      <Stack.Screen name="Ticket" component={TicketScreen} />
      <Stack.Screen name="Chat" component={ChatScreen} />
      <Stack.Screen name="TicketDetail" component={TicketDetailScreen} />
    </Stack.Navigator>
  );
}
