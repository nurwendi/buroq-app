import React, { useCallback, useRef, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, StatusBar, Linking } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, Flashlight, FlashlightOff, User, Wallet, FileText, ScanLine, ShieldCheck, ShieldAlert } from 'lucide-react-native';
import TouchableOpacity from '../components/TouchableScale';
import apiClient from '../api/client';
import { parseCustomerQr } from '../utils/customerQr';
import { useTheme } from '../context/ThemeContext';
import { palette, alpha } from '../theme/palette';

/** Scan QR: kode pelanggan -> Catat Pembayaran; QR struk digital -> hasil cek keaslian pembayaran. */
const BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const rp = (n: any) => `Rp ${(Number(n) || 0).toLocaleString('id-ID')}`;
export default function ScanScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [busy, setBusy] = useState(false);
  const [customer, setCustomer] = useState<any>(null);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<any>(null); // hasil cek keaslian struk
  const locked = useRef(false);

  // Setiap kali layar dibuka ulang: siap scan lagi
  useFocusEffect(useCallback(() => { locked.current = false; setCustomer(null); setReceipt(null); setError(''); return () => setTorch(false); }, []));

  const onScanned = async ({ data }: { data: string }) => {
    if (locked.current) return;
    locked.current = true;
    // QR struk digital (tautan cek keaslian): tampilkan hasil verifikasi, bukan langsung ke pembayaran
    const vm = /\/v\/([A-Za-z0-9._-]+)/.exec(String(data || ''));
    if (vm) {
      setBusy(true); setError('');
      try {
        const r = await apiClient.get(`/api/verify/${vm[1]}`);
        if (!r.data?.valid) throw new Error('invalid');
        setReceipt(r.data);
        if (r.data.customerId) {
          try { setCustomer(await findCustomer(String(r.data.customerId))); } catch { /* pelanggan bukan milik akun ini */ }
        }
      } catch {
        setError('STRUK TIDAK SAH\nKode QR tidak dikenali sistem. Struk kemungkinan palsu atau sudah diubah.');
      } finally { setBusy(false); }
      return;
    }
    const id = parseCustomerQr(data);
    if (!id) { setError('Kode ini bukan kode pelanggan Buroq (ID pelanggan harus berupa angka).'); return; }
    setBusy(true); setError('');
    try {
      // Pencarian server memakai "mengandung" (juga nomor HP), jadi ID 7 digit bisa cocok dengan banyak
      // pelanggan lain; ambil cukup banyak lalu pilih yang ID/username-nya sama persis (tanpa beda huruf).
      const found = await findCustomer(id);
      if (found) {
        // Langsung ke Catat Pembayaran untuk pelanggan ini
        navigation.replace('PaymentForm', { customer: found });
        return;
      }
      else setError(`Pelanggan ${id} tidak ditemukan atau bukan pelanggan Anda.`);
    } catch (e: any) {
      setError(e?.response?.data?.error || 'Gagal memuat data pelanggan.');
    } finally {
      setBusy(false);
    }
  };

  const again = () => { setCustomer(null); setReceipt(null); setError(''); locked.current = false; };

  // Cari pelanggan dengan ID persis (pencarian server memakai "mengandung", jadi ambil banyak lalu saring)
  async function findCustomer(id: string) {
    const res = await apiClient.get(`/api/customers?search=${encodeURIComponent(id)}&limit=500`);
    // Server mengirim objek { username: pelanggan }, bukan array
    const list: any[] = Array.isArray(res.data) ? res.data : Array.isArray(res.data?.customers) ? res.data.customers : Object.values(res.data || {});
    const key = id.trim().toLowerCase();
    return list.find((c) => String(c.customerId ?? '').trim().toLowerCase() === key) || null;
  }

  if (!permission) return <View style={[s.fill, { backgroundColor: '#000' }]} />;
  if (!permission.granted) {
    return (
      <View style={[s.fill, s.center, { backgroundColor: colors.background, padding: 24 }]}>
        <ScanLine size={48} color={colors.gold} />
        <Text style={[s.permTitle, { color: colors.text }]}>Izinkan kamera</Text>
        <Text style={[s.permText, { color: colors.textSecondary }]}>Kamera dipakai untuk membaca kode QR pelanggan.</Text>
        <TouchableOpacity style={[s.btn, { backgroundColor: colors.primary }]} onPress={() => (permission.canAskAgain ? requestPermission() : Linking.openSettings())}>
          <Text style={s.btnText}>{permission.canAskAgain ? 'Izinkan' : 'Buka pengaturan'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={{ marginTop: 14 }} onPress={() => navigation.goBack()}><Text style={{ color: colors.textSecondary }}>Kembali</Text></TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[s.fill, { backgroundColor: '#000' }]}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        enableTorch={torch}
        barcodeScannerSettings={{ barcodeTypes: ['qr', 'code128'] }}
        onBarcodeScanned={customer || receipt || error || busy ? undefined : onScanned}
      />
      <View style={[s.top, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity style={s.round} onPress={() => navigation.goBack()}><X size={22} color="#fff" /></TouchableOpacity>
        <Text style={s.topTitle}>Scan pelanggan / struk</Text>
        <TouchableOpacity style={s.round} onPress={() => setTorch((v) => !v)}>
          {torch ? <FlashlightOff size={20} color="#fff" /> : <Flashlight size={20} color="#fff" />}
        </TouchableOpacity>
      </View>

      <View style={[s.fill, s.center]} pointerEvents="none">
        <View style={[s.frame, { borderColor: palette.brand400 }]} />
        <Text style={s.hint}>Arahkan kamera ke kode QR di aplikasi pelanggan atau struk</Text>
      </View>

      {(busy || customer || receipt || error) ? (
        <View style={[s.sheet, { paddingBottom: insets.bottom + 18, backgroundColor: isDark ? palette.neutral900 : '#fff' }]}>
          {busy ? <ActivityIndicator color={colors.gold} /> : receipt ? (
            <>
              <View style={[s.verdict, { backgroundColor: receipt.paid ? alpha(palette.success500, 0.14) : alpha(palette.warning500, 0.16) }]}>
                <ShieldCheck size={22} color={receipt.paid ? palette.success500 : palette.warning500} />
                <View style={{ flex: 1 }}>
                  <Text style={[s.verdictTitle, { color: receipt.paid ? palette.success500 : palette.warning500 }]}>{receipt.paid ? 'Struk asli · LUNAS' : 'Struk asli · belum lunas'}</Text>
                  <Text style={[s.sub, { color: colors.textSecondary }]}>Data langsung dari sistem Buroq</Text>
                </View>
              </View>
              {[
                ['No. Invoice', receipt.invoiceNumber],
                ['Pelanggan', customer ? (customer.name || customer.username) : (receipt.customerName || '-')],
                ['ID pelanggan', receipt.customerId || '-'],
                ['Periode', receipt.year ? `${BULAN[receipt.month] || ''} ${receipt.year}` : '-'],
                ['Jumlah', rp(receipt.amount)],
                ['Tanggal bayar', receipt.date ? new Date(receipt.date).toLocaleString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-'],
              ].map(([k, v]) => (
                <View key={k} style={[s.kv, { borderBottomColor: alpha(colors.text, 0.08) }]}>
                  <Text style={[s.sub, { color: colors.textSecondary, marginTop: 0 }]}>{k}</Text>
                  <Text style={[s.kvVal, { color: colors.text }]} numberOfLines={1}>{v}</Text>
                </View>
              ))}
              {customer ? (
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
                  <TouchableOpacity style={[s.action, { backgroundColor: palette.success500 }]} onPress={() => navigation.navigate('PaymentForm', { customer })}>
                    <Wallet size={18} color="#fff" /><Text style={s.btnText}>Bayar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[s.action, { backgroundColor: colors.primary }]} onPress={() => navigation.navigate('CustomerDetail', { customer })}>
                    <FileText size={18} color="#fff" /><Text style={s.btnText}>Detail</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
              <TouchableOpacity style={{ alignSelf: 'center', marginTop: 14 }} onPress={again}>
                <Text style={{ color: colors.gold, fontWeight: '700' }}>Scan lagi</Text>
              </TouchableOpacity>
            </>
          ) : error ? (
            <>
              {error.startsWith('STRUK TIDAK SAH') ? <View style={{ alignItems: 'center', marginBottom: 8 }}><ShieldAlert size={34} color={palette.danger500} /></View> : null}
              <Text style={[s.err, { color: palette.danger500 }]}>{error}</Text>
              <TouchableOpacity style={[s.btn, { backgroundColor: colors.primary }]} onPress={again}><Text style={s.btnText}>Scan lagi</Text></TouchableOpacity>
            </>
          ) : (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={[s.avatar, { backgroundColor: alpha(palette.brand500, 0.18) }]}><User size={22} color={colors.gold} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={[s.name, { color: colors.text }]} numberOfLines={1}>{customer.name || customer.username}</Text>
                  <Text style={[s.sub, { color: colors.textSecondary }]} numberOfLines={1}>ID {customer.customerId || '-'} · {customer.username}</Text>
                  {customer.address ? <Text style={[s.sub, { color: colors.textSecondary }]} numberOfLines={1}>{customer.address}</Text> : null}
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
                <TouchableOpacity style={[s.action, { backgroundColor: palette.success500 }]} onPress={() => navigation.navigate('PaymentForm', { customer })}>
                  <Wallet size={18} color="#fff" /><Text style={s.btnText}>Bayar</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[s.action, { backgroundColor: colors.primary }]} onPress={() => navigation.navigate('CustomerDetail', { customer })}>
                  <FileText size={18} color="#fff" /><Text style={s.btnText}>Detail</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity style={{ alignSelf: 'center', marginTop: 14 }} onPress={again}>
                <Text style={{ color: colors.gold, fontWeight: '700' }}>Scan lagi</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  top: { position: 'absolute', left: 0, right: 0, top: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  topTitle: { color: '#fff', fontSize: 16, fontWeight: '800' },
  round: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  frame: { width: 240, height: 240, borderWidth: 3, borderRadius: 24 },
  hint: { color: '#fff', marginTop: 18, textAlign: 'center', paddingHorizontal: 40, fontSize: 13, textShadowColor: '#000', textShadowRadius: 6 },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 20 },
  avatar: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 17, fontWeight: '800' },
  sub: { fontSize: 12, marginTop: 2 },
  action: { flex: 1, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: 14 },
  btn: { paddingVertical: 14, paddingHorizontal: 28, borderRadius: 14, alignItems: 'center', marginTop: 16 },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  err: { fontSize: 14, fontWeight: '600', textAlign: 'center' },
  verdict: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, marginBottom: 8 },
  verdictTitle: { fontSize: 16, fontWeight: '800' },
  kv: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 7, borderBottomWidth: 1 },
  kvVal: { fontSize: 13, fontWeight: '700', flexShrink: 1, textAlign: 'right' },
  permTitle: { fontSize: 18, fontWeight: '800', marginTop: 14 },
  permText: { fontSize: 13, textAlign: 'center', marginTop: 6 },
});
