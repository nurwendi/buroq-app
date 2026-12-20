import React, { useMemo } from 'react';
import Modal from './SafeModal';
import { View, Text, StyleSheet, Share, Linking, Pressable } from 'react-native';
import { MessageCircle, Share2, X, KeyRound } from 'lucide-react-native';
import TouchableOpacity from './TouchableScale';
import { useTheme } from '../context/ThemeContext';
import { GOLD_BORDER } from '../theme/palette';

export type ActivationInfo = {
  name?: string;
  customerId: string;
  code: string;
  phone?: string | null;
  expiresText?: string | null;
};

/** Pesan untuk pelanggan berisi ID & kode aktivasi + cara memakainya. */
export function activationMessage(a: ActivationInfo) {
  return [
    `Halo ${a.name || 'Pelanggan'},`,
    '',
    'Berikut data untuk masuk ke aplikasi Buroq Portal:',
    `ID Pelanggan: ${a.customerId}`,
    `Kode Aktivasi: ${a.code}`,
    a.expiresText ? `Berlaku sampai: ${a.expiresText}` : '',
    '',
    'Cara memakai: buka aplikasi Buroq Portal, masukkan ID Pelanggan, lalu Kode Aktivasi sebagai password, kemudian buat password baru.',
    'Jangan bagikan kode ini kepada orang lain.',
  ].filter((l, i, arr) => !(l === '' && arr[i - 1] === '')).join('\n');
}

const toWa = (phone?: string | null) => {
  const raw = String(phone || '').replace(/[^0-9]/g, '');
  if (!raw) return '';
  return raw.startsWith('0') ? `62${raw.slice(1)}` : raw.startsWith('62') ? raw : raw;
};

/** Jendela setelah kode aktivasi dibuat: tampilkan kode, kirim WhatsApp, atau salin/bagikan. */
export default function ActivationShareModal({ data, onClose }: { data: ActivationInfo | null; onClose: () => void }) {
  const { colors } = useTheme();
  const s = useMemo(() => makeStyles(colors), [colors]);
  if (!data) return null;
  const text = activationMessage(data);
  const wa = toWa(data.phone);

  const sendWa = () => {
    const url = wa ? `https://wa.me/${wa}?text=${encodeURIComponent(text)}` : `https://wa.me/?text=${encodeURIComponent(text)}`;
    Linking.openURL(url).catch(() => {});
  };
  const share = () => { Share.share({ message: text }).catch(() => {}); };

  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={s.backdrop} onPress={onClose} accessibilityLabel="Tutup">
        <Pressable style={s.card} onPress={() => {}}>
          <View style={s.headRow}>
            <KeyRound size={20} color={colors.gold} />
            <Text style={s.title}>Kode aktivasi dibuat</Text>
            <TouchableOpacity onPress={onClose} accessibilityLabel="Tutup" style={s.close}><X size={20} color={colors.textSecondary} /></TouchableOpacity>
          </View>
          <Text style={s.label}>{data.name}</Text>
          <View style={s.box}>
            <View style={s.kv}><Text style={s.k}>ID Pelanggan</Text><Text style={s.v} selectable>{data.customerId}</Text></View>
            <View style={s.kv}><Text style={s.k}>Kode Aktivasi</Text><Text style={[s.v, s.code]} selectable>{data.code}</Text></View>
            {!!data.expiresText && <View style={s.kv}><Text style={s.k}>Berlaku sampai</Text><Text style={s.v}>{data.expiresText}</Text></View>}
          </View>
          <Text style={s.hint}>Tekan lama pada kode untuk menyalin, atau kirim langsung ke pelanggan:</Text>

          <TouchableOpacity onPress={sendWa} style={[s.btn, { backgroundColor: '#1f8f4e' }]}>
            <MessageCircle size={18} color="#ffffff" />
            <Text style={s.btnText}>{wa ? `Kirim WhatsApp ke ${data.phone}` : 'Kirim lewat WhatsApp'}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={share} style={[s.btn, s.btnOutline]}>
            <Share2 size={18} color={colors.gold} />
            <Text style={[s.btnText, { color: colors.gold }]}>Salin / Bagikan</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const makeStyles = (colors: any) => StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 20 },
  card: { backgroundColor: colors.card, borderRadius: 8, borderWidth: 1, borderColor: GOLD_BORDER, padding: 18 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, fontSize: 17, fontWeight: '800', color: colors.text },
  close: { padding: 6 },
  label: { fontSize: 14, color: colors.textSecondary, marginTop: 8 },
  box: { marginTop: 10, borderWidth: 1, borderColor: GOLD_BORDER, borderRadius: 6, padding: 12, gap: 8, backgroundColor: colors.subtle },
  kv: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  k: { fontSize: 13, color: colors.textSecondary },
  v: { fontSize: 15, fontWeight: '700', color: colors.text },
  code: { fontSize: 20, letterSpacing: 2, color: colors.gold },
  hint: { fontSize: 12, color: colors.textSecondary, marginTop: 12, marginBottom: 4 },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 6, paddingVertical: 13, marginTop: 10 },
  btnOutline: { borderWidth: 1, borderColor: GOLD_BORDER },
  btnText: { color: '#ffffff', fontWeight: '800', fontSize: 15 },
});
