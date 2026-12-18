import React, { forwardRef } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import Svg, { Path, Circle, Rect, G } from 'react-native-svg';
import { ReceiptData, formatReceiptDateTime, formatPeriod } from '../utils/printer';

/**
 * Gambar struk berwarna (putih + aksen emas, latar abstrak, pita bawah gelap) untuk dibagikan.
 * Warna sengaja tetap (tidak ikut tema gelap/terang) karena hasilnya berupa gambar yang dikirim ke pelanggan.
 */
export const RECEIPT_WIDTH = 360;

const C = {
  paper: '#fffdf8',
  gold: '#c9a24a',
  goldLight: '#e6c77a',
  goldDeep: '#a8811f',
  goldText: '#8a6a1f',
  goldTitle: '#6e5415',
  silver: '#b9bcc2',
  silverDeep: '#8f939a',
  text: '#2b2418',
  label: '#7d7262',
  muted: '#6f6556',
  footerBg: '#1c160c',
  footerText: '#f3dc9a',
  footerSub: '#d8ccb3',
};

const rp = (n: number) => `Rp ${(Number(n) || 0).toLocaleString('id-ID')}`;

function Background() {
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 300 660" preserveAspectRatio="none">
      <Path d="M0 0 H300 V80 C 230 120, 150 45, 70 95 C 40 110, 15 105, 0 100 Z" fill={C.goldLight} fillOpacity={0.45} />
      <Path d="M0 0 H300 V52 C 220 92, 140 18, 60 66 C 35 78, 15 76, 0 70 Z" fill={C.gold} fillOpacity={0.35} />
      <Path d="M0 0 H300 V24 C 230 50, 160 5, 90 34 C 50 50, 20 40, 0 36 Z" fill={C.goldDeep} fillOpacity={0.3} />
      <Path d="M0 230 C 80 180, 170 290, 300 220 V300 C 190 360, 90 250, 0 310 Z" fill={C.goldLight} fillOpacity={0.22} />
      <Path d="M0 400 C 100 350, 200 450, 300 390 V450 C 200 510, 100 410, 0 470 Z" fill={C.silver} fillOpacity={0.25} />
      <Path d="M0 520 C 90 480, 190 570, 300 515 V660 H0 Z" fill={C.goldLight} fillOpacity={0.38} />
      <G fill={C.gold} fillOpacity={0.55}>
        {[150, 162].map((y) => [250, 262, 274, 286].map((x) => <Circle key={`a${x}-${y}`} cx={x} cy={y} r={1.8} />))}
        {[440, 452].map((y) => [14, 26, 38].map((x) => <Circle key={`b${x}-${y}`} cx={x} cy={y} r={1.8} />))}
      </G>
      <Path d="M22 214 l11 -18 l11 18 z" fill={C.goldLight} fillOpacity={0.4} stroke={C.goldDeep} strokeOpacity={0.6} strokeWidth={1} />
      <Rect x={262} y={350} width={16} height={16} rx={2} fill={C.silver} fillOpacity={0.35} stroke={C.silverDeep} strokeOpacity={0.7} strokeWidth={1} transform="rotate(20 270 358)" />
      <Circle cx={272} cy={545} r={8} fill={C.goldLight} fillOpacity={0.4} stroke={C.goldDeep} strokeOpacity={0.6} strokeWidth={1} />
      <Path d="M12 330 q6 -7 12 0 t12 0 t12 0" fill="none" stroke={C.goldDeep} strokeOpacity={0.6} strokeWidth={1.2} />
    </Svg>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <View style={s.row}>
      <Text style={s.rowLabel}>{label}</Text>
      <View style={{ flexShrink: 1, alignItems: 'flex-end' }}>
        {typeof value === 'string' ? <Text style={s.rowValue}>{value}</Text> : value}
      </View>
    </View>
  );
}

