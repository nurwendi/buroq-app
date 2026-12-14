import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CONFIG } from '../api/config';

/**
 * Penyimpanan token login yang aman (Android Keystore / iOS Keychain via expo-secure-store).
 * Token lama di AsyncStorage (tidak terenkripsi) dipindahkan otomatis saat pertama dibaca,
 * sehingga pengguna tidak perlu login ulang setelah update aplikasi.
 * File ini identik di aplikasi admin & aplikasi pelanggan.
 */

// SecureStore hanya menerima key [A-Za-z0-9._-]
const SECURE_KEY = CONFIG.TOKEN_KEY.replace(/[^A-Za-z0-9._-]/g, '_');

let memoryToken: string | null | undefined;

export async function getToken(): Promise<string | null> {
  if (memoryToken !== undefined) return memoryToken;
  try {
    let token = await SecureStore.getItemAsync(SECURE_KEY);
    if (!token) {
      // Migrasi satu kali dari AsyncStorage lama
      const legacy = await AsyncStorage.getItem(CONFIG.TOKEN_KEY);
      if (legacy) {
        await SecureStore.setItemAsync(SECURE_KEY, legacy);
        await AsyncStorage.removeItem(CONFIG.TOKEN_KEY);
        token = legacy;
      }
    }
    memoryToken = token ?? null;
    return memoryToken;
  } catch (e) {
    // Perangkat tanpa SecureStore (sangat jarang): pakai AsyncStorage agar aplikasi tetap jalan
    return AsyncStorage.getItem(CONFIG.TOKEN_KEY);
  }
}

export async function setToken(token: string): Promise<void> {
  memoryToken = token;
  try {
    await SecureStore.setItemAsync(SECURE_KEY, token);
    await AsyncStorage.removeItem(CONFIG.TOKEN_KEY);
  } catch (e) {
    await AsyncStorage.setItem(CONFIG.TOKEN_KEY, token);
  }
}

export async function removeToken(): Promise<void> {
  memoryToken = null;
  await Promise.all([
    SecureStore.deleteItemAsync(SECURE_KEY).catch(() => undefined),
    AsyncStorage.removeItem(CONFIG.TOKEN_KEY).catch(() => undefined),
  ]);
}
