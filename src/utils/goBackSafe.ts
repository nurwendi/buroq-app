/**
 * Tombol kembali yang selalu berfungsi: kembali ke layar sebelumnya bila ada,
 * jika tidak (mis. dibuka sebagai tab dock) pindah ke Beranda.
 */
export function goBackSafe(navigation: any, home: { name: string; params?: any }) {
  try {
    if (navigation?.canGoBack?.()) {
      navigation.goBack();
      return;
    }
  } catch {
    // lanjut ke Beranda
  }
  navigation?.navigate?.(home.name, home.params);
}
