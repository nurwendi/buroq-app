import * as Device from 'expo-device';

/**
 * MODE RINGAN otomatis untuk HP spek rendah (RAM <= 3 GB atau perangkat lama).
 * Aktif: gambar latar diganti warna polos, efek blur diganti latar solid, bayangan kartu dikurangi,
 * animasi yang berulang terus dihentikan. HP lain tetap tampil penuh.
 */
const GB = 1024 * 1024 * 1024;
const ram = typeof Device.totalMemory === 'number' ? Device.totalMemory : null;
const yearClass = typeof Device.deviceYearClass === 'number' ? Device.deviceYearClass : null;

export const LITE_MODE: boolean = (ram !== null && ram <= 3.2 * GB) || (yearClass !== null && yearClass < 2017);

/** Hapus bayangan (elevation/shadow) dari sebuah gaya saat mode ringan aktif. */
export function liteShadow<T extends object>(style: T): T | {} {
  return LITE_MODE ? {} : style;
}
