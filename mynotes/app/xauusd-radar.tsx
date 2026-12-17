import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, ActivityIndicator } from 'react-native';
import { useState, useCallback, useEffect, useMemo } from 'react';
import { router } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../hooks/useColors';
import { Spacing, BorderRadius, Typography } from '../constants/theme';
import {
  AnalyzedXauEvent,
  BiasType,
  RadarFilterMode,
  RawCalendarEvent,
  XauRadarResult,
  buildXauRadarSummary,
  fetchXauUsdRadar,
  getMonthKey,
} from '../services/xauusdRadar';

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return `${MONTH_NAMES[(m || 1) - 1]} ${y}`;
}

function formatWibDateTime(iso: string): { dateStr: string; timeStr: string } {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return { dateStr: iso, timeStr: '' };
  const d = new Date(ts);
  // Format WIB (UTC+7) secara manual agar konsisten di semua device Android Hermes
  const wib = new Date(d.getTime() + 7 * 60 * 60 * 1000);
  const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const dayName = days[wib.getUTCDay()];
  const dayNum = wib.getUTCDate();
  const monName = months[wib.getUTCMonth()];
  const hh = String(wib.getUTCHours()).padStart(2, '0');
  const mm = String(wib.getUTCMinutes()).padStart(2, '0');
  return {
    dateStr: `${dayName}, ${dayNum} ${monName}`,
    timeStr: `${hh}:${mm} WIB`,
  };
}

function formatCountdown(iso: string): string {
  const diffMs = Date.parse(iso) - Date.now();
  if (Number.isNaN(diffMs) || diffMs <= 0) return 'Sedang rilis';
  const totalMin = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMin / (60 * 24));
  const hours = Math.floor((totalMin % (60 * 24)) / 60);
  const mins = totalMin % 60;
  if (days > 0) return `${days}h ${hours}j lagi`;
  if (hours > 0) return `${hours}j ${mins}m lagi`;
  return `${mins} menit lagi`;
}

