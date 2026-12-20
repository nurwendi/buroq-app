import React, { forwardRef } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import Svg, { Path, Circle, G } from 'react-native-svg';
import { ReceiptData, formatReceiptDateTime, formatPeriod } from '../utils/printer';

/**
 * Gambar struk berwarna (warna logo Buroq, tanda air logo berulang, unsur telekomunikasi) untuk dibagikan.
 * Warna sengaja tetap (tidak ikut tema gelap/terang) karena hasilnya berupa gambar yang dikirim ke pelanggan.
 */
export const RECEIPT_WIDTH = 360;

const C = {
  paper: '#ffffff',
  navy: '#0b4a75',
  orange: '#ff9a1a',
  orangeDeep: '#e57f00',
  orangeSoft: '#ffc77a',
  text: '#0e2533',
  label: '#5b6b78',
  muted: '#5b6b78',
  footerText: '#ffffff',
  footerSub: '#cfe0ec',
};

const LOGO = require('../../assets/buroq-logo-full.png');
const LOGO_RATIO = 858 / 226;

const rp = (n: number) => `Rp ${(Number(n) || 0).toLocaleString('id-ID')}`;

/** Tanda air logo Buroq berulang (miring) + unsur telekomunikasi tipis: sinyal, serat optik, menara. */
function Background() {
  const w = 92, h = w / LOGO_RATIO;
  const rows = Array.from({ length: 16 });
  const cols = Array.from({ length: 6 });
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={s.wmWrap}>
        {rows.map((_, r) => (
          <View key={r} style={[s.wmRow, { marginLeft: r % 2 ? 0 : w * 0.6 }]}>
            {cols.map((__, c) => <Image key={c} source={LOGO} style={{ width: w, height: h, marginRight: 34, opacity: 0.06 }} resizeMode="contain" />)}
          </View>
        ))}
      </View>
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 360 660" preserveAspectRatio="none">
        <G fill="none" stroke={C.navy} strokeOpacity={0.16} strokeWidth={2}>
          <Path d="M336 30 a14 14 0 0 1 14 14" /><Path d="M336 18 a26 26 0 0 1 26 26" /><Path d="M336 6 a38 38 0 0 1 38 38" />
        </G>
        <Circle cx={336} cy={44} r={3} fill={C.orange} fillOpacity={0.5} />
        <G fill="none" stroke={C.orange} strokeOpacity={0.28} strokeWidth={1.4}>
          <Path d="M0 262 h40 l14 -14 h70" /><Path d="M360 330 h-34 l-14 14 h-50" /><Path d="M0 520 h60 l12 12 h40" />
        </G>
        <G fill="#ffffff" stroke={C.orange} strokeOpacity={0.5} strokeWidth={1.4}>
          <Circle cx={124} cy={248} r={3} /><Circle cx={262} cy={344} r={3} /><Circle cx={112} cy={532} r={3} />
        </G>
        <G fill="none" stroke={C.navy} strokeOpacity={0.14} strokeWidth={1.6}>
          <Path d="M24 590 l12 -52 l12 52 M29 570 h14 M32 556 h8 M29 570 l11 20 M43 570 l-11 20" />
          <Path d="M22 532 a16 16 0 0 1 28 0" /><Path d="M16 526 a24 24 0 0 1 40 0" />
        </G>
      </Svg>
    </View>
  );
}

