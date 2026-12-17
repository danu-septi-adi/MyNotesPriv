import AsyncStorage from '@react-native-async-storage/async-storage';

const BIQUOTE_BASE_URL = 'https://biquote.io/api/calendar';
const FF_THIS_WEEK_URL = 'https://nfs.faireconomy.media/ff_calendar_thisweek.json';
const CACHE_KEY_PREFIX = '@xauusd_radar_v1_';
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 menit
const FETCH_TIMEOUT_MS = 12000;

export type ImpactLevel = 'High' | 'Medium' | 'Low';
export type BiasType = 'BULLISH' | 'BEARISH' | 'NETRAL';
export type RadarFilterMode = 'watchlist' | 'high' | 'medium';

export interface RawCalendarEvent {
  title: string;
  country: string;
  date: string;
  impact: ImpactLevel;
  forecast: string;
  previous: string;
  actual: string;
}

export interface AnalyzedXauEvent extends RawCalendarEvent {
  isFinished: boolean;
  isWatchlist: boolean;
  counted: boolean;
  score: number;
  bias: BiasType | null;
  statusText: string | null;
  hasActual: boolean;
  actualBias: BiasType | null;
  predictionCorrect: boolean | null;
}

export interface XauRadarSummary {
  totalEvents: number;
  countedEvents: number;
  skippedEvents: number;
  totalScore: number;
  overallBias: BiasType;
  biasDescription: string;
  finishedEvents: number;
  evaluatedCount: number;
  correctCount: number;
  wrongCount: number;
  accuracyPct: number | null;
  upcomingCount: number;
  nextEvent: AnalyzedXauEvent | null;
  nextFomcDate: string | null;
}

export interface XauRadarResult {
  monthKey: string;
  source: string;
  fromCache: boolean;
  stale: boolean;
  fetchedAt: string;
  spotPrice: number | null;
  items: AnalyzedXauEvent[];
  summary: XauRadarSummary;
  warnings: string[];
}

// ===== FX Radar Rules (khusus XAUUSD vs USD) =====
const SCORE_THRESHOLD = { BULLISH: 2, BEARISH: -2 };
const MIN_RELATIVE_DIFF = 0.05; // 5% noise filter (backtest FX Radar)

const INVERSE_POLARITY_KEYWORDS = [
  'unemployment rate',
  'unemployment claims',
  'jobless claims',
  'claimant count',
];

const NORMAL_POLARITY_KEYWORDS = [
  'core cpi', 'cpi', 'core pce', 'pce', 'core ppi', 'ppi',
  'prices paid', 'average hourly earnings', 'average earnings', 'wage', 'trimmed mean',
  'gdp', 'retail sales', 'core retail sales',
  'ism manufacturing pmi', 'ism non-manufacturing pmi', 'ism services pmi',
  'manufacturing pmi', 'services pmi', 'flash pmi', 'composite pmi',
  'philadelphia fed manufacturing', 'durable goods', 'industrial production',
  'consumer confidence', 'consumer sentiment', 'new home sales', 'existing home sales',
  'jolts job openings',
  'non-farm employment change', 'nonfarm payrolls',
  'adp non-farm employment change', 'adp nonfarm employment change', 'employment change',
  'federal funds rate', 'fed interest rate decision', 'interest rate decision',
];

const WATCHLIST_TITLES = [
  'fed interest rate decision', 'federal funds rate',
  'fomc statement', 'fomc press conference', 'fomc economic projections', 'fomc minutes',
  'cpi m/m', 'cpi y/y', 'core cpi m/m', 'core cpi y/y',
  'core pce price index m/m', 'core pce price index y/y', 'pce price index m/m', 'pce price index y/y',
  'nonfarm payrolls', 'non-farm employment change',
  'ppi m/m', 'ppi y/y', 'core ppi m/m', 'core ppi y/y',
];

const SUFFIX_MULTIPLIERS: Record<string, number> = {
  k: 1e3,
  m: 1e6,
  b: 1e9,
  t: 1e12,
  '%': 1,
};

function isEmptyValue(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  const text = String(value).trim();
  return text === '' || text === '-' || text.toLowerCase() === 'n/a';
}

