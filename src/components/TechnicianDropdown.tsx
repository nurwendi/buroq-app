import React, { useMemo, useState } from 'react';
import { View, Text, TextInput, FlatList, StyleSheet, TouchableOpacity } from 'react-native';
import { ChevronDown, Check, Search, X } from 'lucide-react-native';
import Modal from './SafeModal';
import { useTheme } from '../context/ThemeContext';
import { palette, alpha, GOLD_BORDER, GOLD_DIVIDER } from '../theme/palette';

type Staff = { id: string; fullName?: string; username: string; staffNumber?: string };

/** Pilihan teknisi berbentuk dropdown: ketuk kolom -> daftar teknisi (bisa dicari). */
export default function TechnicianDropdown({
  value, options, onChange, allowEmpty = true, emptyLabel = 'Belum ditentukan', placeholder = 'Pilih teknisi',
}: {
  value?: string; options: Staff[]; onChange: (id: string) => void;
  allowEmpty?: boolean; emptyLabel?: string; placeholder?: string;
}) {
  const { colors, isDark } = useTheme();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const name = (s: Staff) => `${s.staffNumber ? `[${s.staffNumber}] ` : ''}${s.fullName || s.username}`;
  const selected = options.find((o) => o.id === value);
  const list = useMemo(() => {
    const k = q.trim().toLowerCase();
    const f = k ? options.filter((o) => name(o).toLowerCase().includes(k) || o.username.toLowerCase().includes(k)) : options;
    return allowEmpty ? [{ id: '', username: emptyLabel } as Staff, ...f] : f;
  }, [options, q, allowEmpty, emptyLabel]);

  const pick = (id: string) => { onChange(id); setOpen(false); setQ(''); };

  return (
    <>
      <TouchableOpacity
        activeOpacity={0.8}
        style={[s.field, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#ffffff', borderColor: GOLD_BORDER }]}
        onPress={() => setOpen(true)}
      >
        <Text style={[s.fieldText, { color: selected ? colors.text : colors.textSecondary }]} numberOfLines={1}>
          {selected ? name(selected) : (value === '' && allowEmpty ? emptyLabel : placeholder)}
        </Text>
        <ChevronDown size={18} color={colors.gold} />
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <TouchableOpacity style={s.overlay} activeOpacity={1} onPress={() => setOpen(false)}>
          <TouchableOpacity activeOpacity={1} style={[s.sheet, { backgroundColor: isDark ? palette.neutral900 : '#ffffff', borderColor: GOLD_BORDER }]}>
            <View style={s.head}>
              <Text style={[s.title, { color: colors.text }]}>Teknisi penanggung jawab</Text>
              <TouchableOpacity onPress={() => setOpen(false)} hitSlop={10}><X size={20} color={colors.textSecondary} /></TouchableOpacity>
            </View>
            {options.length > 6 && (
              <View style={[s.search, { borderColor: GOLD_BORDER, backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : palette.neutral50 }]}>
                <Search size={16} color={colors.textSecondary} />
                <TextInput value={q} onChangeText={setQ} placeholder="Cari teknisi" placeholderTextColor={colors.textSecondary} style={[s.searchInput, { color: colors.text }]} />
              </View>
            )}
            <FlatList
              data={list}
              keyExtractor={(i) => i.id || '_empty'}
              keyboardShouldPersistTaps="handled"
              style={{ maxHeight: 380 }}
              ListEmptyComponent={<Text style={[s.empty, { color: colors.textSecondary }]}>Belum ada teknisi</Text>}
              renderItem={({ item }) => {
                const active = (value || '') === item.id;
                return (
                  <TouchableOpacity
                    style={[s.row, { borderBottomColor: GOLD_DIVIDER }, active && { backgroundColor: alpha(palette.brand500, isDark ? 0.16 : 0.1) }]}
                    onPress={() => pick(item.id)}
                  >
                    <Text style={[s.rowText, { color: item.id ? colors.text : colors.textSecondary }]} numberOfLines={1}>{item.id ? name(item) : item.username}</Text>
                    {active && <Check size={18} color={colors.gold} />}
                  </TouchableOpacity>
                );
              }}
            />
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13, gap: 8 },
  fieldText: { flex: 1, fontSize: 15, fontWeight: '600' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: 20 },
  sheet: { borderRadius: 18, borderWidth: 1, padding: 16 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 16, fontWeight: '800' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, marginBottom: 8 },
  searchInput: { flex: 1, paddingVertical: 8, fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, paddingHorizontal: 6, borderBottomWidth: 1 },
  rowText: { flex: 1, fontSize: 15, fontWeight: '600' },
  empty: { textAlign: 'center', paddingVertical: 20 },
});
