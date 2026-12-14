import { Platform } from 'react-native';
import * as Application from 'expo-application';
import Constants from 'expo-constants';

/**
 * Versi aplikasi dibaca dari APK yang terpasang (bukan ditulis manual di layar),
 * sehingga halaman Tentang, Profil & Pengaturan selalu menampilkan versi yang benar.
 */
export function getAppVersion() {
  const version = Application.nativeApplicationVersion || Constants.expoConfig?.version || '-';
  const build = Application.nativeBuildVersion || String((Constants.expoConfig as any)?.android?.versionCode ?? '-');
  return { version, build, label: `v${version} (build ${build})`, buildNumber: parseInt(String(build), 10) || 0 };
}

export function getDeviceLabel() {
  if (Platform.OS === 'android') return `Android ${Platform.Version}`;
  return `${Platform.OS} ${Platform.Version}`;
}
