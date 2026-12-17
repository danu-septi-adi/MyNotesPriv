import { View, Text, ScrollView, Dimensions, TouchableOpacity } from 'react-native';
import { useState, useCallback, useMemo } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BarChart, PieChart } from 'react-native-chart-kit';
import db from '../database';
import { useColors } from '../hooks/useColors';
import { useCurrency } from '../hooks/useCurrency';
import { Spacing, BorderRadius, Typography } from '../constants/theme';
import PeriodFilter from '../components/PeriodFilter';
import { createDefaultPeriod, getPeriodRange } from '../utils/dateRange';

interface CatNet {
  name: string;
  color: string;
  income: number;
  expense: number;
  net: number;
  count: number;
}

export default function ReportsScreen() {
  const { colors, shadow } = useColors();
  const { format: fmt, convert, displayCode } = useCurrency();
  const insets = useSafeAreaInsets();
  const c = colors;
  const sw = Math.max(Dimensions.get('window').width - 48, 280);

  const [period, setPeriod] = useState(() => createDefaultPeriod('month'));
  const range = useMemo(() => getPeriodRange(period), [period]);

  const [dailyLabels, setDailyLabels] = useState<string[]>([]);
  const [dailyIncome, setDailyIncome] = useState<number[]>([]);
  const [dailyExpense, setDailyExpense] = useState<number[]>([]);
  const [catExpense, setCatExpense] = useState<{ name: string; amount: number; color: string; pct: number }[]>([]);
  const [catNets, setCatNets] = useState<CatNet[]>([]);
  const [summary, setSummary] = useState({ income: 0, expense: 0, count: 0 });

  const loadData = useCallback(() => {
    const hasRange = Boolean(range.start && range.end);
    const params = hasRange ? [range.start!, range.end!] : [];

    const rawRows = db.getAllSync(
      hasRange
        ? `SELECT t.date, t.type, COALESCE(t.currency, 'IDR') as currency, t.amount, COALESCE(c.name, 'Lainnya') as cat_name, COALESCE(c.color, '#94A3B8') as cat_color
           FROM transactions t LEFT JOIN categories c ON t.category_id = c.id
           WHERE t.date >= ? AND t.date <= ? ORDER BY t.date`
        : `SELECT t.date, t.type, COALESCE(t.currency, 'IDR') as currency, t.amount, COALESCE(c.name, 'Lainnya') as cat_name, COALESCE(c.color, '#94A3B8') as cat_color
           FROM transactions t LEFT JOIN categories c ON t.category_id = c.id ORDER BY t.date`,
      params
    ) as { date: string; type: string; currency: string; amount: number; cat_name: string; cat_color: string }[];

    const dayMap: Record<string, { inc: number; exp: number }> = {};
    const catMap: Record<string, CatNet> = {};
    let totalInc = 0;
    let totalExp = 0;

    for (const r of rawRows) {
      const val = convert(r.amount || 0, r.currency || 'IDR', displayCode);
      const bucketKey = period.mode === 'year' ? r.date.slice(0, 7) : r.date;
      if (!dayMap[bucketKey]) dayMap[bucketKey] = { inc: 0, exp: 0 };
      if (!catMap[r.cat_name]) {
        catMap[r.cat_name] = { name: r.cat_name, color: r.cat_color, income: 0, expense: 0, net: 0, count: 0 };
      }
      if (r.type === 'income') {
        dayMap[bucketKey].inc += val;
        totalInc += val;
        catMap[r.cat_name].income += val;
        catMap[r.cat_name].net += val;
      } else if (r.type === 'expense') {
        dayMap[bucketKey].exp += val;
        totalExp += val;
        catMap[r.cat_name].expense += val;
        catMap[r.cat_name].net -= val;
      }
      catMap[r.cat_name].count += 1;
    }

    const sortedKeys = Object.keys(dayMap).sort();
    setDailyLabels(sortedKeys.map(k => (period.mode === 'year' ? k.slice(5) : k.slice(5))));
    setDailyIncome(sortedKeys.map(k => dayMap[k].inc));
    setDailyExpense(sortedKeys.map(k => dayMap[k].exp));
    setSummary({ income: totalInc, expense: totalExp, count: rawRows.length });

    const allCats = Object.values(catMap).sort((a, b) => Math.abs(b.net) - Math.abs(a.net));
    setCatNets(allCats);

    const expCats = allCats
      .filter(x => x.expense > 0)
      .sort((a, b) => b.expense - a.expense)
      .slice(0, 6);
    setCatExpense(
      expCats.map(d => ({
        name: d.name,
        amount: d.expense,
        color: d.color,
        pct: totalExp > 0 ? Math.round((d.expense / totalExp) * 100) : 0,
      }))
    );
  }, [range.start, range.end, period.mode, convert, displayCode]);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  const net = summary.income - summary.expense;
  const isNegative = net < 0;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingTop: insets.top + 12, paddingBottom: Spacing.md, backgroundColor: c.surface, borderBottomWidth: 1, borderBottomColor: c.surfaceBorder }}>
        <TouchableOpacity onPress={() => router.back()} style={{ padding: Spacing.xs, minWidth: 44, minHeight: 44, justifyContent: 'center' }}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={c.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={{ ...Typography.h3, color: c.text }}>Laporan</Text>
          <Text style={{ fontSize: 11, color: c.textMuted }}>{range.label}</Text>
        </View>
      </View>

      {/* Unified Period Filter */}
      <PeriodFilter value={period} onChange={setPeriod} />

      {/* Net Balance Summary */}
      <View style={{ paddingHorizontal: Spacing.lg, marginTop: Spacing.sm, marginBottom: Spacing.md }}>
        <View style={[{ padding: Spacing.lg, borderRadius: BorderRadius.lg, backgroundColor: c.surface, borderWidth: 1, borderColor: isNegative ? c.error + '45' : c.surfaceBorder, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, shadow.sm]}>
          <View>
            <Text style={{ fontSize: 12, fontWeight: '600', color: c.textMuted }}>Saldo Periode ({displayCode})</Text>
            <Text style={{ fontSize: 22, fontWeight: '800', color: isNegative ? c.error : c.success, marginTop: 2 }} numberOfLines={1} adjustsFontSizeToFit>
              {fmt(net)}
            </Text>
          </View>
          <View style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: BorderRadius.full, backgroundColor: isNegative ? c.errorBg : c.successBg }}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: isNegative ? c.error : c.success }}>
              {isNegative ? 'Defisit' : net > 0 ? 'Surplus' : 'Seimbang'}
            </Text>
          </View>
        </View>
      </View>

      {/* Summary Cards */}
      <View style={{ flexDirection: 'row', gap: Spacing.md, paddingHorizontal: Spacing.lg, marginBottom: Spacing.lg }}>
        <View style={{ flex: 1, padding: Spacing.md, borderRadius: BorderRadius.lg, backgroundColor: c.successBg }}>
          <Text style={{ fontSize: 11, color: c.textMuted, marginBottom: 4 }}>Pemasukan</Text>
          <Text style={{ fontSize: 16, fontWeight: '800', color: c.success }} numberOfLines={1} adjustsFontSizeToFit>{fmt(summary.income)}</Text>
        </View>
        <View style={{ flex: 1, padding: Spacing.md, borderRadius: BorderRadius.lg, backgroundColor: c.errorBg }}>
          <Text style={{ fontSize: 11, color: c.textMuted, marginBottom: 4 }}>Pengeluaran</Text>
          <Text style={{ fontSize: 16, fontWeight: '800', color: c.error }} numberOfLines={1} adjustsFontSizeToFit>{fmt(summary.expense)}</Text>
        </View>
        <View style={{ flex: 1, padding: Spacing.md, borderRadius: BorderRadius.lg, backgroundColor: c.infoBg }}>
          <Text style={{ fontSize: 11, color: c.textMuted, marginBottom: 4 }}>Transaksi</Text>
          <Text style={{ fontSize: 16, fontWeight: '800', color: c.info }}>{summary.count}</Text>
        </View>
      </View>

      {/* Per-Category Plus / Minus Breakdown */}
      <View style={{ paddingHorizontal: Spacing.lg, marginBottom: Spacing.lg }}>
        <Text style={{ ...Typography.smallBold, color: c.text, marginBottom: Spacing.sm }}>Plus / Minus per Kategori</Text>
        <View style={[{ borderRadius: BorderRadius.lg, padding: Spacing.lg, backgroundColor: c.surface, borderWidth: 1, borderColor: c.surfaceBorder }, shadow.sm]}>
          {catNets.length > 0 ? (
            catNets.map((item, idx) => {
              const isPos = item.net >= 0;
              return (
                <View
                  key={item.name}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingVertical: 9,
                    borderBottomWidth: idx < catNets.length - 1 ? 1 : 0,
                    borderBottomColor: c.surfaceBorder,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                    <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: item.color }} />
                    <View>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: c.text }}>{item.name}</Text>
                      <Text style={{ fontSize: 11, color: c.textMuted }}>{item.count} transaksi</Text>
                    </View>
                  </View>
                  <Text style={{ fontSize: 13, fontWeight: '800', color: isPos ? c.success : c.error }}>
                    {isPos ? '+' : ''}{fmt(item.net)}
                  </Text>
                </View>
              );
            })
          ) : (
            <Text style={{ fontSize: 13, color: c.textMuted, textAlign: 'center', paddingVertical: 16 }}>
              Belum ada transaksi pada periode ini
            </Text>
          )}
        </View>
      </View>

      {/* Bar Chart */}
      <View style={{ paddingHorizontal: Spacing.lg, marginBottom: Spacing.lg }}>
        <Text style={{ ...Typography.smallBold, color: c.text, marginBottom: Spacing.sm }}>Pemasukan vs Pengeluaran</Text>
        <View style={[{ borderRadius: BorderRadius.lg, padding: Spacing.lg, backgroundColor: c.surface, alignItems: 'center', borderWidth: 1, borderColor: c.surfaceBorder }, shadow.sm]}>
          {dailyLabels.length > 0 ? (
            <BarChart
              data={{
                labels: dailyLabels.length > 7 ? dailyLabels.filter((_, i) => i % Math.ceil(dailyLabels.length / 7) === 0) : dailyLabels,
                datasets: [
                  { data: dailyExpense.length > 0 ? dailyExpense : [0], color: () => c.error },
                  { data: dailyIncome.length > 0 ? dailyIncome : [0], color: () => c.success },
                ],
              }}
              width={sw}
              height={200}
              yAxisLabel=""
              yAxisSuffix=""
              chartConfig={{
                backgroundColor: c.surface,
                backgroundGradientFrom: c.surface,
                backgroundGradientTo: c.surface,
                decimalPlaces: 0,
                color: () => c.text,
                labelColor: () => c.textMuted,
                propsForBackgroundLines: { stroke: c.surfaceBorder },
                barPercentage: 0.5,
                propsForLabels: { fontSize: 10 },
              }}
              withCustomBarColorFromData
              fromZero
              segments={4}
            />
          ) : (
            <View style={{ paddingVertical: 40, alignItems: 'center' }}>
              <MaterialCommunityIcons name="chart-bar" size={48} color={c.textMuted} />
              <Text style={{ fontSize: 14, color: c.textMuted, marginTop: Spacing.sm }}>Belum ada data transaksi</Text>
            </View>
          )}
        </View>
      </View>

      {/* Pie Chart */}
      <View style={{ paddingHorizontal: Spacing.lg, marginBottom: Spacing.xxxl }}>
        <Text style={{ ...Typography.smallBold, color: c.text, marginBottom: Spacing.sm }}>Komposisi Pengeluaran</Text>
        <View style={[{ borderRadius: BorderRadius.lg, padding: Spacing.lg, backgroundColor: c.surface, borderWidth: 1, borderColor: c.surfaceBorder }, shadow.sm]}>
          {catExpense.length > 0 ? (
            <>
              <PieChart
                data={catExpense.map(d => ({ name: d.name, population: d.amount, color: d.color, legendFontColor: c.text, legendFontSize: 12 }))}
                width={sw}
                height={180}
                chartConfig={{ color: () => c.text }}
                accessor="population"
                backgroundColor="transparent"
                paddingLeft="0"
                absolute
              />
              <View style={{ marginTop: Spacing.md, gap: 6 }}>
                {catExpense.map(d => (
                  <View key={d.name} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: d.color }} />
                      <Text style={{ fontSize: 13, color: c.text }}>{d.name}</Text>
                    </View>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: c.error }} numberOfLines={1} adjustsFontSizeToFit>
                      -{fmt(d.amount)} ({d.pct}%)
                    </Text>
                  </View>
                ))}
              </View>
            </>
          ) : (
            <View style={{ paddingVertical: 40, alignItems: 'center' }}>
              <MaterialCommunityIcons name="chart-pie" size={48} color={c.textMuted} />
              <Text style={{ fontSize: 14, color: c.textMuted, marginTop: Spacing.sm }}>Belum ada data pengeluaran</Text>
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}
