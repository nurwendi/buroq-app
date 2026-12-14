import { NativeModules, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import apiClient from '../api/client';
import { CONFIG } from '../api/config';

import { getToken } from './tokenStorage';
const { WidgetBridge } = NativeModules;

export async function syncWidgetStats(total: number, online: number, offline: number) {
  if (Platform.OS !== 'android' || !WidgetBridge?.syncWidgetData) return;
  try {
    const token = await getToken();
    const userJson = await AsyncStorage.getItem(CONFIG.USER_KEY);
    if (userJson && WidgetBridge?.syncOwnerName) {
      try {
        const u = JSON.parse(userJson);
        const ownerName = u?.fullName || u?.username || '';
        if (ownerName) WidgetBridge.syncOwnerName(ownerName);
      } catch {}
    }
    const baseUrl = apiClient.defaults.baseURL || CONFIG.API_BASE_URL;
    WidgetBridge.syncWidgetData(
      token || '',
      baseUrl,
      Math.max(0, Math.round(total || 0)),
      Math.max(0, Math.round(online || 0)),
      Math.max(0, Math.round(offline || 0))
    );
  } catch (e) {
    // Non-fatal
  }
}

export function clearWidgetStats() {
  if (Platform.OS !== 'android' || !WidgetBridge?.clearWidgetData) return;
  try {
    WidgetBridge.clearWidgetData();
  } catch (e) {
    // Non-fatal
  }
}

export type WidgetThemeMode = 'system' | 'light' | 'dark' | 'transparent';

/** Tema widget layar utama Android (transparan / terang / gelap / ikut sistem). */
export async function getWidgetTheme(): Promise<WidgetThemeMode> {
  if (Platform.OS !== 'android' || !WidgetBridge?.getWidgetTheme) return 'system';
  try {
    return (await WidgetBridge.getWidgetTheme()) as WidgetThemeMode;
  } catch {
    return 'system';
  }
}

export function setWidgetTheme(theme: WidgetThemeMode) {
  if (Platform.OS !== 'android' || !WidgetBridge?.setWidgetTheme) return;
  try {
    WidgetBridge.setWidgetTheme(theme);
  } catch {
    // Non-fatal
  }
}

export const isWidgetSupported = () => Platform.OS === 'android' && !!WidgetBridge?.setWidgetTheme;