export default function XauUsdRadarScreen() {
  const { colors, shadow } = useColors();
  const insets = useSafeAreaInsets();
  const c = colors;

  const [monthOffset, setMonthOffset] = useState(0);
  const [filterMode, setFilterMode] = useState<RadarFilterMode>('watchlist');
  const [statusFilter, setStatusFilter] = useState<'all' | 'upcoming' | 'finished'>('all');

  const [rawEvents, setRawEvents] = useState<RawCalendarEvent[]>([]);
  const [radar, setRadar] = useState<XauRadarResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const monthKey = useMemo(() => getMonthKey(monthOffset), [monthOffset]);

  const loadRadar = useCallback(async (force = false) => {
    setError('');
    try {
      const { rawEvents: raw, result } = await fetchXauUsdRadar(monthKey, filterMode, force);
      setRawEvents(raw);
      setRadar(result);
    } catch (e: any) {
      setError(e?.message || 'Gagal memuat data kalender XAUUSD');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [monthKey, filterMode]);

  useEffect(() => {
    setLoading(true);
    loadRadar(false);
  }, [monthKey]);

  // Re-compute instantaneously when switching filterMode (watchlist / high / medium)
  const computed = useMemo(() => {
    if (!rawEvents.length && radar) {
      return { items: radar.items, summary: radar.summary };
    }
    return buildXauRadarSummary(rawEvents, filterMode);
  }, [rawEvents, filterMode, radar]);

  const displayedItems = useMemo(() => {
    const list = computed.items;
    if (statusFilter === 'upcoming') return list.filter(i => !i.isFinished);
    if (statusFilter === 'finished') return list.filter(i => i.isFinished);
    return list;
  }, [computed.items, statusFilter]);

  const onRefresh = () => {
    setRefreshing(true);
    loadRadar(true);
  };

  const summary = computed.summary;
  const heroBg =
    summary.overallBias === 'BULLISH'
      ? '#059669'
      : summary.overallBias === 'BEARISH'
        ? '#DC2626'
        : '#B45309';

  const biasColor = (b: BiasType | null) =>
    b === 'BULLISH' ? c.success : b === 'BEARISH' ? c.error : c.textMuted;

  const impactColor = (imp: string) =>
    imp === 'High' ? c.error : imp === 'Medium' ? c.warning : c.gray400;

  return (
    <View style={[st.container, { backgroundColor: c.bg }]}>
      {/* Header */}
      <View style={[st.header, { paddingTop: insets.top + 12, backgroundColor: c.surface, borderBottomColor: c.surfaceBorder }]}>
        <TouchableOpacity onPress={() => router.back()} style={st.iconBtn}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={c.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <MaterialCommunityIcons name="radar" size={18} color="#D97706" />
            <Text style={[st.title, { color: c.text }]}>FX Radar XAUUSD</Text>
          </View>
          <Text style={{ fontSize: 11, color: c.textMuted }}>Prediksi & Kalender Ekonomi Emas (USD → XAU)</Text>
        </View>
        <TouchableOpacity onPress={onRefresh} style={[st.iconBtn, { backgroundColor: c.gray100, borderRadius: 20 }]}>
          <MaterialCommunityIcons name="refresh" size={20} color={c.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} />}
      >
        {/* Month Switcher */}
        <View style={st.monthBar}>
          <TouchableOpacity
            style={[st.monthArrow, { backgroundColor: c.surface, borderColor: c.surfaceBorder }]}
            onPress={() => setMonthOffset(m => m - 1)}
          >
            <MaterialCommunityIcons name="chevron-left" size={20} color={c.text} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[st.monthCenter, { backgroundColor: c.surface, borderColor: c.surfaceBorder }]}
            onPress={() => setMonthOffset(0)}
          >
            <MaterialCommunityIcons name="calendar-month-outline" size={16} color={c.primary} />
            <Text style={{ fontSize: 14, fontWeight: '700', color: c.text }}>{formatMonthLabel(monthKey)}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[st.monthArrow, { backgroundColor: c.surface, borderColor: c.surfaceBorder }]}
            onPress={() => setMonthOffset(m => m + 1)}
          >
            <MaterialCommunityIcons name="chevron-right" size={20} color={c.text} />
          </TouchableOpacity>
        </View>

        {loading && !radar ? (
          <View style={{ paddingVertical: 80, alignItems: 'center', gap: 12 }}>
            <ActivityIndicator size="large" color={c.primary} />
            <Text style={{ fontSize: 13, color: c.textMuted }}>Mengambil kalender ekonomi XAUUSD...</Text>
          </View>
        ) : error && !radar ? (
          <View style={[st.errorBox, { backgroundColor: c.errorBg, borderColor: c.error + '40' }]}>
            <MaterialCommunityIcons name="wifi-off" size={32} color={c.error} />
            <Text style={{ fontSize: 14, fontWeight: '700', color: c.error, marginTop: 8 }}>Gagal Memuat Data</Text>
            <Text style={{ fontSize: 12, color: c.textSecondary, textAlign: 'center', marginTop: 4 }}>{error}</Text>
            <TouchableOpacity style={[st.retryBtn, { backgroundColor: c.error }]} onPress={() => loadRadar(true)}>
              <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>Coba Lagi</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* Hero Prediction Card */}
            <View style={[st.heroCard, { backgroundColor: heroBg }, shadow.lg]}>
              <View style={st.decorCircle1} />
              <View style={st.decorCircle2} />

              <View style={st.heroTop}>
                <View style={st.goldBadge}>
                  <MaterialCommunityIcons name="gold" size={14} color="#FDE68A" />
                  <Text style={st.goldBadgeText}>XAU / USD</Text>
                </View>
                {radar?.spotPrice ? (
                  <View style={st.spotPill}>
                    <Text style={st.spotText}>
                      ${radar.spotPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </Text>
                  </View>
                ) : null}
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 }}>
                <MaterialCommunityIcons
                  name={
                    summary.overallBias === 'BULLISH'
                      ? 'trending-up'
                      : summary.overallBias === 'BEARISH'
                        ? 'trending-down'
                        : 'swap-horizontal'
                  }
                  size={34}
                  color="#fff"
                />
                <View style={{ flex: 1 }}>
                  <Text style={st.heroSub}>PREDIKSI BIAS BULANAN</Text>
                  <Text style={st.heroBias}>{summary.overallBias}</Text>
                </View>
              </View>

              <Text style={st.heroDesc}>{summary.biasDescription}</Text>

              {/* Stats Row */}
              <View style={st.heroStats}>
                <View style={st.heroStatItem}>
                  <Text style={st.heroStatLabel}>Skor Bias</Text>
                  <Text style={st.heroStatVal}>
                    {summary.totalScore > 0 ? `+${summary.totalScore}` : summary.totalScore}
                  </Text>
                </View>
                <View style={st.heroStatDiv} />
                <View style={st.heroStatItem}>
                  <Text style={st.heroStatLabel}>Akurasi</Text>
                  <Text style={st.heroStatVal}>
                    {summary.accuracyPct !== null ? `${summary.accuracyPct}%` : '-'}
                  </Text>
                  {summary.evaluatedCount > 0 && (
                    <Text style={st.heroStatSub}>{summary.correctCount}/{summary.evaluatedCount} tepat</Text>
                  )}
                </View>
                <View style={st.heroStatDiv} />
                <View style={st.heroStatItem}>
                  <Text style={st.heroStatLabel}>Akan Datang</Text>
                  <Text style={st.heroStatVal}>{summary.upcomingCount}</Text>
                  <Text style={st.heroStatSub}>dari {summary.totalEvents} news</Text>
                </View>
              </View>
            </View>

            {/* Next Event / FOMC Countdown */}
            {summary.nextEvent && (
              <View style={[st.nextCard, { backgroundColor: c.surface, borderColor: c.warning + '60' }, shadow.sm]}>
                <View style={[st.nextIcon, { backgroundColor: c.warningBg }]}>
                  <MaterialCommunityIcons name="bell-ring-outline" size={20} color={c.warning} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: c.warning }}>NEWS BERIKUTNYA</Text>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: c.primary }}>
                      {formatCountdown(summary.nextEvent.date)}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: c.text, marginTop: 2 }} numberOfLines={1}>
                    {summary.nextEvent.title}
                  </Text>
                  <Text style={{ fontSize: 11, color: c.textMuted, marginTop: 2 }}>
                    {formatWibDateTime(summary.nextEvent.date).dateStr} • {formatWibDateTime(summary.nextEvent.date).timeStr}
                    {summary.nextEvent.bias ? ` • Prediksi XAU: ${summary.nextEvent.bias}` : ''}
                  </Text>
                </View>
              </View>
            )}

            {/* Mode Filter Pills */}
            <View style={{ paddingHorizontal: Spacing.lg, marginTop: Spacing.sm }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: c.textSecondary, marginBottom: 8 }}>Filter Kalender USD</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {([
                  { key: 'watchlist', label: 'Watchlist Utama' },
                  { key: 'high', label: 'High Impact' },
                  { key: 'medium', label: 'High + Med' },
                ] as const).map(m => {
                  const active = filterMode === m.key;
                  return (
                    <TouchableOpacity
                      key={m.key}
                      style={[
                        st.modeChip,
                        {
                          backgroundColor: active ? c.primary : c.surface,
                          borderColor: active ? c.primary : c.surfaceBorder,
                        },
                      ]}
                      onPress={() => setFilterMode(m.key)}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#fff' : c.textSecondary }}>
                        {m.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Status Tabs */}
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                {([
                  { key: 'all', label: `Semua (${computed.items.length})` },
                  { key: 'upcoming', label: `Akan Datang (${summary.upcomingCount})` },
                  { key: 'finished', label: `Selesai (${summary.finishedEvents})` },
                ] as const).map(s => {
                  const active = statusFilter === s.key;
                  return (
                    <TouchableOpacity
                      key={s.key}
                      style={[
                        st.statusTab,
                        {
                          backgroundColor: active ? c.primaryBg : 'transparent',
                          borderColor: active ? c.primary : c.surfaceBorder,
                        },
                      ]}
                      onPress={() => setStatusFilter(s.key)}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '700', color: active ? c.primary : c.textMuted }}>
                        {s.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Warnings */}
            {radar?.warnings && radar.warnings.length > 0 && (
              <View style={{ marginHorizontal: Spacing.lg, marginTop: Spacing.md, padding: Spacing.md, borderRadius: BorderRadius.md, backgroundColor: c.warningBg }}>
                <Text style={{ fontSize: 11, color: c.warning, fontWeight: '600' }}>{radar.warnings[0]}</Text>
              </View>
            )}

            {/* Calendar Event List */}
            <View style={{ padding: Spacing.lg, gap: Spacing.md }}>
              {displayedItems.length === 0 ? (
                <View style={[st.emptyCard, { backgroundColor: c.surface, borderColor: c.surfaceBorder }]}>
                  <MaterialCommunityIcons name="calendar-blank-outline" size={44} color={c.textMuted} />
                  <Text style={{ fontSize: 15, fontWeight: '700', color: c.text, marginTop: 10 }}>
                    Tidak Ada Event
                  </Text>
                  <Text style={{ fontSize: 12, color: c.textMuted, textAlign: 'center', marginTop: 4 }}>
                    Coba ubah filter ke "High Impact" atau "High + Med" untuk melihat lebih banyak jadwal ekonomi USD.
                  </Text>
                </View>
              ) : (
                displayedItems.map((item: AnalyzedXauEvent, idx: number) => {
                  const { dateStr, timeStr } = formatWibDateTime(item.date);
                  const impClr = impactColor(item.impact);
                  const bClr = biasColor(item.bias);

                  return (
                    <View
                      key={`${item.title}-${item.date}-${idx}`}
                      style={[st.evCard, { backgroundColor: c.surface, borderColor: c.surfaceBorder }, shadow.sm]}
                    >
                      <View style={[st.evStripe, { backgroundColor: impClr }]} />
                      <View style={st.evBody}>
                        {/* Top row: date/time + impact */}
                        <View style={st.evTopRow}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <MaterialCommunityIcons name="clock-outline" size={13} color={c.textMuted} />
                            <Text style={{ fontSize: 11, fontWeight: '600', color: c.textMuted }}>
                              {dateStr} • {timeStr}
                            </Text>
                          </View>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                            {item.isWatchlist && (
                              <View style={[st.miniPill, { backgroundColor: '#FEF3C7' }]}>
                                <Text style={{ fontSize: 9, fontWeight: '800', color: '#B45309' }}>CORE</Text>
                              </View>
                            )}
                            <View style={[st.miniPill, { backgroundColor: impClr + '20' }]}>
                              <Text style={{ fontSize: 10, fontWeight: '700', color: impClr }}>{item.impact}</Text>
                            </View>
                          </View>
                        </View>

                        {/* Title */}
                        <Text style={[st.evTitle, { color: c.text }]}>{item.title}</Text>

                        {/* Forecast / Previous / Actual */}
                        <View style={[st.metricsRow, { backgroundColor: c.gray50, borderColor: c.surfaceBorder }]}>
                          <View style={st.metricCol}>
                            <Text style={[st.metricLabel, { color: c.textMuted }]}>Previous</Text>
                            <Text style={[st.metricVal, { color: c.textSecondary }]}>{item.previous || '-'}</Text>
                          </View>
                          <View style={[st.metricDiv, { backgroundColor: c.surfaceBorder }]} />
                          <View style={st.metricCol}>
                            <Text style={[st.metricLabel, { color: c.textMuted }]}>Forecast</Text>
                            <Text style={[st.metricVal, { color: c.text }]}>{item.forecast || '-'}</Text>
                          </View>
                          <View style={[st.metricDiv, { backgroundColor: c.surfaceBorder }]} />
                          <View style={st.metricCol}>
                            <Text style={[st.metricLabel, { color: c.textMuted }]}>Actual</Text>
                            <Text style={[st.metricVal, { color: item.hasActual ? biasColor(item.actualBias) : c.textMuted }]}>
                              {item.actual || (item.isFinished ? 'Pending' : '-')}
                            </Text>
                          </View>
                        </View>

                        {/* Bottom Prediction & Evaluation row */}
                        <View style={st.evBottomRow}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            {item.counted && item.bias ? (
                              <View style={[st.biasPill, { backgroundColor: bClr + '18' }]}>
                                <MaterialCommunityIcons
                                  name={item.bias === 'BULLISH' ? 'arrow-up-bold' : 'arrow-down-bold'}
                                  size={12}
                                  color={bClr}
                                />
                                <Text style={{ fontSize: 11, fontWeight: '800', color: bClr }}>
                                  XAU {item.bias} ({item.score > 0 ? '+1' : '-1'})
                                </Text>
                              </View>
                            ) : (
                              <View style={[st.biasPill, { backgroundColor: c.gray100 }]}>
                                <Text style={{ fontSize: 11, fontWeight: '600', color: c.textMuted }}>
                                  {item.statusText || 'NETRAL'}
                                </Text>
                              </View>
                            )}

                            {item.hasActual && item.predictionCorrect !== null && (
                              <View
                                style={[
                                  st.biasPill,
                                  { backgroundColor: item.predictionCorrect ? c.successBg : c.errorBg },
                                ]}
                              >
                                <MaterialCommunityIcons
                                  name={item.predictionCorrect ? 'check-circle' : 'close-circle'}
                                  size={12}
                                  color={item.predictionCorrect ? c.success : c.error}
                                />
                                <Text
                                  style={{
                                    fontSize: 11,
                                    fontWeight: '700',
                                    color: item.predictionCorrect ? c.success : c.error,
                                  }}
                                >
                                  {item.predictionCorrect ? 'Prediksi Tepat' : 'Aktual Berbalik'}
                                </Text>
                              </View>
                            )}
                          </View>

                          {!item.isFinished && (
                            <Text style={{ fontSize: 10, fontWeight: '700', color: c.primary }}>
                              {formatCountdown(item.date)}
                            </Text>
                          )}
                        </View>
                      </View>
                    </View>
                  );
                })
              )}
            </View>

            {/* Footer Info */}
            <View style={{ paddingHorizontal: Spacing.xl, paddingBottom: Spacing.xxxl, alignItems: 'center', gap: 4 }}>
              <Text style={{ fontSize: 11, color: c.textMuted }}>
                Sumber: {radar?.source || 'Biquote'} • Filter noise ≥5% (FX Radar Engine)
              </Text>
              <Text style={{ fontSize: 10, color: c.textMuted, textAlign: 'center' }}>
                Data USD berkorelasi terbalik dengan XAUUSD. Gunakan sebagai alat bantu analisis, bukan saran finansial.
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
  },
  iconBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 18, fontWeight: '800' },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
  },
  monthArrow: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  monthCenter: {
    flex: 1,
    height: 40,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  heroCard: {
    margin: Spacing.lg,
    marginBottom: Spacing.md,
    padding: Spacing.xl,
    borderRadius: BorderRadius.xxl,
    overflow: 'hidden',
  },
  decorCircle1: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.08)',
    top: -40,
    right: -30,
  },
  decorCircle2: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.06)',
    bottom: -25,
    left: -20,
  },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  goldBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0,0,0,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  goldBadgeText: { fontSize: 11, fontWeight: '800', color: '#FEF3C7', letterSpacing: 0.5 },
  spotPill: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  spotText: { fontSize: 12, fontWeight: '800', color: '#fff' },
  heroSub: { fontSize: 10, fontWeight: '700', color: 'rgba(255,255,255,0.8)', letterSpacing: 0.8 },
  heroBias: { fontSize: 30, fontWeight: '900', color: '#fff', letterSpacing: -0.5 },
  heroDesc: { fontSize: 12, color: 'rgba(255,255,255,0.9)', marginTop: 6, lineHeight: 18 },
  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.18)',
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginTop: Spacing.lg,
  },
  heroStatItem: { flex: 1, alignItems: 'center' },
  heroStatLabel: { fontSize: 10, color: 'rgba(255,255,255,0.75)', fontWeight: '600' },
  heroStatVal: { fontSize: 18, fontWeight: '800', color: '#fff', marginTop: 2 },
  heroStatSub: { fontSize: 9, color: 'rgba(255,255,255,0.75)', marginTop: 1 },
  heroStatDiv: { width: 1, height: 32, backgroundColor: 'rgba(255,255,255,0.2)' },
  nextCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  nextIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  modeChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  statusTab: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    alignItems: 'center',
  },
  evCard: {
    flexDirection: 'row',
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  evStripe: { width: 4 },
  evBody: { flex: 1, padding: Spacing.md },
  evTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  miniPill: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  evTitle: { fontSize: 14, fontWeight: '700', marginBottom: 8 },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    paddingVertical: 8,
    marginBottom: 8,
  },
  metricCol: { flex: 1, alignItems: 'center' },
  metricLabel: { fontSize: 10, fontWeight: '600' },
  metricVal: { fontSize: 13, fontWeight: '800', marginTop: 2 },
  metricDiv: { width: 1, height: 24 },
  evBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  biasPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  emptyCard: {
    padding: Spacing.xxl,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    alignItems: 'center',
  },
  errorBox: {
    margin: Spacing.lg,
    padding: Spacing.xl,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    alignItems: 'center',
  },
  retryBtn: {
    marginTop: Spacing.md,
    paddingHorizontal: Spacing.xl,
    paddingVertical: 10,
    borderRadius: BorderRadius.md,
  },
});
