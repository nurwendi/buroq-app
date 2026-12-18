import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { CONFIG } from '../api/config';

type Props = { children: React.ReactNode; name?: string };
type State = { error: Error | null; key: number };

/**
 * Pengaman per halaman: jika sebuah halaman error saat ditampilkan, yang muncul adalah pesan + tombol
 * "Coba lagi" (bukan layar kosong/blank). Error dikirim ke server (/api/client-errors) untuk ditelusuri.
 */
export default class ScreenErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null, key: 0 };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: { componentStack?: string | null }) {
    try {
      fetch(`${CONFIG.API_BASE_URL}/api/client-errors`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'admin-app',
          message: `[${this.props.name || 'screen'}] ${error?.message || String(error)}`,
          stack: `${error?.stack || ''}\n${info?.componentStack || ''}`.slice(0, 4000),
        }),
      }).catch(() => {});
    } catch {}
  }

  retry = () => this.setState((s) => ({ error: null, key: s.key + 1 }));

  render() {
    if (this.state.error) {
      return (
        <View style={styles.wrap}>
          <Text style={styles.title}>Halaman gagal dimuat</Text>
          <Text style={styles.body}>Terjadi kesalahan saat menampilkan halaman ini. Coba muat ulang.</Text>
          <Pressable onPress={this.retry} style={styles.btn} accessibilityRole="button">
            <Text style={styles.btnText}>Coba lagi</Text>
          </Pressable>
        </View>
      );
    }
    return <React.Fragment key={this.state.key}>{this.props.children}</React.Fragment>;
  }
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#000000' },
  title: { color: '#e6c77a', fontSize: 18, fontWeight: '800', marginBottom: 8 },
  body: { color: '#cfc6b2', fontSize: 14, textAlign: 'center', lineHeight: 20, marginBottom: 20 },
  btn: { backgroundColor: '#8a6a1f', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 6 },
  btnText: { color: '#ffffff', fontWeight: '800', fontSize: 15 },
});
