import { View, Text, TouchableOpacity, Modal, StyleSheet, Keyboard, ScrollView } from 'react-native';
import { useState, useMemo } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useColors } from '../hooks/useColors';
import { Spacing, BorderRadius } from '../constants/theme';
import Button from './Button';

interface Props {
  value: string;
  onChange: (date: string) => void;
  label?: string;
}

const MONTHS_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const DAYS_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const DAYS_FULL = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toIso(y: number, m: number, d: number): string {
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

function parseIso(str: string): { y: number; m: number; d: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(str || ''));
  if (match) {
    const y = Number(match[1]);
    const m = Math.min(Math.max(Number(match[2]), 1), 12);
    const maxD = new Date(y, m, 0).getDate();
    const d = Math.min(Math.max(Number(match[3]), 1), maxD);
    return { y, m, d };
  }
  const now = new Date();
  return { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
}

function formatReadable(iso: string, long = false): string {
  if (!iso) return 'Pilih tanggal';
  const { y, m, d } = parseIso(iso);
  const dt = new Date(y, m - 1, d);
  const dow = long ? DAYS_FULL[dt.getDay()] : DAYS_SHORT[dt.getDay()];
  const mon = long ? MONTHS_ID[m - 1] : MONTHS_SHORT[m - 1];
  return `${dow}, ${d} ${mon} ${y}`;
}

export default function DatePicker({ value, onChange, label }: Props) {
  const { colors, shadow } = useColors();
  const c = colors;

  const todayObj = useMemo(() => {
    const n = new Date();
    return { y: n.getFullYear(), m: n.getMonth() + 1, d: n.getDate(), iso: toIso(n.getFullYear(), n.getMonth() + 1, n.getDate()) };
  }, []);

  const parsed = useMemo(() => parseIso(value), [value]);

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(parsed.y);
  const [viewMonth, setViewMonth] = useState(parsed.m);
  const [tempDate, setTempDate] = useState(value || todayObj.iso);
  const [yearPickerMode, setYearPickerMode] = useState(false);

  const openModal = () => {
    Keyboard.dismiss();
    const p = parseIso(value);
    setViewYear(p.y);
    setViewMonth(p.m);
    setTempDate(value || todayObj.iso);
    setYearPickerMode(false);
    setOpen(true);
  };

  const shiftMonth = (delta: number) => {
    let m = viewMonth + delta;
    let y = viewYear;
    if (m > 12) { m = 1; y += 1; }
    if (m < 1) { m = 12; y -= 1; }
    setViewMonth(m);
    setViewYear(y);
  };

  const applyQuick = (offsetDays: number) => {
    const dt = new Date();
    dt.setDate(dt.getDate() + offsetDays);
    const y = dt.getFullYear();
    const m = dt.getMonth() + 1;
    const d = dt.getDate();
    const iso = toIso(y, m, d);
    setTempDate(iso);
    setViewYear(y);
    setViewMonth(m);
    setYearPickerMode(false);
  };

  const confirm = () => {
    onChange(tempDate);
    setOpen(false);
  };

  // Build calendar cells (6 rows x 7 cols or exact weeks)
  const cells = useMemo(() => {
    const firstDow = new Date(viewYear, viewMonth - 1, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
    const arr: (number | null)[] = [];
    for (let i = 0; i < firstDow; i++) arr.push(null);
    for (let d = 1; d <= daysInMonth; d++) arr.push(d);
    while (arr.length % 7 !== 0) arr.push(null);
    return arr;
  }, [viewYear, viewMonth]);

  const yearsList = useMemo(() => {
    const base = todayObj.y;
    const out: number[] = [];
    for (let y = base - 6; y <= base + 5; y++) out.push(y);
    return out;
  }, [todayObj.y]);

  const tempParsed = parseIso(tempDate);

  return (
    <View style={{ marginBottom: Spacing.md, paddingHorizontal: Spacing.lg }}>
      {label && (
        <Text style={{ fontSize: 13, fontWeight: '600', color: c.textSecondary, marginBottom: 6 }}>
          {label}
        </Text>
      )}

      {/* Modern Trigger Field */}
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={openModal}
        style={[
          st.trigger,
          {
            backgroundColor: c.gray50,
            borderColor: c.surfaceBorder,
          },
        ]}
      >
        <View style={[st.triggerIcon, { backgroundColor: c.primaryBg }]}>
          <MaterialCommunityIcons name="calendar-month" size={18} color={c.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: c.text }}>
            {formatReadable(value, true)}
          </Text>
          <Text style={{ fontSize: 11, color: c.textMuted }}>{value || 'YYYY-MM-DD'}</Text>
        </View>
        <MaterialCommunityIcons name="chevron-down" size={20} color={c.textMuted} />
      </TouchableOpacity>

      {/* Interactive Calendar Modal */}
      <Modal
        visible={open}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <View style={st.overlay}>
          <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={() => setOpen(false)} />

          <View style={[st.modalCard, { backgroundColor: c.surface, borderColor: c.surfaceBorder }, shadow.lg]}>
            {/* Top Colored Banner */}
            <View style={[st.banner, { backgroundColor: c.primary }]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <TouchableOpacity
                  onPress={() => setYearPickerMode(v => !v)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                >
                  <Text style={{ fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.85)' }}>
                    {tempParsed.y}
                  </Text>
                  <MaterialCommunityIcons
                    name={yearPickerMode ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color="rgba(255,255,255,0.85)"
                  />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setOpen(false)} style={{ padding: 2 }}>
                  <MaterialCommunityIcons name="close" size={20} color="#fff" />
                </TouchableOpacity>
              </View>
              <Text style={st.bannerDate}>{formatReadable(tempDate, true)}</Text>
            </View>

            {/* Quick Presets */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={st.quickRow}
            >
              {[
                { label: 'Hari Ini', offset: 0 },
                { label: 'Kemarin', offset: -1 },
                { label: 'Besok', offset: 1 },
                { label: '7 Hari Lalu', offset: -7 },
              ].map(q => {
                const dt = new Date();
                dt.setDate(dt.getDate() + q.offset);
                const iso = toIso(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
                const active = tempDate === iso;
                return (
                  <TouchableOpacity
                    key={q.label}
                    onPress={() => applyQuick(q.offset)}
                    style={[
                      st.quickChip,
                      {
                        backgroundColor: active ? c.primaryBg : c.gray50,
                        borderColor: active ? c.primary : c.surfaceBorder,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: active ? c.primary : c.textSecondary }}>
                      {q.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Month / Year Controls */}
            <View style={st.navRow}>
              <TouchableOpacity
                style={[st.navBtn, { backgroundColor: c.gray100 }]}
                onPress={() => shiftMonth(-1)}
              >
                <MaterialCommunityIcons name="chevron-left" size={20} color={c.text} />
              </TouchableOpacity>
              <TouchableOpacity
                style={st.navTitleBtn}
                onPress={() => setYearPickerMode(v => !v)}
              >
                <Text style={{ fontSize: 15, fontWeight: '800', color: c.text }}>
                  {MONTHS_ID[viewMonth - 1]} {viewYear}
                </Text>
                <MaterialCommunityIcons
                  name={yearPickerMode ? 'menu-up' : 'menu-down'}
                  size={18}
                  color={c.primary}
                />
              </TouchableOpacity>
              <TouchableOpacity
                style={[st.navBtn, { backgroundColor: c.gray100 }]}
                onPress={() => shiftMonth(1)}
              >
                <MaterialCommunityIcons name="chevron-right" size={20} color={c.text} />
              </TouchableOpacity>
            </View>

            {yearPickerMode ? (
              /* Year Grid */
              <View style={st.yearGrid}>
                {yearsList.map(y => {
                  const active = y === viewYear;
                  return (
                    <TouchableOpacity
                      key={y}
                      style={[
                        st.yearCell,
                        {
                          backgroundColor: active ? c.primary : c.gray50,
                          borderColor: active ? c.primary : c.surfaceBorder,
                        },
                      ]}
                      onPress={() => {
                        setViewYear(y);
                        setYearPickerMode(false);
                      }}
                    >
                      <Text style={{ fontSize: 14, fontWeight: '700', color: active ? '#fff' : c.text }}>
                        {y}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : (
              /* Calendar Grid */
              <View style={{ paddingHorizontal: 14 }}>
                <View style={st.weekRow}>
                  {DAYS_SHORT.map((d, i) => (
                    <Text
                      key={d}
                      style={[
                        st.weekLabel,
                        { color: i === 0 ? c.error : c.textMuted },
                      ]}
                    >
                      {d}
                    </Text>
                  ))}
                </View>

                <View style={st.daysGrid}>
                  {cells.map((day, idx) => {
                    if (day === null) {
                      return <View key={`empty-${idx}`} style={st.daySlot} />;
                    }
                    const iso = toIso(viewYear, viewMonth, day);
                    const isSelected = iso === tempDate;
                    const isToday = iso === todayObj.iso;
                    const isSunday = idx % 7 === 0;

                    return (
                      <View key={iso} style={st.daySlot}>
                        <TouchableOpacity
                          activeOpacity={0.7}
                          onPress={() => setTempDate(iso)}
                          style={[
                            st.dayCircle,
                            isSelected && { backgroundColor: c.primary },
                            !isSelected && isToday && { borderWidth: 1.5, borderColor: c.primary, backgroundColor: c.primaryBg },
                          ]}
                        >
                          <Text
                            style={{
                              fontSize: 13,
                              fontWeight: isSelected || isToday ? '800' : '600',
                              color: isSelected
                                ? '#fff'
                                : isToday
                                  ? c.primary
                                  : isSunday
                                    ? c.error
                                    : c.text,
                            }}
                          >
                            {day}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Footer */}
            <View style={[st.footer, { borderTopColor: c.surfaceBorder }]}>
              <Button title="Batal" variant="secondary" size="sm" style={{ flex: 1 }} onPress={() => setOpen(false)} />
              <Button title="Pilih Tanggal" size="sm" style={{ flex: 1 }} onPress={confirm} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const st = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderRadius: BorderRadius.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minHeight: 50,
  },
  triggerIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  modalCard: {
    borderRadius: BorderRadius.xxl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  banner: {
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  bannerDate: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
    marginTop: 4,
    letterSpacing: -0.3,
  },
  quickRow: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 4,
    gap: 6,
  },
  quickChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  navTitleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  weekLabel: {
    width: '14.2857%',
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingBottom: 10,
  },
  daySlot: {
    width: '14.2857%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 3,
  },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  yearGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 14,
    paddingBottom: 12,
    gap: 8,
    justifyContent: 'space-between',
  },
  yearCell: {
    width: '30.5%',
    paddingVertical: 12,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  footer: {
    flexDirection: 'row',
    gap: Spacing.sm,
    padding: 14,
    borderTopWidth: 1,
  },
});
