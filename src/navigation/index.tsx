import React from 'react';
import { createStackNavigator, TransitionPresets } from '@react-navigation/stack';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import LoginScreen from '../screens/LoginScreen';
import MainStack from './MainStack';
import { ActivityIndicator, View } from 'react-native';
import NativeNotificationHandler from '../components/NativeNotificationHandler';

const Stack = createStackNavigator();

export default function Navigation() {
  const { user, loading } = useAuth();
  const { colors } = useTheme();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <>
    <Stack.Navigator 
      screenOptions={{ 
        headerShown: false,
        cardStyle: { backgroundColor: colors.background },
        ...TransitionPresets.FadeFromBottomAndroid,
      }}
    >
      {user ? (
        <Stack.Screen name="Main" component={MainStack} />
      ) : (
        <Stack.Screen name="Login" component={LoginScreen} />
      )}
    </Stack.Navigator>
    <NativeNotificationHandler />
    </>
  );
}