export function parseNumericValue(raw: unknown): number | null {
  if (isEmptyValue(raw)) return null;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;

  const cleaned = String(raw).trim().replace(/,/g, '').replace(/^[$€£¥]/, '').trim();
  const match = cleaned.match(/^([+-]?\d+(?:\.\d+)?)\s*([%kmbt])?$/i);
  if (!match) return null;

  const base = Number(match[1]);
  if (!Number.isFinite(base)) return null;

  const suffix = match[2] ? match[2].toLowerCase() : '';
  return base * (suffix ? SUFFIX_MULTIPLIERS[suffix] : 1);
}

export function isWatchlistEvent(title: string): boolean {
  const normalized = String(title || '').toLowerCase().trim();
  return WATCHLIST_TITLES.includes(normalized);
}

function getIndicatorPolarity(title: string): 'normal' | 'inverse' | null {
  const normalized = String(title || '').toLowerCase();
  if (INVERSE_POLARITY_KEYWORDS.some(kw => normalized.includes(kw))) return 'inverse';
  if (NORMAL_POLARITY_KEYWORDS.some(kw => normalized.includes(kw))) return 'normal';
  return null;
}

/**
 * Evaluasi arah XAUUSD (invertDirection = true karena news USD berlawanan arah dengan XAUUSD):
 * USD menguat (HAWKISH) => XAUUSD BEARISH (-1)
 * USD melemah (DOVISH)  => XAUUSD BULLISH (+1)
 */
function evaluateXauDirection(
  newNum: number,
  baseNum: number,
  polarity: 'normal' | 'inverse'
): { score: number; bias: BiasType } {
  let usdScore = 0;
  if (polarity === 'inverse') {
    if (newNum > baseNum) usdScore = -1;
    else if (newNum < baseNum) usdScore = 1;
  } else {
    if (newNum > baseNum) usdScore = 1;
    else if (newNum < baseNum) usdScore = -1;
  }

  // Invert untuk XAUUSD
  const xauScore = -usdScore;
  const bias: BiasType = xauScore > 0 ? 'BULLISH' : xauScore < 0 ? 'BEARISH' : 'NETRAL';
  return { score: xauScore, bias };
}

export function analyzeXauEvent(event: RawCalendarEvent, nowMs = Date.now()): AnalyzedXauEvent {
  const eventTs = Date.parse(event.date);
  const isFinished = !Number.isNaN(eventTs) && eventTs <= nowMs;
  const watchlist = isWatchlistEvent(event.title);
  const polarity = getIndicatorPolarity(event.title);

  if (polarity === null) {
    return {
      ...event,
      isFinished,
      isWatchlist: watchlist,
      counted: false,
      score: 0,
      bias: null,
      statusText: 'Tanpa aturan',
      hasActual: !isEmptyValue(event.actual),
      actualBias: null,
      predictionCorrect: null,
    };
  }

  const forecastNum = parseNumericValue(event.forecast);
  const previousNum = parseNumericValue(event.previous);
  const actualNum = parseNumericValue(event.actual);

  const actualBiasIfAvailable =
    actualNum !== null && previousNum !== null
      ? evaluateXauDirection(actualNum, previousNum, polarity).bias
      : null;

  if (forecastNum === null || previousNum === null) {
    return {
      ...event,
      isFinished,
      isWatchlist: watchlist,
      counted: false,
      score: 0,
      bias: null,
      statusText: 'Menunggu data',
      hasActual: actualNum !== null,
      actualBias: actualBiasIfAvailable,
      predictionCorrect: null,
    };
  }

  if (forecastNum === previousNum) {
    return {
      ...event,
      isFinished,
      isWatchlist: watchlist,
      counted: false,
      score: 0,
      bias: 'NETRAL',
      statusText: 'NETRAL (sama)',
      hasActual: actualNum !== null,
      actualBias: actualBiasIfAvailable,
      predictionCorrect: null,
    };
  }

  const denom = Math.abs(previousNum) > 0.0001 ? Math.abs(previousNum) : Math.max(Math.abs(forecastNum), 1);
  const relativeDiff = Math.abs(forecastNum - previousNum) / denom;
  if (relativeDiff < MIN_RELATIVE_DIFF) {
    return {
      ...event,
      isFinished,
      isWatchlist: watchlist,
      counted: false,
      score: 0,
      bias: 'NETRAL',
      statusText: 'NETRAL (tipis <5%)',
      hasActual: actualNum !== null,
      actualBias: actualBiasIfAvailable,
      predictionCorrect: null,
    };
  }

  const prediction = evaluateXauDirection(forecastNum, previousNum, polarity);
  const hasActual = actualNum !== null;
  const actualBias = hasActual ? actualBiasIfAvailable : null;
  const predictionCorrect = hasActual && actualBias !== null ? actualBias === prediction.bias : null;

  return {
    ...event,
    isFinished,
    isWatchlist: watchlist,
    counted: true,
    score: prediction.score,
    bias: prediction.bias,
    statusText: null,
    hasActual,
    actualBias,
    predictionCorrect,
  };
}

