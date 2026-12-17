export type PeriodMode = '7d' | 'month' | 'year' | 'custom' | 'all';

export interface PeriodState {
  mode: PeriodMode;
  year: number;
  month: number; // 1-12
  customStart: string; // YYYY-MM-DD
  customEnd: string; // YYYY-MM-DD
}

export interface DateRangeResult {
  start: string | null; // YYYY-MM-DD (inclusive) or null if 'all'
  end: string | null; // YYYY-MM-DD (inclusive) or null if 'all'
  monthKey: string; // YYYY-MM
  label: string;
}

export const MONTH_NAMES_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export function formatIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createDefaultPeriod(defaultMode: PeriodMode = 'month'): PeriodState {
  const now = new Date();
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(now.getDate() - 6);
  return {
    mode: defaultMode,
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    customStart: formatIsoDate(sevenDaysAgo),
    customEnd: formatIsoDate(now),
  };
}

export function getPeriodRange(state: PeriodState): DateRangeResult {
  const now = new Date();
  const mm = String(state.month).padStart(2, '0');
  const monthKey = `${state.year}-${mm}`;

  if (state.mode === '7d') {
    const startD = new Date(now);
    startD.setDate(now.getDate() - 6);
    const start = formatIsoDate(startD);
    const end = formatIsoDate(now);
    return { start, end, monthKey, label: '7 Hari Terakhir' };
  }

  if (state.mode === 'month') {
    const lastDay = new Date(state.year, state.month, 0).getDate();
    return {
      start: `${state.year}-${mm}-01`,
      end: `${state.year}-${mm}-${String(lastDay).padStart(2, '0')}`,
      monthKey,
      label: `${MONTH_NAMES_ID[state.month - 1]} ${state.year}`,
    };
  }

  if (state.mode === 'year') {
    return {
      start: `${state.year}-01-01`,
      end: `${state.year}-12-31`,
      monthKey,
      label: `Tahun ${state.year}`,
    };
  }

  if (state.mode === 'custom') {
    const s = state.customStart <= state.customEnd ? state.customStart : state.customEnd;
    const e = state.customStart <= state.customEnd ? state.customEnd : state.customStart;
    return {
      start: s,
      end: e,
      monthKey: s.slice(0, 7),
      label: `${s} s.d. ${e}`,
    };
  }

  return {
    start: null,
    end: null,
    monthKey,
    label: 'Semua Waktu',
  };
}

export function isDateInRange(dateStr: string | null | undefined, range: DateRangeResult): boolean {
  if (!range.start || !range.end) return true;
  if (!dateStr) return false;
  const d = dateStr.slice(0, 10);
  return d >= range.start && d <= range.end;
}

export function shiftPeriod(state: PeriodState, delta: number): PeriodState {
  if (state.mode === 'month') {
    let m = state.month + delta;
    let y = state.year;
    while (m > 12) { m -= 12; y += 1; }
    while (m < 1) { m += 12; y -= 1; }
    return { ...state, month: m, year: y };
  }
  if (state.mode === 'year') {
    return { ...state, year: state.year + delta };
  }
  return state;
}