const ReceiptImage = forwardRef<View, { data: ReceiptData }>(({ data }, ref) => {
  const when = formatReceiptDateTime(data.date);
  const periods = (data.periods && data.periods.length ? data.periods : (data.period ? String(data.period).split(/\s*,\s*/) : []))
    .map((p) => formatPeriod(p)).filter(Boolean);
  const unpaid = Array.isArray(data.unpaid) ? data.unpaid : null;
  const sisa = (unpaid || []).reduce((t, u) => t + (Number(u.amount) || 0), 0);
  const customer = (data.customerName && data.customerName.toLowerCase() !== 'unknown') ? data.customerName : (data.username || data.customerName || '-');
  const isPaid = !data.status || data.status.toUpperCase() === 'PAID';

  return (
    <View ref={ref} collapsable={false} style={s.card}>
      <Background />
      <View style={s.header}>
        <View style={s.logoWrap}>
          <Image source={require('../../assets/buroq-group-icon.png')} style={s.logo} resizeMode="contain" />
        </View>
        <Text style={s.company}>Buroq Sarana Informatika</Text>
        <Text style={s.asn}>ASN-140390</Text>
      </View>

      <View style={s.totalBox}>
        <View style={[s.pill, isPaid ? s.pillOk : s.pillWarn]}>
          <Text style={[s.pillText, { color: isPaid ? '#1f7a45' : '#9a2b2b' }]}>{isPaid ? 'Pembayaran berhasil' : 'Belum dibayar'}</Text>
        </View>
        <Text style={s.small}>Total dibayar</Text>
        <Text style={s.total}>{rp(data.amount)}</Text>
        <Text style={[s.small, { textAlign: 'center' }]}>{data.invoiceNumber}</Text>
      </View>

      <View style={s.detail}>
        <Row label="Pelanggan" value={customer} />
        {data.customerId ? <Row label="ID pelanggan" value={String(data.customerId)} /> : null}
        <Row label="Tanggal" value={when.date} />
        {when.time ? <Row label="Waktu" value={when.time} /> : null}
        <Row label="Metode" value={data.paymentMethod} />
        {periods.length > 0 && (
          <Row label="Periode" value={<>{periods.map((p) => <Text key={p} style={[s.rowValue, { textAlign: 'right' }]}>{p}</Text>)}</>} />
        )}
        {data.agentFullName ? <Row label="Petugas" value={data.agentFullName} /> : null}
      </View>

      {unpaid && unpaid.length > 0 ? (
        <View style={s.unpaid}>
          <Text style={[s.unpaidText, { fontWeight: '700', marginBottom: 4 }]}>Belum dibayar</Text>
          {unpaid.map((u) => (
            <View key={u.period} style={s.unpaidRow}>
              <Text style={s.unpaidText}>{formatPeriod(u.period)}</Text>
              <Text style={s.unpaidText}>{rp(u.amount)}</Text>
            </View>
          ))}
          <View style={[s.unpaidRow, s.unpaidTotal]}>
            <Text style={[s.unpaidText, { fontWeight: '700' }]}>Total sisa</Text>
            <Text style={[s.unpaidText, { fontWeight: '700' }]}>{rp(sisa)}</Text>
          </View>
        </View>
      ) : unpaid ? (
        <View style={{ alignItems: 'center', marginTop: 12 }}>
          <View style={s.lunas}><Text style={s.lunasText}>Status: LUNAS</Text></View>
        </View>
      ) : null}

      <View style={{ height: 40 }} />
      <View style={s.footer}>
        <Text style={s.footerTitle}>Terima kasih telah berlangganan</Text>
        <Text style={s.footerSub}>Buroq Sarana Informatika</Text>
      </View>
    </View>
  );
});

export default ReceiptImage;

const s = StyleSheet.create({
  card: { width: RECEIPT_WIDTH, backgroundColor: C.paper, borderWidth: 2, borderColor: C.gold, borderRadius: 22, overflow: 'hidden' },
  header: { alignItems: 'center', paddingTop: 22, paddingBottom: 16, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: 'rgba(201,162,74,0.45)' },
  logoWrap: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#ffffff', borderWidth: 1.5, borderColor: C.goldText, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  logo: { width: 50, height: 50 },
  company: { color: C.goldTitle, fontSize: 18, fontWeight: '700', marginTop: 8 },
  asn: { color: C.muted, fontSize: 12 },
  totalBox: { alignItems: 'center', paddingVertical: 16, paddingHorizontal: 20 },
  pill: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 4, marginBottom: 10 },
  pillOk: { backgroundColor: '#eaf6ee', borderColor: '#a9dbbb' },
  pillWarn: { backgroundColor: '#fdeeee', borderColor: '#f0b8b8' },
  pillText: { fontSize: 12, fontWeight: '600' },
  small: { color: C.muted, fontSize: 12 },
  total: { color: C.goldText, fontSize: 32, fontWeight: '700', marginVertical: 2 },
  detail: { marginHorizontal: 16, backgroundColor: 'rgba(255,255,255,0.95)', borderWidth: 1, borderColor: 'rgba(201,162,74,0.45)', borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, gap: 12 },
  rowLabel: { color: C.label, fontSize: 13 },
  rowValue: { color: C.text, fontSize: 13, fontWeight: '500' },
  unpaid: { marginHorizontal: 16, marginTop: 12, backgroundColor: 'rgba(253,238,238,0.97)', borderWidth: 1, borderColor: '#f0b8b8', borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14 },
  unpaidRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  unpaidTotal: { borderTopWidth: 1, borderStyle: 'dashed', borderTopColor: '#f0b8b8', marginTop: 6, paddingTop: 6 },
  unpaidText: { color: '#9a2b2b', fontSize: 13 },
  lunas: { backgroundColor: '#fbf3df', borderWidth: 1, borderColor: '#d9bb72', borderRadius: 999, paddingHorizontal: 18, paddingVertical: 6 },
  lunasText: { color: C.goldText, fontSize: 14, fontWeight: '700' },
  footer: { backgroundColor: C.footerBg, borderTopWidth: 2, borderTopColor: C.gold, alignItems: 'center', paddingVertical: 16, paddingHorizontal: 20 },
  footerTitle: { color: C.footerText, fontSize: 15, fontWeight: '700' },
  footerSub: { color: C.footerSub, fontSize: 12, marginTop: 2 },
});
