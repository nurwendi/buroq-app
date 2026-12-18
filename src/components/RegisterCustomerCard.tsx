import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { UserPlus, ChevronRight, Clock } from 'lucide-react-native';
import TouchableOpacity from './TouchableScale';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { GOLD_BORDER } from '../theme/palette';

/** Kartu di dashboard: daftarkan pelanggan baru + pintasan pendaftaran yang menunggu persetujuan. */
export default function RegisterCustomerCard({ pendingCount = 0 }: { pendingCount?: number }) {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const { user } = useAuth();
  const s = useMemo(() => makeStyles(colors), [colors]);
  const role = String(user?.role || '').toLowerCase();
  const needsApproval = !['admin', 'superadmin', 'manager'].includes(role);

  return (
    <View style={s.card}>
      <TouchableOpacity
        onPress={() => navigation.navigate('CustomerForm', { mode: 'add' })}
        style={s.main}
        accessibilityLabel="Daftarkan pelanggan baru"
      >
        <View style={s.iconBox}><UserPlus size={24} color={colors.textOnPrimary} /></View>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>Daftarkan pelanggan baru</Text>
          <Text style={s.sub}>{needsApproval ? 'Data dikirim ke admin untuk disetujui' : 'Akun PPPoE & data pelanggan dibuat langsung'}</Text>
        </View>
        <ChevronRight size={20} color={colors.textSecondary} />
      </TouchableOpacity>
      {pendingCount > 0 && (
        <TouchableOpacity onPress={() => navigation.navigate('PendingRegistrations')} style={s.pending}>
          <Clock size={16} color={colors.warningText} />
          <Text style={s.pendingText}>{pendingCount} pendaftaran menunggu persetujuan</Text>
          <ChevronRight size={16} color={colors.warningText} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const makeStyles = (colors: any) => StyleSheet.create({
  card: { backgroundColor: colors.card, borderWidth: 1, borderColor: GOLD_BORDER, borderRadius: 8, marginBottom: 14, overflow: 'hidden' },
  main: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  iconBox: { width: 48, height: 48, borderRadius: 8, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '800', color: colors.text },
  sub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  pending: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, borderTopColor: GOLD_BORDER, backgroundColor: colors.subtle },
  pendingText: { flex: 1, fontSize: 13, fontWeight: '700', color: colors.warningText },
});
