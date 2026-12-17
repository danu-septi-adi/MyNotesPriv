import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal } from 'react-native';
import { useState } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useColors } from '../hooks/useColors';
import { Spacing, BorderRadius } from '../constants/theme';
import { PeriodMode, PeriodState, getPeriodRange, shiftPeriod } from '../utils/dateRange';
import DatePicker from './DatePicker';
import Button from './Button';

interface Props {
  value: PeriodState;
  onChange: (next: PeriodState) => void;
  showAll?: boolean;
  compact?: boolean;
}

const MODE_OPTIONS: { key: PeriodMode; label: string }[] = [
  { key: '7d', label: '7 Hari' },
  { key: 'month', label: 'Bulan' },
  { key: 'year', label: 'Tahun' },
  { key: 'custom', label: 'Kustom' },
  { key: 'all', label: 'Semua' },
];

export default function PeriodFilter({ value, onChange, showAll = true, compact = false }: Props) {
  const { colors } = useColors();
  const c = colors;
  const [customModal, setCustomModal] = useState(false);
  const [tempStart, setTempStart] = useState(value.customStart);
  const [tempEnd, setTempEnd] = useState(value.customEnd);

  const range = getPeriodRange(value);
  const modes = showAll ? MODE_OPTIONS : MODE_OPTIONS.filter(m => m.key !== 'all');

  const handleModePress = (mode: PeriodMode) => {
    if (mode === 'custom') {
      setTempStart(value.customStart);
      setTempEnd(value.customEnd);
      setCustomModal(true);
    } else {
      onChange({ ...value, mode });
    }
  };

  const applyCustom = () => {
    onChange({
      ...value,
      mode: 'custom',
      customStart: tempStart,
      customEnd: tempEnd,
    });
    setCustomModal(false);
  };

  return (
    <View style={[st.wrap, compact && { paddingVertical: 6 }]}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.pillsRow}>
        {modes.map(m => {
          const active = value.mode === m.key;
          return (
            <TouchableOpacity
              key={m.key}
              style={[
                st.pill,
                {
                  backgroundColor: active ? c.primary : c.surface,
                  borderColor: active ? c.primary : c.surfaceBorder,
                },
              ]}
              onPress={() => handleModePress(m.key)}
              activeOpacity={0.75}
            >
              <Text style={[st.pillText, { color: active ? '#fff' : c.textSecondary }]}>{m.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Navigator bar for Month / Year / Custom */}
      {(value.mode === 'month' || value.mode === 'year') && (
        <View style={st.navRow}>
          <TouchableOpacity
            style={[st.navArrow, { backgroundColor: c.surface, borderColor: c.surfaceBorder }]}
            onPress={() => onChange(shiftPeriod(value, -1))}
          >
            <MaterialCommunityIcons name="chevron-left" size={18} color={c.text} />
          </TouchableOpacity>
          <View style={[st.navCenter, { backgroundColor: c.surface, borderColor: c.surfaceBorder }]}>
            <MaterialCommunityIcons name="calendar-month-outline" size={15} color={c.primary} />
            <Text style={[st.navLabel, { color: c.text }]}>{range.label}</Text>
          </View>
          <TouchableOpacity
            style={[st.navArrow, { backgroundColor: c.surface, borderColor: c.surfaceBorder }]}
            onPress={() => onChange(shiftPeriod(value, 1))}
          >
            <MaterialCommunityIcons name="chevron-right" size={18} color={c.text} />
          </TouchableOpacity>
        </View>
      )}

      {value.mode === 'custom' && (
        <TouchableOpacity
          style={[st.customBar, { backgroundColor: c.surface, borderColor: c.primary + '50' }]}
          onPress={() => {
            setTempStart(value.customStart);
            setTempEnd(value.customEnd);
            setCustomModal(true);
          }}
        >
          <MaterialCommunityIcons name="calendar-range" size={16} color={c.primary} />
          <Text style={[st.navLabel, { color: c.text, flex: 1 }]}>{range.label}</Text>
          <Text style={{ fontSize: 11, fontWeight: '700', color: c.primary }}>Ubah</Text>
        </TouchableOpacity>
      )}

      {/* Custom Range Modal */}
      <Modal visible={customModal} transparent animationType="fade" onRequestClose={() => setCustomModal(false)}>
        <View style={st.modalOverlay}>
          <View style={[st.modalCard, { backgroundColor: c.surface, borderColor: c.surfaceBorder }]}>
            <View style={st.modalHeader}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: c.text }}>Pilih Durasi Kustom</Text>
              <TouchableOpacity onPress={() => setCustomModal(false)}>
                <MaterialCommunityIcons name="close" size={22} color={c.textMuted} />
              </TouchableOpacity>
            </View>
            <DatePicker label="Dari Tanggal" value={tempStart} onChange={setTempStart} />
            <DatePicker label="Sampai Tanggal" value={tempEnd} onChange={setTempEnd} />
            <View style={{ flexDirection: 'row', gap: Spacing.md, paddingHorizontal: Spacing.lg, marginTop: Spacing.sm }}>
              <Button title="Batal" variant="secondary" style={{ flex: 1 }} onPress={() => setCustomModal(false)} />
              <Button title="Terapkan" style={{ flex: 1 }} onPress={applyCustom} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { paddingTop: 10, paddingBottom: 4 },
  pillsRow: { paddingHorizontal: Spacing.lg, gap: 6 },
  pill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  pillText: { fontSize: 12, fontWeight: '700' },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: Spacing.lg,
    marginTop: 8,
  },
  navArrow: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  navCenter: {
    flex: 1,
    height: 36,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  navLabel: { fontSize: 13, fontWeight: '700' },
  customBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: Spacing.lg,
    marginTop: 8,
    paddingHorizontal: 12,
    height: 38,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  modalCard: {
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    paddingVertical: Spacing.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
  },
});
