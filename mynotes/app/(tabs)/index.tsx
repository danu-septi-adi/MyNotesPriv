import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity } from 'react-native';
import { useCallback, useState, useMemo } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import db from '../../database';
import { useColors } from '../../hooks/useColors';
import { useCurrency } from '../../hooks/useCurrency';
import { Spacing, BorderRadius, Typography } from '../../constants/theme';
import PeriodFilter from '../../components/PeriodFilter';
import { createDefaultPeriod, getPeriodRange } from '../../utils/dateRange';

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 11) return 'Selamat Pagi';
  if (h < 15) return 'Selamat Siang';
  if (h < 18) return 'Selamat Sore';
  return 'Selamat Malam';
}

interface CatBreakdown {
  name: string;
  color: string;
  net: number;
  count: number;
}

export default function DashboardScreen() {
  const { colors, shadow } = useColors();
  const { format: fmt, convert, displayCode } = useCurrency();
  const insets = useSafeAreaInsets();
  const c = colors;

  const [period, setPeriod] = useState(() => createDefaultPeriod('month'));
  const range = useMemo(() => getPeriodRange(period), [period]);

  const [data, setData] = useState({
    balance: 0, income: 0, expense: 0,
    periodTodos: 0, completedTodos: 0, pendingTodos: 0, periodJournals: 0,
    budgetCount: 0, budgetTotal: 0, budgetSpent: 0,
    activeDebts: 0, debtTotal: 0,
    totalTrades: 0, tradePL: 0,
    totalInvested: 0,
    wishlistCount: 0, wishlistTotal: 0,
    topCategories: [] as CatBreakdown[],
  });
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(() => {
    const hasRange = Boolean(range.start && range.end);
    const txWhere = hasRange ? 'WHERE t.date >= ? AND t.date <= ?' : '';
    const txParams = hasRange ? [range.start!, range.end!] : [];

    // Transactions & per-category net (+/-)
    const txRows = db.getAllSync(
      `SELECT t.type, COALESCE(t.currency, 'IDR') as currency, t.amount, COALESCE(c.name, 'Lainnya') as cat_name, COALESCE(c.color, '#94A3B8') as cat_color
       FROM transactions t LEFT JOIN categories c ON t.category_id = c.id ${txWhere}`,
      txParams
    ) as { type: string; currency: string; amount: number; cat_name: string; cat_color: string }[];

    let totalIncome = 0;
    let totalExpense = 0;
    const catMap: Record<string, CatBreakdown> = {};

    for (const row of txRows) {
      const val = convert(row.amount || 0, row.currency || 'IDR', displayCode);
      if (row.type === 'income') totalIncome += val;
      else if (row.type === 'expense') totalExpense += val;

      if (!catMap[row.cat_name]) {
        catMap[row.cat_name] = { name: row.cat_name, color: row.cat_color, net: 0, count: 0 };
      }
      catMap[row.cat_name].net += row.type === 'income' ? val : -val;
      catMap[row.cat_name].count += 1;
    }

    const topCategories = Object.values(catMap)
      .sort((a, b) => Math.abs(b.net) - Math.abs(a.net))
      .slice(0, 5);

    // Todos & Journals in period
    const todoWhere = hasRange ? 'WHERE date(due_date) >= date(?) AND date(due_date) <= date(?)' : '';
    const pTodos = db.getAllSync(`SELECT COUNT(*) as c FROM todos ${todoWhere}`, txParams) as any[];
    const compTodos = db.getAllSync(
      hasRange ? `SELECT COUNT(*) as c FROM todos WHERE status='completed' AND date(due_date) >= date(?) AND date(due_date) <= date(?)` : `SELECT COUNT(*) as c FROM todos WHERE status='completed'`,
      txParams
    ) as any[];
    const pendTodos = db.getAllSync(
      hasRange ? `SELECT COUNT(*) as c FROM todos WHERE status!='completed' AND date(due_date) >= date(?) AND date(due_date) <= date(?)` : `SELECT COUNT(*) as c FROM todos WHERE status!='completed'`,
      txParams
    ) as any[];
    const pJournals = db.getAllSync(
      hasRange ? `SELECT COUNT(*) as c FROM journals WHERE date >= ? AND date <= ?` : `SELECT COUNT(*) as c FROM journals`,
      txParams
    ) as any[];

    // Budgets (multi-currency accurate)
    const budgetMonthFilter = hasRange ? range.monthKey : new Date().toISOString().slice(0, 7);
    const bRows = db.getAllSync('SELECT amount, COALESCE(currency, "IDR") as currency FROM budgets WHERE month=?', [budgetMonthFilter]) as { amount: number; currency: string }[];
    const budgetTotal = bRows.reduce((s, r) => s + convert(r.amount || 0, r.currency || 'IDR', displayCode), 0);
    const sRows = db.getAllSync(
      "SELECT t.amount, COALESCE(t.currency, 'IDR') as currency FROM transactions t JOIN budgets b ON t.category_id=b.category_id WHERE b.month=? AND strftime('%Y-%m',t.date)=? AND t.type='expense'",
      [budgetMonthFilter, budgetMonthFilter]
    ) as { amount: number; currency: string }[];
    const budgetSpent = sRows.reduce((s, r) => s + convert(r.amount || 0, r.currency || 'IDR', displayCode), 0);

    // Debts, Tradings, Investings, Wishlists in period (multi-currency accurate)
    const debtRows = db.getAllSync(
      hasRange
        ? `SELECT amount, COALESCE(currency, 'IDR') as currency FROM debts WHERE status='active' AND (due_date >= ? AND due_date <= ?)`
        : `SELECT amount, COALESCE(currency, 'IDR') as currency FROM debts WHERE status='active'`,
      txParams
    ) as { amount: number; currency: string }[];
    const debtTotal = debtRows.reduce((s, r) => s + convert(r.amount || 0, r.currency || 'IDR', displayCode), 0);

    const tradeRows = db.getAllSync(
      hasRange
        ? `SELECT result, COALESCE(currency, 'IDR') as currency FROM tradings WHERE date >= ? AND date <= ?`
        : `SELECT result, COALESCE(currency, 'IDR') as currency FROM tradings`,
      txParams
    ) as { result: number; currency: string }[];
    const tradePL = tradeRows.reduce((s, r) => s + convert(r.result || 0, r.currency || 'IDR', displayCode), 0);

    const invRows = db.getAllSync(
      hasRange
        ? `SELECT total_invest, COALESCE(currency, 'IDR') as currency FROM investings WHERE date >= ? AND date <= ?`
        : `SELECT total_invest, COALESCE(currency, 'IDR') as currency FROM investings`,
      txParams
    ) as { total_invest: number; currency: string }[];
    const totalInvested = invRows.reduce((s, r) => s + convert(r.total_invest || 0, r.currency || 'IDR', displayCode), 0);

    const wishRows = db.getAllSync(
      hasRange
        ? `SELECT price, COALESCE(currency, 'IDR') as currency FROM wishlists WHERE date(created_at) >= date(?) AND date(created_at) <= date(?)`
        : `SELECT price, COALESCE(currency, 'IDR') as currency FROM wishlists`,
      txParams
    ) as { price: number; currency: string }[];
    const wishlistTotal = wishRows.reduce((s, r) => s + convert(r.price || 0, r.currency || 'IDR', displayCode), 0);

    setData({
      balance: totalIncome - totalExpense,
      income: totalIncome,
      expense: totalExpense,
      periodTodos: pTodos[0]?.c || 0,
      completedTodos: compTodos[0]?.c || 0,
      pendingTodos: pendTodos[0]?.c || 0,
      periodJournals: pJournals[0]?.c || 0,
      budgetCount: bRows.length,
      budgetTotal,
      budgetSpent,
      activeDebts: debtRows.length,
      debtTotal,
      totalTrades: tradeRows.length,
      tradePL,
      totalInvested,
      wishlistCount: wishRows.length,
      wishlistTotal,
      topCategories,
    });
  }, [convert, displayCode, range.start, range.end, range.monthKey]);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));
  const onRefresh = () => { setRefreshing(true); loadData(); setTimeout(() => setRefreshing(false), 300); };

  const quickActions = [
    { icon: 'plus-circle-outline', label: 'Transaksi', route: '/(tabs)/finance', color: c.primary },
    { icon: 'calendar-check-outline', label: 'Todo', route: '/(tabs)/activities', color: c.success },
    { icon: 'star-outline', label: 'Wishlist', route: '/(tabs)/wishlist', color: c.warning },
    { icon: 'chart-pie', label: 'Laporan', route: '/reports', color: c.info },
  ];

  const todayStr = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const isNegative = data.balance < 0;
  const heroBg = isNegative ? '#DC2626' : c.primary;
  const budgetPct = data.budgetTotal > 0 ? Math.min((data.budgetSpent / data.budgetTotal) * 100, 100) : 0;
  const budgetColor = budgetPct >= 100 ? c.error : budgetPct >= 80 ? c.warning : c.success;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} />}
    >
      {/* Header */}
      <View style={[st.header, { paddingTop: insets.top + 14, backgroundColor: c.surface, borderBottomColor: c.surfaceBorder }]}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 20, fontWeight: '800', color: c.text, letterSpacing: -0.4 }}>{getGreeting()} 👋</Text>
          <Text style={{ fontSize: 12, color: c.textMuted, marginTop: 2 }}>{todayStr}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <TouchableOpacity
            onPress={() => router.push('/settings')}
            style={[st.headerIconBtn, { backgroundColor: c.gray100 }]}
            activeOpacity={0.75}
          >
            <MaterialCommunityIcons name="cog-outline" size={20} color={c.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/profile')}
            style={[st.headerIconBtn, { backgroundColor: c.primaryBg }]}
            activeOpacity={0.75}
          >
            <MaterialCommunityIcons name="account" size={22} color={c.primary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Universal Period Filter */}
      <PeriodFilter value={period} onChange={setPeriod} />

      {/* Balance Hero Card */}
      <View style={[st.heroCard, { backgroundColor: heroBg }, shadow.lg]}>
        <View style={st.decorCircle1} />
        <View style={st.decorCircle2} />

        <View style={st.heroTopRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
            <MaterialCommunityIcons name="wallet-outline" size={16} color="rgba(255,255,255,0.85)" />
            <Text style={st.heroLabel} numberOfLines={1}>Saldo • {range.label}</Text>
          </View>
          <View style={[st.statusPill, { backgroundColor: isNegative ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.2)' }]}>
            <MaterialCommunityIcons
              name={isNegative ? 'trending-down' : data.balance > 0 ? 'trending-up' : 'minus'}
              size={13}
              color="#fff"
            />
            <Text style={st.statusPillText}>
              {isNegative ? 'Defisit' : data.balance > 0 ? 'Surplus' : 'Seimbang'}
            </Text>
          </View>
        </View>

        <Text style={st.heroAmount} numberOfLines={1} adjustsFontSizeToFit>
          {fmt(data.balance)}
        </Text>

        {isNegative && (
          <Text style={st.deficitHint}>
            Pengeluaran melebihi pemasukan sebesar {fmt(Math.abs(data.balance))}
          </Text>
        )}

        <View style={st.heroSplit}>
          <View style={st.heroSplitItem}>
            <View style={[st.heroMiniIcon, { backgroundColor: 'rgba(16, 185, 129, 0.25)' }]}>
              <MaterialCommunityIcons name="arrow-up" size={14} color="#A7F3D0" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.heroSplitLabel}>Pemasukan</Text>
              <Text style={st.heroSplitVal} numberOfLines={1} adjustsFontSizeToFit>{fmt(data.income)}</Text>
            </View>
          </View>
          <View style={st.heroDivider} />
          <View style={st.heroSplitItem}>
            <View style={[st.heroMiniIcon, { backgroundColor: 'rgba(248, 113, 113, 0.28)' }]}>
              <MaterialCommunityIcons name="arrow-down" size={14} color="#FECACA" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.heroSplitLabel}>Pengeluaran</Text>
              <Text style={st.heroSplitVal} numberOfLines={1} adjustsFontSizeToFit>{fmt(data.expense)}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Quick Actions */}
      <View style={st.quickRow}>
        {quickActions.map(q => (
          <TouchableOpacity
            key={q.route}
            style={[st.quickItem, { backgroundColor: c.surface, borderColor: c.surfaceBorder }, shadow.sm]}
            onPress={() => router.push(q.route as any)}
            activeOpacity={0.75}
          >
            <View style={[st.quickIconWrap, { backgroundColor: q.color + '18' }]}>
              <MaterialCommunityIcons name={q.icon as any} size={22} color={q.color} />
            </View>
            <Text style={[st.quickLabel, { color: c.text }]}>{q.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* FX Radar XAUUSD Banner */}
      <TouchableOpacity
        onPress={() => router.push('/xauusd-radar')}
        activeOpacity={0.85}
        style={[
          {
            marginHorizontal: Spacing.lg,
            marginBottom: Spacing.lg,
            padding: Spacing.lg,
            borderRadius: BorderRadius.lg,
            backgroundColor: c.surface,
            borderWidth: 1,
            borderColor: '#D9770645',
            flexDirection: 'row',
            alignItems: 'center',
            gap: Spacing.md,
          },
          shadow.sm,
        ]}
      >
        <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: '#FEF3C7', justifyContent: 'center', alignItems: 'center' }}>
          <MaterialCommunityIcons name="radar" size={24} color="#D97706" />
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={{ fontSize: 14, fontWeight: '800', color: c.text }}>FX Radar XAUUSD</Text>
            <View style={{ backgroundColor: '#FEF3C7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 }}>
              <Text style={{ fontSize: 9, fontWeight: '800', color: '#B45309' }}>GOLD</Text>
            </View>
          </View>
          <Text style={{ fontSize: 12, color: c.textMuted, marginTop: 2 }}>
            Prediksi bias & kalender ekonomi USD → Emas
          </Text>
        </View>
        <MaterialCommunityIcons name="chevron-right" size={22} color={c.textMuted} />
      </TouchableOpacity>

      {/* Per-Category +/- Breakdown */}
      {data.topCategories.length > 0 && (
        <View style={[st.catCard, { backgroundColor: c.surface, borderColor: c.surfaceBorder }, shadow.sm]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.md }}>
            <Text style={{ ...Typography.smallBold, color: c.text }}>Per Kategori ({range.label})</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/finance')}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: c.primary }}>Detail</Text>
            </TouchableOpacity>
          </View>
          {data.topCategories.map((cat, idx) => {
            const isPos = cat.net >= 0;
            return (
              <View
                key={cat.name}
                style={[
                  st.catRow,
                  idx < data.topCategories.length - 1 && { borderBottomWidth: 1, borderBottomColor: c.surfaceBorder },
                ]}
              >
                <View style={[st.catDot, { backgroundColor: cat.color }]} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: c.text }}>{cat.name}</Text>
                  <Text style={{ fontSize: 11, color: c.textMuted }}>{cat.count} transaksi</Text>
                </View>
                <Text style={{ fontSize: 13, fontWeight: '800', color: isPos ? c.success : c.error }}>
                  {isPos ? '+' : ''}{fmt(cat.net)}
                </Text>
              </View>
            );
          })}
        </View>
      )}

      {/* Summary Grid */}
      <View style={{ paddingHorizontal: Spacing.lg, gap: Spacing.md }}>
        <Text style={[st.sectionHeading, { color: c.textSecondary }]}>Ringkasan ({range.label})</Text>

        <View style={{ flexDirection: 'row', gap: Spacing.md }}>
          <TouchableOpacity
            onPress={() => router.push('/budget')}
            style={[st.gridCard, { backgroundColor: c.surface, borderColor: c.surfaceBorder }, shadow.sm]}
            activeOpacity={0.8}
          >
            <View style={st.gridCardHeader}>
              <View style={[st.iconBox, { backgroundColor: c.warningBg }]}>
                <MaterialCommunityIcons name="calculator-variant" size={18} color={c.warning} />
              </View>
              {data.budgetTotal > 0 && (
                <Text style={{ fontSize: 11, fontWeight: '700', color: budgetColor }}>{Math.round(budgetPct)}%</Text>
              )}
            </View>
            <Text style={[st.gridValue, { color: c.text }]}>{data.budgetCount}</Text>
            <Text style={[st.gridLabel, { color: c.textMuted }]}>Budget Aktif</Text>
            {data.budgetTotal > 0 && (
              <View style={[st.progressBg, { backgroundColor: c.gray100 }]}>
                <View style={[st.progressFill, { backgroundColor: budgetColor, width: `${budgetPct}%` }]} />
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push('/debts')}
            style={[st.gridCard, { backgroundColor: c.surface, borderColor: c.surfaceBorder }, shadow.sm]}
            activeOpacity={0.8}
          >
            <View style={[st.iconBox, { backgroundColor: c.errorBg, marginBottom: Spacing.sm }]}>
              <MaterialCommunityIcons name="handshake" size={18} color={c.error} />
            </View>
            <Text style={[st.gridValue, { color: c.text }]}>{data.activeDebts}</Text>
            <Text style={[st.gridLabel, { color: c.textMuted }]}>Hutang / Piutang</Text>
            {data.activeDebts > 0 && (
              <Text style={{ fontSize: 12, fontWeight: '700', color: c.error, marginTop: 6 }} numberOfLines={1} adjustsFontSizeToFit>
                {fmt(data.debtTotal)}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={{ flexDirection: 'row', gap: Spacing.md }}>
          <TouchableOpacity
            onPress={() => router.push('/trading')}
            style={[st.gridCard, { backgroundColor: c.surface, borderColor: c.surfaceBorder }, shadow.sm]}
            activeOpacity={0.8}
          >
            <View style={[st.iconBox, { backgroundColor: c.successBg, marginBottom: Spacing.sm }]}>
              <MaterialCommunityIcons name="trending-up" size={18} color={c.success} />
            </View>
            <Text style={[st.gridLabel, { color: c.textMuted }]}>Trading</Text>
            <Text style={[st.gridValueSm, { color: c.text }]}>{data.totalTrades} trade</Text>
            {data.totalTrades > 0 && (
              <Text
                style={{ fontSize: 12, fontWeight: '700', color: data.tradePL >= 0 ? c.success : c.error, marginTop: 2 }}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {data.tradePL > 0 ? '+' : ''}{fmt(data.tradePL)}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push('/investing')}
            style={[st.gridCard, { backgroundColor: c.surface, borderColor: c.surfaceBorder }, shadow.sm]}
            activeOpacity={0.8}
          >
            <View style={[st.iconBox, { backgroundColor: c.infoBg, marginBottom: Spacing.sm }]}>
              <MaterialCommunityIcons name="chart-line" size={18} color={c.info} />
            </View>
            <Text style={[st.gridLabel, { color: c.textMuted }]}>Investasi</Text>
            <Text style={[st.gridValueSm, { color: c.text }]} numberOfLines={1} adjustsFontSizeToFit>
              {fmt(data.totalInvested)}
            </Text>
            <Text style={{ fontSize: 11, color: c.textMuted, marginTop: 2 }}>Total Invest</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push('/(tabs)/wishlist')}
            style={[st.gridCard, { backgroundColor: c.surface, borderColor: c.surfaceBorder }, shadow.sm]}
            activeOpacity={0.8}
          >
            <View style={[st.iconBox, { backgroundColor: c.warningBg, marginBottom: Spacing.sm }]}>
              <MaterialCommunityIcons name="star" size={18} color={c.warning} />
            </View>
            <Text style={[st.gridLabel, { color: c.textMuted }]}>Wishlist</Text>
            <Text style={[st.gridValueSm, { color: c.text }]}>{data.wishlistCount}</Text>
            <Text style={{ fontSize: 11, color: c.textMuted, marginTop: 2 }}>Barang</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Period Activity Summary */}
      <View style={[st.todayCard, { backgroundColor: c.surface, borderColor: c.surfaceBorder }, shadow.sm]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.lg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
            <View style={[st.miniIcon, { backgroundColor: c.primaryBg }]}>
              <MaterialCommunityIcons name="calendar-check" size={16} color={c.primary} />
            </View>
            <Text style={{ ...Typography.smallBold, color: c.text }}>Aktifitas ({range.label})</Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/(tabs)/activities')}>
            <Text style={{ fontSize: 12, fontWeight: '600', color: c.primary }}>Lihat Semua</Text>
          </TouchableOpacity>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ fontSize: 22, fontWeight: '800', color: c.success }}>{data.completedTodos}</Text>
            <Text style={{ fontSize: 11, color: c.textMuted, textAlign: 'center', marginTop: 2 }}>Todo Selesai</Text>
          </View>
          <View style={{ width: 1, height: 36, backgroundColor: c.surfaceBorder }} />
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ fontSize: 22, fontWeight: '800', color: data.pendingTodos > 0 ? c.warning : c.success }}>{data.pendingTodos}</Text>
            <Text style={{ fontSize: 11, color: c.textMuted, textAlign: 'center', marginTop: 2 }}>Belum Selesai</Text>
          </View>
          <View style={{ width: 1, height: 36, backgroundColor: c.surfaceBorder }} />
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ fontSize: 22, fontWeight: '800', color: c.primary }}>{data.periodJournals}</Text>
            <Text style={{ fontSize: 11, color: c.textMuted, textAlign: 'center', marginTop: 2 }}>Jurnal Ditulis</Text>
          </View>
        </View>
      </View>

      <View style={{ height: Spacing.xxxl }} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.lg,
    borderBottomWidth: 1,
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroCard: {
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
    padding: Spacing.xl,
    borderRadius: BorderRadius.xxl,
    overflow: 'hidden',
  },
  decorCircle1: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.08)',
    top: -45,
    right: -35,
  },
  decorCircle2: {
    position: 'absolute',
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: 'rgba(255,255,255,0.06)',
    bottom: -30,
    left: -20,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  heroLabel: { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.88)' },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  statusPillText: { fontSize: 11, fontWeight: '700', color: '#fff' },
  heroAmount: { fontSize: 34, fontWeight: '800', letterSpacing: -1, color: '#fff', marginBottom: 4 },
  deficitHint: { fontSize: 12, color: 'rgba(255,255,255,0.88)', marginBottom: Spacing.md, fontWeight: '500' },
  heroSplit: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.16)',
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginTop: Spacing.sm,
  },
  heroSplitItem: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  heroMiniIcon: { width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  heroSplitLabel: { fontSize: 11, color: 'rgba(255,255,255,0.78)' },
  heroSplitVal: { fontSize: 13, fontWeight: '700', color: '#fff', marginTop: 1 },
  heroDivider: { width: 1, height: 28, backgroundColor: 'rgba(255,255,255,0.2)', marginHorizontal: Spacing.sm },
  quickRow: { flexDirection: 'row', paddingHorizontal: Spacing.lg, gap: Spacing.sm, marginBottom: Spacing.md },
  quickItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: 6,
  },
  quickIconWrap: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  quickLabel: { fontSize: 11, fontWeight: '700' },
  catCard: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  catRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9 },
  catDot: { width: 10, height: 10, borderRadius: 5 },
  sectionHeading: { ...Typography.smallBold, paddingHorizontal: 2 },
  gridCard: { flex: 1, padding: Spacing.lg, borderRadius: BorderRadius.lg, borderWidth: 1 },
  gridCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  iconBox: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  gridValue: { fontSize: 20, fontWeight: '800', marginBottom: 2 },
  gridValueSm: { fontSize: 16, fontWeight: '800', marginTop: 2 },
  gridLabel: { fontSize: 11, fontWeight: '500' },
  progressBg: { height: 5, borderRadius: 3, marginTop: Spacing.sm, overflow: 'hidden' },
  progressFill: { height: 5, borderRadius: 3 },
  todayCard: { margin: Spacing.lg, padding: Spacing.lg, borderRadius: BorderRadius.lg, borderWidth: 1 },
  miniIcon: { width: 28, height: 28, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
});