// ===== Fetcher Helpers =====
function formatBiquoteValue(val: unknown, unit?: string, multiplier?: string): string {
  if (val === null || val === undefined || val === '') return '';
  const numStr = String(val).trim();
  const unitLower = String(unit || '').toLowerCase();
  const multLower = String(multiplier || '').toLowerCase();
  if (unitLower === 'percent') return `${numStr}%`;
  if (multLower === 'thousands') return `${numStr}K`;
  if (multLower === 'millions') return `${numStr}M`;
  if (multLower === 'billions') return `${numStr}B`;
  if (multLower === 'trillions') return `${numStr}T`;
  return numStr;
}

function normalizeImpact(rawImpact: unknown): ImpactLevel {
  const lower = String(rawImpact || '').trim().toLowerCase();
  if (lower === 'high') return 'High';
  if (lower === 'medium') return 'Medium';
  return 'Low';
}

function normalizeBiquoteEvent(raw: any): RawCalendarEvent {
  return {
    title: raw?.name ? String(raw.name).trim() : '',
    country: raw?.currency ? String(raw.currency).trim().toUpperCase() : 'USD',
    date: raw?.time ? String(raw.time).trim() : '',
    impact: normalizeImpact(raw?.importance),
    forecast: formatBiquoteValue(raw?.forecast, raw?.unit, raw?.multiplier),
    previous: formatBiquoteValue(raw?.previous, raw?.unit, raw?.multiplier),
    actual: formatBiquoteValue(raw?.actual, raw?.unit, raw?.multiplier),
  };
}

function normalizeFfEvent(raw: any): RawCalendarEvent {
  return {
    title: raw?.title ? String(raw.title).trim() : '',
    country: raw?.country ? String(raw.country).trim().toUpperCase() : '',
    date: raw?.date ? String(raw.date).trim() : '',
    impact: normalizeImpact(raw?.impact),
    forecast: raw?.forecast != null ? String(raw.forecast).trim() : '',
    previous: raw?.previous != null ? String(raw.previous).trim() : '',
    actual: raw?.actual != null ? String(raw.actual).trim() : '',
  };
}

async function fetchWithTimeout(url: string, timeoutMs = FETCH_TIMEOUT_MS): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': 'MyNotes-FXRadar/1.0' },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJsonArray(url: string): Promise<any[]> {
  const res = await fetchWithTimeout(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data)) throw new Error('Invalid JSON array');
  return data;
}

function enrichWithForexFactory(biquoteEvents: RawCalendarEvent[], ffEvents: RawCalendarEvent[]): RawCalendarEvent[] {
  if (!ffEvents.length) return biquoteEvents;
  const aliases = [
    ['fed interest rate decision', 'federal funds rate'],
    ['nonfarm payrolls', 'non-farm employment change'],
    ['adp nonfarm employment change', 'adp non-farm employment change'],
    ['ism non-manufacturing pmi', 'ism services pmi'],
    ['initial jobless claims', 'unemployment claims'],
  ];
  const isSimilar = (a: string, b: string) => {
    const la = a.toLowerCase().trim();
    const lb = b.toLowerCase().trim();
    if (la === lb) return true;
    return aliases.some(g => g.includes(la) && g.includes(lb));
  };

  return biquoteEvents.map(ev => {
    if (ev.forecast && ev.previous) return ev;
    const evTs = Date.parse(ev.date);
    if (Number.isNaN(evTs)) return ev;
    const match = ffEvents.find(ff => {
      if (ff.country !== ev.country) return false;
      const ffTs = Date.parse(ff.date);
      if (Number.isNaN(ffTs) || Math.abs(ffTs - evTs) > 30 * 60 * 1000) return false;
      return isSimilar(ev.title, ff.title);
    });
    if (!match) return ev;
    return {
      ...ev,
      forecast: ev.forecast || match.forecast || '',
      previous: ev.previous || match.previous || '',
    };
  });
}

