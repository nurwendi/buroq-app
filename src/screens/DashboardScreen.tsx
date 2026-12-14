import React from 'react';
import { useAuth } from '../context/AuthContext';
import AdminDashboardView from './Dashboard/AdminDashboardView';
import SuperadminDashboardView from './Dashboard/SuperadminDashboardView';
import StaffDashboardView from './Dashboard/StaffDashboardView';
import CustomerDashboardView from './Dashboard/CustomerDashboardView';
import { View, ActivityIndicator } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { COLORS } from '../constants/theme';

export default function DashboardScreen() {
  const { user, loading } = useAuth();
  const { colors } = useTheme();

  if (loading || !user) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  // Switch based on role
  const role = user.role?.toLowerCase();

  return (
    <View style={{ flex: 1 }}>
      {role === 'superadmin' ? (
        <SuperadminDashboardView />
      ) : role === 'admin' ? (
        <AdminDashboardView />
      ) : (role === 'manager' || role === 'staff' || role === 'agent' || role === 'partner' || role === 'technician' || role === 'editor' || role === 'viewer') ? (
        <StaffDashboardView />
      ) : (
        <CustomerDashboardView />
      )}
    </View>
  );
}
