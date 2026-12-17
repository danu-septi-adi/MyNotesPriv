import { View, Text, StyleSheet, FlatList, TouchableOpacity, ScrollView } from 'react-native';
import { useState, useCallback, useMemo } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import db from '../../database';
import { useColors } from '../../hooks/useColors';
import { useCurrency } from '../../hooks/useCurrency';
import { currencies } from '../../constants/currencies';
import { Spacing, BorderRadius, Typography } from '../../constants/theme';
import Button from '../../components/Button';
import Input from '../../components/Input';
import ModalForm from '../../components/ModalForm';
import DatePicker from '../../components/DatePicker';
import PeriodFilter from '../../components/PeriodFilter';
import { createDefaultPeriod, getPeriodRange } from '../../utils/dateRange';

interface Tx {
  id: number;
  amount: number;
  category_id: number;
  type: string;
  date: string;
  note: string;
  currency: string;
  category_name?: string;
  color?: string;
}
interface Cat {
  id: number;
  name: string;
  type: string;
  color: string;
}
interface CatSummary {
  name: string;
  color: string;
  income: number;
  expense: number;
  net: number;
  count: number;
}

export default function FinanceScreen() {
  const { colors, shadow } = useColors();
  const { format: fmt, convert, displayCode, nativeCode, allCurrencies } = useCurrency();
  const insets = useSafeAreaInsets();
  const c = colors;

  const [period, setPeriod] = useState(() => createDefaultPeriod('month'));
  const range = useMemo(() => getPeriodRange(period), [period]);

  const [txs, setTxs] = useState<Tx[]>([]);
  const [viewMode, setViewMode] = useState<'list' | 'category'>('list');
  const [filter, setFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [cats, setCats] = useState<Cat[]>([]);
  const [modal, setModal] = useState(false);
  const [amount, setAmount] = useState('');
  const [selCat, setSelCat] = useState<number | null>(null);
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [txCurrency, setTxCurrency] = useState(nativeCode || 'IDR');
  const [error, setError] = useState('');

  const loadTxs = useCallback(() => {
    const hasRange = Boolean(range.start && range.end);
    const rows = db.getAllSync(
      hasRange
        ? `SELECT t.*, c.name as category_name, c.color FROM transactions t LEFT JOIN categories c ON t.category_id = c.id WHERE t.date >= ? AND t.date <= ? ORDER BY t.date DESC, t.created_at DESC`
        : `SELECT t.*, c.name as category_name, c.color FROM transactions t LEFT JOIN categories c ON t.category_id = c.id ORDER BY t.date DESC, t.created_at DESC LIMIT 200`,
      hasRange ? [range.start!, range.end!] : []
    ) as Tx[];
    setTxs(rows);
  }, [range.start, range.end]);

  const loadCats = useCallback((t: string) => {
    setCats(db.getAllSync(`SELECT * FROM categories WHERE type = ? OR type = "both"`, [t]) as Cat[]);
  }, []);

  useFocusEffect(useCallback(() => { loadTxs(); loadCats(type); }, [loadTxs, loadCats, type]));

  const { totals, categoryBreakdown } = useMemo(() => {
    let inc = 0;
    let exp = 0;
    const map: Record<string, CatSummary> = {};

    for (const t of txs) {
      const val = convert(t.amount || 0, t.currency || 'IDR', displayCode);
      if (t.type === 'income') inc += val;
      else if (t.type === 'expense') exp += val;

      const name = t.category_name || 'Lainnya';
      if (!map[name]) {
        map[name] = { name, color: t.color || '#94A3B8', income: 0, expense: 0, net: 0, count: 0 };
      }
      if (t.type === 'income') {
        map[name].income += val;
        map[name].net += val;
      } else {
        map[name].expense += val;
        map[name].net -= val;
      }
      map[name].count += 1;
    }

    const list = Object.values(map).sort((a, b) => Math.abs(b.net) - Math.abs(a.net));
    return {
      totals: { income: inc, expense: exp, count: txs.length },
      categoryBreakdown: list,
    };
  }, [txs, convert, displayCode]);

  const addTx = () => {
    setError('');
    const a = parseFloat(amount);
    if (!amount || isNaN(a) || a <= 0) { setError('Jumlah tidak valid'); return; }
    if (!selCat) { setError('Pilih kategori terlebih dahulu'); return; }
    db.runSync(
      'INSERT INTO transactions (amount, category_id, type, date, note, currency) VALUES (?, ?, ?, ?, ?, ?)',
      [a, selCat, type, date, note, txCurrency]
    );
    setModal(false);
    setAmount('');
    setNote('');
    setSelCat(null);
    setError('');
    loadTxs();
  };

  const delTx = (id: number) => {
    db.runSync('DELETE FROM transactions WHERE id = ?', [id]);
    loadTxs();
  };

  const netBalance = totals.income - totals.expense;
  const isNegative = netBalance < 0;
  const filteredTxs = filter === 'all' ? txs : txs.filter(t => t.type === filter);
  const maxAbsCat = Math.max(...categoryBreakdown.map(cItem => Math.abs(cItem.net)), 1);

  return (
    <View style={[st.c, { backgroundColor: c.bg }]}>
      {/* Header */}
      <View style={[st.header, { paddingTop: insets.top + 14, backgroundColor: c.surface, borderBottomColor: c.surfaceBorder }]}>
        <View>
          <Text style={[st.title, { color: c.text }]}>Keuangan</Text>
          <Text style={[st.sub, { color: c.textMuted }]}>{totals.count} transaksi • {range.label}</Text>
        </View>
        <TouchableOpacity
          style={[st.fab, { backgroundColor: c.primary }, shadow.md]}
          onPress={() => { setTxCurrency(nativeCode || 'IDR'); setModal(true); }}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons name="plus" size={26} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Period Filter */}
      <PeriodFilter value={period} onChange={setPeriod} />

      {/* Net Balance Banner */}
      <View style={[st.netCard, { backgroundColor: c.surface, borderColor: isNegative ? c.error + '45' : c.surfaceBorder }, shadow.sm]}>
        <View style={st.netTopRow}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 12, fontWeight: '600', color: c.textMuted }}>Saldo Bersih ({displayCode})</Text>
            <Text style={[st.netVal, { color: isNegative ? c.error : c.text }]} numberOfLines={1} adjustsFontSizeToFit>
              {fmt(netBalance)}
            </Text>
          </View>
          <View style={[st.netBadge, { backgroundColor: isNegative ? c.errorBg : c.successBg }]}>
            <MaterialCommunityIcons
              name={isNegative ? 'trending-down' : 'trending-up'}
              size={14}
              color={isNegative ? c.error : c.success}
            />
            <Text style={{ fontSize: 11, fontWeight: '700', color: isNegative ? c.error : c.success }}>
              {isNegative ? 'Defisit' : netBalance > 0 ? 'Surplus' : 'Seimbang'}
            </Text>
          </View>
        </View>

        <View style={st.summaryRow}>
          <View style={[st.summary, { backgroundColor: c.successBg }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 2 }}>
              <MaterialCommunityIcons name="arrow-up-circle" size={13} color={c.success} />
              <Text style={[st.summaryLabel, { color: c.textSecondary }]}>Pemasukan</Text>
            </View>
            <Text style={[st.summaryVal, { color: c.success }]} numberOfLines={1} adjustsFontSizeToFit>
              {fmt(totals.income)}
            </Text>
          </View>
          <View style={[st.summary, { backgroundColor: c.errorBg }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 2 }}>
              <MaterialCommunityIcons name="arrow-down-circle" size={13} color={c.error} />
              <Text style={[st.summaryLabel, { color: c.textSecondary }]}>Pengeluaran</Text>
            </View>
            <Text style={[st.summaryVal, { color: c.error }]} numberOfLines={1} adjustsFontSizeToFit>
              {fmt(totals.expense)}
            </Text>
          </View>
        </View>
      </View>

      {/* View Mode Switcher: Transaksi vs Per Kategori (+/-) */}
      <View style={st.viewSwitchRow}>
        <TouchableOpacity
          style={[st.viewSwitchBtn, viewMode === 'list' && { backgroundColor: c.primaryBg, borderColor: c.primary }, { borderColor: c.surfaceBorder }]}
          onPress={() => setViewMode('list')}
        >
          <MaterialCommunityIcons name="format-list-bulleted" size={16} color={viewMode === 'list' ? c.primary : c.textMuted} />
          <Text style={{ fontSize: 12, fontWeight: '700', color: viewMode === 'list' ? c.primary : c.textMuted }}>
            Transaksi ({filteredTxs.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[st.viewSwitchBtn, viewMode === 'category' && { backgroundColor: c.primaryBg, borderColor: c.primary }, { borderColor: c.surfaceBorder }]}
          onPress={() => setViewMode('category')}
        >
          <MaterialCommunityIcons name="shape-outline" size={16} color={viewMode === 'category' ? c.primary : c.textMuted} />
          <Text style={{ fontSize: 12, fontWeight: '700', color: viewMode === 'category' ? c.primary : c.textMuted }}>
            Per Kategori (+/-)
          </Text>
        </TouchableOpacity>
      </View>

      {viewMode === 'list' ? (
        <>
          {/* Filter Pills */}
          <View style={st.filterRow}>
            {([
              { key: 'all', label: 'Semua' },
              { key: 'income', label: 'Pemasukan' },
              { key: 'expense', label: 'Pengeluaran' },
            ] as const).map(f => {
              const active = filter === f.key;
              return (
                <TouchableOpacity
                  key={f.key}
                  style={[
                    st.filterChip,
                    { backgroundColor: active ? c.primary : c.surface, borderColor: active ? c.primary : c.surfaceBorder },
                  ]}
                  onPress={() => setFilter(f.key)}
                >
                  <Text style={[st.filterText, { color: active ? '#fff' : c.textSecondary }]}>{f.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <FlatList
            data={filteredTxs}
            keyExtractor={i => i.id.toString()}
            contentContainerStyle={st.list}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => {
              const isIncome = item.type === 'income';
              return (
                <View style={[st.card, { backgroundColor: c.surface, borderColor: c.surfaceBorder }, shadow.sm]}>
                  <View style={[st.dot, { backgroundColor: item.color || (isIncome ? c.success : c.error) }]} />
                  <View style={st.cardBody}>
                    <View style={st.cardRow}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                        <View style={[st.catIcon, { backgroundColor: (item.color || c.primary) + '20' }]}>
                          <MaterialCommunityIcons
                            name={isIncome ? 'arrow-up-bold' : 'arrow-down-bold'}
                            size={14}
                            color={item.color || (isIncome ? c.success : c.error)}
                          />
                        </View>
                        <Text style={[st.cardCat, { color: c.text }]} numberOfLines={1}>
                          {item.category_name || 'Lainnya'}
                        </Text>
                      </View>
                      <Text
                        style={[st.cardAmount, { color: isIncome ? c.success : c.error }]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        {isIncome ? '+' : '-'}{fmt(Math.abs(item.amount), item.currency || 'IDR')}
                      </Text>
                    </View>

                    {item.note ? <Text style={[st.cardNote, { color: c.textMuted }]} numberOfLines={2}>{item.note}</Text> : null}

                    <View style={[st.cardRow, { marginTop: 6 }]}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <MaterialCommunityIcons name="calendar-outline" size={12} color={c.textMuted} />
                        <Text style={[st.cardDate, { color: c.textMuted }]}>
                          {new Date(item.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </Text>
                        <View style={{ backgroundColor: c.gray100, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 }}>
                          <Text style={{ fontSize: 10, fontWeight: '600', color: c.textMuted }}>{item.currency || 'IDR'}</Text>
                        </View>
                      </View>
                      <TouchableOpacity onPress={() => delTx(item.id)} style={st.delBtn}>
                        <MaterialCommunityIcons name="trash-can-outline" size={18} color={c.textMuted} />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              );
            }}
            ListEmptyComponent={
              <View style={st.empty}>
                <View style={[st.emptyIcon, { backgroundColor: c.primaryBg }]}>
                  <MaterialCommunityIcons name="wallet-outline" size={40} color={c.primary} />
                </View>
                <Text style={[st.emptyTitle, { color: c.text }]}>Belum Ada Transaksi</Text>
                <Text style={[st.emptyDesc, { color: c.textMuted }]}>Tidak ada transaksi pada periode {range.label}</Text>
              </View>
            }
          />
        </>
      ) : (
        <FlatList
          data={categoryBreakdown}
          keyExtractor={i => i.name}
          contentContainerStyle={[st.list, { paddingTop: 6 }]}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const isPos = item.net >= 0;
            const barPct = Math.min((Math.abs(item.net) / maxAbsCat) * 100, 100);
            return (
              <View style={[st.catCard, { backgroundColor: c.surface, borderColor: c.surfaceBorder }, shadow.sm]}>
                <View style={st.cardRow}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                    <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: item.color }} />
                    <View>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: c.text }}>{item.name}</Text>
                      <Text style={{ fontSize: 11, color: c.textMuted }}>{item.count} transaksi</Text>
                    </View>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ fontSize: 15, fontWeight: '800', color: isPos ? c.success : c.error }}>
                      {isPos ? '+' : ''}{fmt(item.net)}
                    </Text>
                    <View style={{ backgroundColor: isPos ? c.successBg : c.errorBg, paddingHorizontal: 6, paddingVertical: 1, borderRadius: 4, marginTop: 2 }}>
                      <Text style={{ fontSize: 9, fontWeight: '700', color: isPos ? c.success : c.error }}>
                        {isPos ? 'PLUS' : 'MINUS'}
                      </Text>
                    </View>
                  </View>
                </View>
                <View style={{ height: 6, backgroundColor: c.gray100, borderRadius: 3, marginTop: 10, overflow: 'hidden' }}>
                  <View style={{ height: 6, width: `${barPct}%`, backgroundColor: isPos ? c.success : c.error, borderRadius: 3 }} />
                </View>
                {item.income > 0 && item.expense > 0 && (
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
                    <Text style={{ fontSize: 11, color: c.success }}>Masuk: +{fmt(item.income)}</Text>
                    <Text style={{ fontSize: 11, color: c.error }}>Keluar: -{fmt(item.expense)}</Text>
                  </View>
                )}
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={st.empty}>
              <MaterialCommunityIcons name="shape-outline" size={48} color={c.textMuted} />
              <Text style={[st.emptyTitle, { color: c.text }]}>Belum Ada Data Kategori</Text>
              <Text style={[st.emptyDesc, { color: c.textMuted }]}>Tidak ada transaksi pada periode {range.label}</Text>
            </View>
          }
        />
      )}

      {/* Add Transaction Modal */}
      <ModalForm
        visible={modal}
        title="Tambah Transaksi"
        onClose={() => setModal(false)}
        footer={
          <View style={{ flexDirection: 'row', gap: Spacing.md }}>
            <Button title="Batal" variant="secondary" style={{ flex: 1 }} onPress={() => setModal(false)} />
            <Button title="Simpan" style={{ flex: 1 }} onPress={addTx} />
          </View>
        }
      >
        <View style={st.typeRow}>
          {(['expense', 'income'] as const).map(t => {
            const active = type === t;
            const activeBg = t === 'expense' ? c.error : c.success;
            return (
              <TouchableOpacity
                key={t}
                style={[st.typeBtn, { borderColor: active ? activeBg : c.surfaceBorder, backgroundColor: active ? activeBg : c.gray50 }]}
                onPress={() => { setType(t); setSelCat(null); loadCats(t); }}
              >
                <MaterialCommunityIcons name={t === 'expense' ? 'arrow-down' : 'arrow-up'} size={18} color={active ? '#fff' : c.textMuted} />
                <Text style={[st.typeText, { color: active ? '#fff' : c.textSecondary }]}>
                  {t === 'expense' ? 'Pengeluaran' : 'Pemasukan'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[st.label, { color: c.textSecondary }]}>Kategori</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: Spacing.lg, paddingHorizontal: Spacing.md }}>
          {cats.filter(x => x.type === type || x.type === 'both').map(cat => {
            const active = selCat === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                style={[st.chip, { borderColor: active ? c.primary : c.surfaceBorder, backgroundColor: active ? c.primaryBg : c.gray50 }]}
                onPress={() => setSelCat(cat.id)}
              >
                <View style={[st.chipDot, { backgroundColor: cat.color }]} />
                <Text style={[st.chipText, { color: active ? c.primary : c.textSecondary, fontWeight: active ? '700' : '500' }]}>
                  {cat.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <Input label="Jumlah" icon="currency-usd" keyboardType="numeric" value={amount} onChangeText={setAmount} placeholder="0" error={error} />

        <Text style={[st.label, { color: c.textSecondary }]}>Mata Uang</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: Spacing.md, paddingHorizontal: Spacing.md }}>
          {allCurrencies.map(cur => {
            const active = txCurrency === cur.code;
            return (
              <TouchableOpacity
                key={cur.code}
                style={[st.chip, { borderColor: active ? c.primary : c.surfaceBorder, backgroundColor: active ? c.primaryBg : c.gray50 }]}
                onPress={() => setTxCurrency(cur.code)}
              >
                <Text style={[st.chipText, { color: active ? c.primary : c.textSecondary, fontWeight: active ? '700' : '500' }]}>
                  {cur.code}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <Input label="Catatan" value={note} onChangeText={setNote} placeholder="Tambahkan catatan..." />
        <DatePicker label="Tanggal" value={date} onChange={setDate} />
      </ModalForm>
    </View>
  );
}

const st = StyleSheet.create({
  c: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
  },
  title: { ...Typography.h2 },
  sub: { ...Typography.caption, marginTop: 2 },
  fab: { width: 46, height: 46, borderRadius: 23, justifyContent: 'center', alignItems: 'center' },
  netCard: {
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.sm,
    padding: Spacing.md + 2,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
  },
  netTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  netVal: { fontSize: 24, fontWeight: '800', letterSpacing: -0.5, marginTop: 2 },
  netBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: BorderRadius.full },
  summaryRow: { flexDirection: 'row', gap: Spacing.sm },
  summary: { flex: 1, borderRadius: BorderRadius.md, padding: Spacing.sm + 2 },
  summaryVal: { fontSize: 15, fontWeight: '700' },
  summaryLabel: { fontSize: 11, fontWeight: '600' },
  viewSwitchRow: { flexDirection: 'row', gap: Spacing.sm, paddingHorizontal: Spacing.lg, marginTop: Spacing.md },
  viewSwitchBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  filterRow: { flexDirection: 'row', gap: Spacing.sm, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm },
  filterChip: { paddingHorizontal: 13, paddingVertical: 6, borderRadius: BorderRadius.full, borderWidth: 1 },
  filterText: { fontSize: 12, fontWeight: '700' },
  list: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.xxxl },
  card: { flexDirection: 'row', borderRadius: BorderRadius.lg, marginBottom: Spacing.md, overflow: 'hidden', borderWidth: 1 },
  catCard: { borderRadius: BorderRadius.lg, padding: Spacing.lg, marginBottom: Spacing.md, borderWidth: 1 },
  dot: { width: 4 },
  cardBody: { flex: 1, padding: Spacing.md + 2 },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  catIcon: { width: 28, height: 28, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  cardCat: { ...Typography.smallBold, flex: 1 },
  cardAmount: { fontSize: 15, fontWeight: '800', marginLeft: 8 },
  cardNote: { ...Typography.caption, marginTop: 6 },
  cardDate: { fontSize: 11 },
  delBtn: { padding: Spacing.xs, minWidth: 32, minHeight: 32, justifyContent: 'center', alignItems: 'center' },
  empty: { alignItems: 'center', paddingVertical: 56, paddingHorizontal: Spacing.xl },
  emptyIcon: { width: 70, height: 70, borderRadius: 35, justifyContent: 'center', alignItems: 'center', marginBottom: Spacing.md },
  emptyTitle: { ...Typography.h4, marginBottom: Spacing.xs },
  emptyDesc: { ...Typography.small, textAlign: 'center' },
  typeRow: { flexDirection: 'row', gap: Spacing.md, paddingHorizontal: Spacing.lg, marginBottom: Spacing.lg },
  typeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, paddingVertical: 13, borderWidth: 1.5, borderRadius: BorderRadius.md, minHeight: 48 },
  typeText: { ...Typography.smallBold },
  label: { ...Typography.smallBold, marginBottom: Spacing.sm, paddingHorizontal: Spacing.lg },
  chip: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs, borderWidth: 1.5, borderRadius: BorderRadius.full, marginRight: 8, minHeight: 40 },
  chipDot: { width: 8, height: 8, borderRadius: 4 },
  chipText: { ...Typography.small },
});