export async function fetchXauSpotPrice(): Promise<number | null> {
  try {
    const res = await fetchWithTimeout('https://api.gold-api.com/price/XAU', 6000);
    if (res.ok) {
      const json = await res.json();
      if (typeof json?.price === 'number' && json.price > 0) return json.price;
    }
  } catch {}
  try {
    const res = await fetchWithTimeout('https://query1.finance.yahoo.com/v8/finance/chart/GC=F?interval=1d&range=1d', 6000);
    if (res.ok) {
      const json = await res.json();
      const price = json?.chart?.result?.[0]?.meta?.regularMarketPrice;
      if (typeof price === 'number' && price > 0) return price;
    }
  } catch {}
  return null;
}

export function getMonthKey(offsetMonths = 0): string {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + offsetMonths);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function getMonthDateRange(monthKey: string): { from: string; to: string } {
  const [year, month] = monthKey.split('-').map(Number);
  const lastDay = new Date(year, month, 0).getDate();
  const mm = String(month).padStart(2, '0');
  return { from: `${year}-${mm}-01`, to: `${year}-${mm}-${String(lastDay).padStart(2, '0')}` };
}

export function buildXauRadarSummary(
  rawEvents: RawCalendarEvent[],
  filterMode: RadarFilterMode
): { items: AnalyzedXauEvent[]; summary: XauRadarSummary } {
  const nowMs = Date.now();

  const filtered = rawEvents
    .filter(ev => {
      if (ev.country !== 'USD') return false;
      if (filterMode === 'watchlist') return isWatchlistEvent(ev.title);
      if (filterMode === 'high') return ev.impact === 'High';
      return ev.impact === 'High' || ev.impact === 'Medium';
    })
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date));

  const items = filtered.map(ev => analyzeXauEvent(ev, nowMs));

  let countedEvents = 0;
  let totalScore = 0;
  let finishedEvents = 0;
  let evaluatedCount = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let upcomingCount = 0;
  let nextEvent: AnalyzedXauEvent | null = null;

  for (const item of items) {
    if (item.isFinished) {
      finishedEvents += 1;
    } else {
      upcomingCount += 1;
      if (!nextEvent) nextEvent = item;
    }

    if (item.counted) {
      countedEvents += 1;
      totalScore += item.score;
      if (item.hasActual && item.predictionCorrect !== null) {
        evaluatedCount += 1;
        if (item.predictionCorrect) correctCount += 1;
        else wrongCount += 1;
      }
    }
  }

  let overallBias: BiasType = 'NETRAL';
  let biasDescription = 'Arah XAUUSD belum jelas (menunggu sinyal kuat)';
  if (totalScore >= SCORE_THRESHOLD.BULLISH) {
    overallBias = 'BULLISH';
    biasDescription = 'Data USD cenderung lemah — XAUUSD berpotensi NAIK';
  } else if (totalScore <= SCORE_THRESHOLD.BEARISH) {
    overallBias = 'BEARISH';
    biasDescription = 'Data USD cenderung kuat — XAUUSD berpotensi TURUN';
  }

  // Cari jadwal FOMC berikutnya dari seluruh rawEvents
  const nextFomc = rawEvents
    .filter(ev => {
      const name = ev.title.toLowerCase();
      const ts = Date.parse(ev.date);
      return !Number.isNaN(ts) && ts > nowMs && (name.includes('fed interest rate decision') || name.includes('federal funds rate'));
    })
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))[0];

  return {
    items,
    summary: {
      totalEvents: items.length,
      countedEvents,
      skippedEvents: items.length - countedEvents,
      totalScore,
      overallBias,
      biasDescription,
      finishedEvents,
      evaluatedCount,
      correctCount,
      wrongCount,
      accuracyPct: evaluatedCount > 0 ? Math.round((correctCount / evaluatedCount) * 100) : null,
      upcomingCount,
      nextEvent,
      nextFomcDate: nextFomc ? nextFomc.date : null,
    },
  };
}

