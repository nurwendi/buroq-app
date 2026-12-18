import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Data layar terakhir disimpan di HP, sehingga saat aplikasi dibuka isinya tampil SEKETIKA
 * (tanpa layar tunggu), lalu diperbarui diam-diam dari server. Disimpan per akun.
 */
const k = (key: string, userId?: string | number | null) => `screencache:${key}:${userId ?? 'anon'}`;

export async function loadScreenCache<T = any>(key: string, userId?: string | number | null): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(k(key, userId));
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function saveScreenCache(key: string, userId: string | number | null | undefined, value: any) {
  AsyncStorage.setItem(k(key, userId), JSON.stringify(value)).catch(() => {});
}
