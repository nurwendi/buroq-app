import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import LaunchAnimation from './src/components/LaunchAnimation';
import PrintingOverlay from './src/components/PrintingOverlay';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { LanguageProvider } from './src/context/LanguageContext';
import { AlertProvider } from './src/context/AlertContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import Navigation from './src/navigation';
import { requestInitialPermissions } from './src/utils/permissions';
import { useAuth } from './src/context/AuthContext';
import { usePushNotifications } from './src/hooks/usePushNotifications';
import apiClient from './src/api/client';
import { registerBackgroundNotificationTask } from './src/utils/BackgroundService';
import { AppUpdateChecker } from './src/components/AppUpdateChecker';
import {
  navigationRef,
  setNotificationAuthReady,
  flushPendingNotificationNavigation,
} from './src/navigation/navigationRef';

const PushTokenHandler = () => {
  const { user, token } = useAuth();
  const { expoPushToken } = usePushNotifications();

  useEffect(() => {
    setNotificationAuthReady(Boolean(user));
  }, [user]);

  useEffect(() => {
    if (user && token && expoPushToken?.data) {
      apiClient.post('/api/user/push-token', { expoPushToken: expoPushToken.data })
        .catch((err: any) => console.error('Failed to update push token', err));
    }
  }, [user, token, expoPushToken]);

  return null;
};

const ThemedNavigationContainer = () => {
  const { isDark, colors } = useTheme();

  const baseTheme = isDark ? DarkTheme : DefaultTheme;
  const customNavigationTheme = {
    ...baseTheme,
    dark: isDark,
    colors: {
      ...baseTheme.colors,
      background: colors.background,
      card: colors.card,
      text: colors.text,
      border: colors.border,
      primary: colors.primary,
      notification: colors.accent,
    },
  };

  return (
    <NavigationContainer
      ref={navigationRef}
      theme={customNavigationTheme}
      onReady={() => flushPendingNotificationNavigation()}
    >
      <Navigation />
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </NavigationContainer>
  );
};

export default function App() {
  useEffect(() => {
    requestInitialPermissions();
    registerBackgroundNotificationTask(5); // 5 minutes interval approved by user
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AuthProvider>
            <LanguageProvider>
              <AlertProvider>
                <PushTokenHandler />
                <AppUpdateChecker appId="manager" />
                <ThemedNavigationContainer />
                <PrintingOverlay />
              </AlertProvider>
            </LanguageProvider>
          </AuthProvider>
        </ThemeProvider>
      </SafeAreaProvider>
      <LaunchAnimation title="Buroq Manager" subtitle="BUROQ SARANA INFORMATIKA" />
    </GestureHandlerRootView>
  );
}