export async function fetchXauUsdRadar(
  monthKey = getMonthKey(0),
  filterMode: RadarFilterMode = 'watchlist',
  forceRefresh = false
): Promise<{ rawEvents: RawCalendarEvent[]; result: XauRadarResult }> {
  const warnings: string[] = [];
  const cacheKey = `${CACHE_KEY_PREFIX}${monthKey}`;
  let cachedEntry: { fetchedAt: string; source: string; data: RawCalendarEvent[] } | null = null;

  try {
    const raw = await AsyncStorage.getItem(cacheKey);
    if (raw) cachedEntry = JSON.parse(raw);
  } catch {}

  const spotPromise = fetchXauSpotPrice();

  if (!forceRefresh && cachedEntry && Array.isArray(cachedEntry.data)) {
    const cacheTs = Date.parse(cachedEntry.fetchedAt);
    if (!Number.isNaN(cacheTs) && Date.now() - cacheTs < CACHE_TTL_MS) {
      const spotPrice = await spotPromise;
      const { items, summary } = buildXauRadarSummary(cachedEntry.data, filterMode);
      return {
        rawEvents: cachedEntry.data,
        result: {
          monthKey,
          source: cachedEntry.source || 'cache',
          fromCache: true,
          stale: false,
          fetchedAt: cachedEntry.fetchedAt,
          spotPrice,
          items,
          summary,
          warnings,
        },
      };
    }
  }

  let rawEvents: RawCalendarEvent[] | null = null;
  let source = 'biquote';
  let stale = false;
  let fromCache = false;
  let fetchedAt = new Date().toISOString();

  // 1. Sumber utama: Biquote Calendar (US, full month)
  try {
    const { from, to } = getMonthDateRange(monthKey);
    const url = `${BIQUOTE_BASE_URL}?from=${from}&to=${to}&countries=US&limit=500`;
    const rows = await fetchJsonArray(url);
    rawEvents = rows.map(normalizeBiquoteEvent).filter(ev => ev.title && ev.date);

    // Enrich dengan Forex Factory mingguan jika tersedia
    try {
      const ffRaw = await fetchJsonArray(FF_THIS_WEEK_URL);
      const ffEvents = ffRaw.map(normalizeFfEvent).filter(ev => ev.title && ev.date && ev.country === 'USD');
      rawEvents = enrichWithForexFactory(rawEvents, ffEvents);
      source = 'Biquote + ForexFactory';
    } catch {
      source = 'Biquote';
    }

    await AsyncStorage.setItem(cacheKey, JSON.stringify({ fetchedAt, source, data: rawEvents })).catch(() => {});
  } catch (err: any) {
    warnings.push(`Biquote gagal (${err?.message || 'jaringan'}), mencoba Forex Factory...`);
  }

  // 2. Fallback: Forex Factory weekly feed
  if (!rawEvents) {
    try {
      const ffRaw = await fetchJsonArray(FF_THIS_WEEK_URL);
      rawEvents = ffRaw.map(normalizeFfEvent).filter(ev => ev.title && ev.date && ev.country === 'USD');
      source = 'ForexFactory (Mingguan)';
      await AsyncStorage.setItem(cacheKey, JSON.stringify({ fetchedAt, source, data: rawEvents })).catch(() => {});
    } catch (err: any) {
      if (cachedEntry && Array.isArray(cachedEntry.data)) {
        rawEvents = cachedEntry.data;
        source = cachedEntry.source || 'Cache Lokal';
        fetchedAt = cachedEntry.fetchedAt;
        fromCache = true;
        stale = true;
        warnings.push('Offline: menampilkan data cache terakhir.');
      } else {
        throw new Error(`Gagal memuat kalender XAUUSD (${err?.message || 'cek koneksi internet'}).`);
      }
    }
  }

  const spotPrice = await spotPromise;
  const { items, summary } = buildXauRadarSummary(rawEvents, filterMode);

  return {
    rawEvents,
    result: {
      monthKey,
      source,
      fromCache,
      stale,
      fetchedAt,
      spotPrice,
      items,
      summary,
      warnings,
    },
  };
}