function FooterCircuit({ flip }: { flip?: boolean }) {
  return (
    <Svg style={[StyleSheet.absoluteFill, flip && { transform: [{ scaleX: -1 }, { scaleY: -1 }] }]} viewBox="0 0 360 80" preserveAspectRatio="none">
      <G fill="none" stroke="#ffffff" strokeOpacity={0.1} strokeWidth={1.2}>
        <Path d="M0 58 h30 l10 -10 h20" /><Path d="M360 18 h-26 l-10 10 h-18" /><Path d="M360 70 h-40 l-8 -8" /><Path d="M0 12 h18 l8 8" />
      </G>
      <G fill={C.orange} fillOpacity={0.45}>
        <Circle cx={60} cy={48} r={2.5} /><Circle cx={306} cy={28} r={2.5} /><Circle cx={312} cy={62} r={2.5} /><Circle cx={26} cy={20} r={2.5} />
      </G>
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
        <FooterCircuit flip />
        <View style={s.logoPlate}>
          <Image source={LOGO} style={s.logo} resizeMode="contain" />
        </View>
        <Text style={s.title}>BUKTI PEMBAYARAN</Text>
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
        <FooterCircuit />
        <Text style={s.footerTitle}>TERIMA KASIH</Text>
        <Text style={s.footerSub}>Telah berlangganan internet Buroq</Text>
      </View>
    </View>
  );
});

export default ReceiptImage;

const s = StyleSheet.create({
  card: { width: RECEIPT_WIDTH, backgroundColor: C.paper, borderWidth: 1.5, borderColor: 'rgba(11,74,117,0.35)', borderRadius: 22, overflow: 'hidden' },
  wmWrap: { position: 'absolute', top: -120, left: -140, width: RECEIPT_WIDTH + 280, transform: [{ rotate: '-22deg' }] },
  wmRow: { flexDirection: 'row', marginBottom: 30 },
  header: { alignItems: 'center', backgroundColor: C.navy, borderBottomWidth: 4, borderBottomColor: C.orange, paddingTop: 18, paddingBottom: 14, paddingHorizontal: 20, overflow: 'hidden' },
  logoPlate: { backgroundColor: '#ffffff', borderRadius: 14, paddingHorizontal: 16, paddingVertical: 10 },
  logo: { width: 170, height: 170 / LOGO_RATIO },
  title: { color: '#ffffff', fontSize: 15, fontWeight: '800', letterSpacing: 2, marginTop: 12 },
  asn: { color: C.footerSub, fontSize: 11, marginTop: 2 },
  totalBox: { alignItems: 'center', paddingVertical: 16, paddingHorizontal: 20 },
  pill: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 4, marginBottom: 10 },
  pillOk: { backgroundColor: '#e7f6ee', borderColor: '#1f9d63' },
  pillWarn: { backgroundColor: '#fdeeee', borderColor: '#f0b8b8' },
  pillText: { fontSize: 12, fontWeight: '700' },
  small: { color: C.muted, fontSize: 12 },
  total: { color: C.orangeDeep, fontSize: 32, fontWeight: '800', marginVertical: 2 },
  detail: { marginHorizontal: 16, backgroundColor: 'rgba(255,255,255,0.9)', borderWidth: 1, borderColor: 'rgba(11,74,117,0.2)', borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, gap: 12 },
  rowLabel: { color: C.label, fontSize: 13 },
  rowValue: { color: C.text, fontSize: 13, fontWeight: '500' },
  unpaid: { marginHorizontal: 16, marginTop: 12, backgroundColor: 'rgba(253,238,238,0.97)', borderWidth: 1, borderColor: '#f0b8b8', borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14 },
  unpaidRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  unpaidTotal: { borderTopWidth: 1, borderStyle: 'dashed', borderTopColor: '#f0b8b8', marginTop: 6, paddingTop: 6 },
  unpaidText: { color: '#9a2b2b', fontSize: 13 },
  lunas: { backgroundColor: '#e7f6ee', borderWidth: 1, borderColor: '#1f9d63', borderRadius: 999, paddingHorizontal: 18, paddingVertical: 6 },
  lunasText: { color: '#14774a', fontSize: 14, fontWeight: '700', letterSpacing: 1 },
  footer: { backgroundColor: C.navy, borderTopWidth: 4, borderTopColor: C.orange, alignItems: 'center', paddingVertical: 18, paddingHorizontal: 20, overflow: 'hidden' },
  footerTitle: { color: C.footerText, fontSize: 17, fontWeight: '800', letterSpacing: 2 },
  footerSub: { color: C.footerSub, fontSize: 12, marginTop: 4 },
});
