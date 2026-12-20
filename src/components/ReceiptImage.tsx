import React, { forwardRef } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import Svg, { Path, Circle, G, Defs, LinearGradient, Stop } from 'react-native-svg';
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

function Grad({ id, from, to, x2 = 1, y2 = 0, o1 = 1, o2 = 1 }: { id: string; from: string; to: string; x2?: number; y2?: number; o1?: number; o2?: number }) {
  return (
    <LinearGradient id={id} x1="0" y1="0" x2={String(x2)} y2={String(y2)}>
      <Stop offset="0" stopColor={from} stopOpacity={o1} />
      <Stop offset="1" stopColor={to} stopOpacity={o2} />
    </LinearGradient>
  );
}

/** Latar header: biru muda ke putih, ombak biru bergradasi di atas, ombak oranye-biru di bawah. */
function HeaderWaves() {
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 360 190" preserveAspectRatio="none">
      <Defs>
        <Grad id="hBg" from="#dcecf8" to="#ffffff" x2={0} y2={1} />
        <Grad id="hTop1" from="#062f4d" to="#2a86c7" />
        <Grad id="hTop2" from="#4aa3e0" to="#0b4a75" o1={0.7} o2={0.5} />
        <Grad id="hOr" from="#ffd08a" to="#ff7a00" />
        <Grad id="hNv" from="#2a86c7" to="#062f4d" />
        <Grad id="hLt" from="#9fd0f2" to="#4aa3e0" o1={0.6} o2={0.4} />
      </Defs>
      <Path d="M0 0 H360 V190 H0 Z" fill="url(#hBg)" />
      <Path d="M0 0 H360 V40 C310 62 270 22 220 34 C170 46 140 12 90 22 C50 30 25 22 0 28 Z" fill="url(#hTop1)" />
      <Path d="M0 0 H360 V22 C310 42 260 8 210 18 C160 28 130 2 80 10 C45 16 22 10 0 14 Z" fill="url(#hTop2)" />
      <Path d="M0 46 C40 40 70 52 110 44 C150 36 190 56 240 48" fill="none" stroke="#ff9a1a" strokeOpacity={0.45} strokeWidth={1.5} />
      <Path d="M0 160 C50 140 90 182 150 166 C210 150 250 186 300 170 C330 160 345 164 360 168 V190 H0 Z" fill="url(#hOr)" />
      <Path d="M0 170 C60 156 100 190 160 176 C220 162 260 192 310 178 C335 172 348 174 360 176 V190 H0 Z" fill="url(#hLt)" />
      <Path d="M0 176 C60 162 100 194 160 182 C220 170 260 196 310 184 C335 178 348 180 360 182 V190 H0 Z" fill="url(#hNv)" />
      <Path d="M0 186 C70 176 110 196 170 188 C230 180 280 198 360 186 V190 H0 Z" fill="#ffffff" />
      <G fill="none" stroke={C.navy} strokeOpacity={0.2} strokeWidth={2}>
        <Path d="M318 84 a12 12 0 0 1 12 12" /><Path d="M318 74 a22 22 0 0 1 22 22" /><Path d="M318 64 a32 32 0 0 1 32 32" />
      </G>
      <Circle cx={318} cy={96} r={2.6} fill={C.orange} />
    </Svg>
  );
}

/** Latar footer: lapisan ombak oranye, biru tua, biru muda bergradasi. */
function FooterWaves() {
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 360 130" preserveAspectRatio="none">
      <Defs>
        <Grad id="fOr" from="#ff7a00" to="#ffd08a" />
        <Grad id="fLt" from="#4aa3e0" to="#9fd0f2" o1={0.6} o2={0.4} />
        <Grad id="fNv" from="#0b4a75" to="#041f33" x2={0.3} y2={1} />
        <Grad id="fHi" from="#2a86c7" to="#4aa3e0" o1={0.45} o2={0.15} />
      </Defs>
      <Path d="M0 8 C50 -6 100 22 160 10 C220 -2 270 24 320 12 C340 8 350 9 360 10 V130 H0 Z" fill="url(#fOr)" />
      <Path d="M0 16 C60 0 110 32 170 18 C230 4 280 34 360 16 V130 H0 Z" fill="url(#fLt)" />
      <Path d="M0 22 C60 6 110 38 170 24 C230 10 280 40 360 22 V130 H0 Z" fill="url(#fNv)" />
      <Path d="M0 60 C70 46 130 76 190 62 C250 48 300 72 360 58 V130 H0 Z" fill="url(#fHi)" />
      <Path d="M0 96 C80 84 140 108 200 98 C260 88 310 106 360 96" fill="none" stroke="#ff9a1a" strokeOpacity={0.35} strokeWidth={1.2} />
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
        <HeaderWaves />
        <Image source={LOGO} style={s.logo} resizeMode="contain" />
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
        <FooterWaves />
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
  header: { alignItems: 'center', paddingTop: 52, paddingBottom: 34, paddingHorizontal: 20, overflow: 'hidden' },
  logo: { width: 196, height: 196 / LOGO_RATIO },
  title: { color: C.navy, fontSize: 15, fontWeight: '800', letterSpacing: 2, marginTop: 12 },
  asn: { color: C.muted, fontSize: 11, marginTop: 2 },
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
  footer: { alignItems: 'center', paddingTop: 34, paddingBottom: 22, paddingHorizontal: 20, overflow: 'hidden' },
  footerTitle: { color: C.footerText, fontSize: 17, fontWeight: '800', letterSpacing: 2 },
  footerSub: { color: C.footerSub, fontSize: 12, marginTop: 4 },
});
