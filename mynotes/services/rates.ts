import db from '../database';
import { currencies, CurrencyInfo, registerCustomCurrencies } from '../constants/currencies';

const DEFAULT_RATES: Record<string, number> = {
  USD: 1,
  IDR: 16500,
  EUR: 0.92,
  GBP: 0.79,
  SGD: 1.35,
  MYR: 4.68,
  JPY: 156.5,
  CNY: 7.24,
  KRW: 1370,
  SAR: 3.75,
  CHF: 0.90,
  AUD: 1.53,
  THB: 36.5,
};

export function loadCustomCurrenciesIntoRegistry(): CurrencyInfo[] {
  try {
    const rows = db.getAllSync('SELECT code, name, symbol, rate FROM custom_currencies ORDER BY code ASC') as {
      code: string;
      name: string;
      symbol: string;
      rate: number;
    }[];
    const list: CurrencyInfo[] = rows.map(r => ({
      code: r.code.toUpperCase(),
      name: r.name,
      symbol: r.symbol,
      rate: r.rate,
      isCustom: true,
    }));
    registerCustomCurrencies(list);
    return list;
  } catch {
    return [];
  }
}

// Muat custom currencies saat modul di-import pertama kali
loadCustomCurrenciesIntoRegistry();

export function getAllCurrenciesWithRates(): (CurrencyInfo & { rate: number })[] {
  const customList = loadCustomCurrenciesIntoRegistry();
  const rateRows = db.getAllSync('SELECT code, rate FROM currency_rates') as { code: string; rate: number }[];
  const rateMap: Record<string, number> = { ...DEFAULT_RATES };
  for (const r of rateRows) {
    rateMap[r.code.toUpperCase()] = r.rate;
  }
  for (const c of customList) {
    if (c.rate && c.rate > 0) rateMap[c.code] = c.rate;
  }

  const builtIn = currencies.map(c => ({
    ...c,
    isCustom: false,
    rate: rateMap[c.code] || 1,
  }));

  const customFiltered = customList
    .filter(c => !currencies.some(b => b.code === c.code))
    .map(c => ({
      ...c,
      isCustom: true,
      rate: c.rate || rateMap[c.code] || 1,
    }));

  return [...customFiltered, ...builtIn];
}

export function saveCustomCurrency(code: string, name: string, symbol: string, rateToUsd: number): void {
  const upper = code.trim().toUpperCase();
  if (!upper || !Number.isFinite(rateToUsd) || rateToUsd <= 0) {
    throw new Error('Kode dan rate harus valid (> 0)');
  }
  db.runSync(
    'INSERT OR REPLACE INTO custom_currencies (code, name, symbol, rate, updated_at) VALUES (?, ?, ?, ?, datetime("now"))',
    [upper, name.trim() || upper, symbol.trim() || upper, rateToUsd]
  );
  db.runSync(
    'INSERT OR REPLACE INTO currency_rates (code, rate, updated_at) VALUES (?, ?, datetime("now"))',
    [upper, rateToUsd]
  );
  loadCustomCurrenciesIntoRegistry();
}

export function updateCurrencyRate(code: string, rateToUsd: number): void {
  const upper = code.trim().toUpperCase();
  if (!upper || !Number.isFinite(rateToUsd) || rateToUsd <= 0) return;
  db.runSync(
    'INSERT OR REPLACE INTO currency_rates (code, rate, updated_at) VALUES (?, ?, datetime("now"))',
    [upper, rateToUsd]
  );
  // Jika ini custom currency, update juga tabel custom_currencies
  const exists = db.getAllSync('SELECT code FROM custom_currencies WHERE code = ?', [upper]) as any[];
  if (exists.length > 0) {
    db.runSync('UPDATE custom_currencies SET rate = ?, updated_at = datetime("now") WHERE code = ?', [rateToUsd, upper]);
  }
  loadCustomCurrenciesIntoRegistry();
}

export function deleteCustomCurrency(code: string): void {
  const upper = code.trim().toUpperCase();
  db.runSync('DELETE FROM custom_currencies WHERE code = ?', [upper]);
  if (!DEFAULT_RATES[upper]) {
    db.runSync('DELETE FROM currency_rates WHERE code = ?', [upper]);
  }
  loadCustomCurrenciesIntoRegistry();
}

export async function syncRates(): Promise<void> {
  try {
    const res = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!data?.rates) return;

    // Ambil daftar custom currency agar TIDAK tertimpa oleh sync online
    const customRows = db.getAllSync('SELECT code, rate FROM custom_currencies') as { code: string; rate: number }[];
    const customSet = new Set(customRows.map(r => r.code.toUpperCase()));

    for (const [code, rate] of Object.entries(data.rates)) {
      const upper = code.toUpperCase();
      if (customSet.has(upper)) continue; // Lindungi rate custom
      db.runSync(
        'INSERT OR REPLACE INTO currency_rates (code, rate, updated_at) VALUES (?, ?, datetime("now"))',
        [upper, rate as number]
      );
    }

    // Pastikan semua custom currency tetap sinkron di currency_rates
    for (const c of customRows) {
      db.runSync(
        'INSERT OR REPLACE INTO currency_rates (code, rate, updated_at) VALUES (?, ?, datetime("now"))',
        [c.code.toUpperCase(), c.rate]
      );
    }
  } catch {
    const existing = db.getAllSync('SELECT count(*) as c FROM currency_rates') as any[];
    if (existing[0]?.c === 0) {
      for (const [code, rate] of Object.entries(DEFAULT_RATES)) {
        db.runSync(
          'INSERT OR REPLACE INTO currency_rates (code, rate, updated_at) VALUES (?, ?, datetime("now"))',
          [code, rate]
        );
      }
    }
  }
  loadCustomCurrenciesIntoRegistry();
}

export function getRate(code: string): number {
  const upper = String(code || 'IDR').toUpperCase();
  if (upper === 'USD') return 1;

  // Cek custom_currencies terlebih dahulu
  try {
    const custom = db.getAllSync('SELECT rate FROM custom_currencies WHERE code = ?', [upper]) as any[];
    if (custom[0]?.rate > 0) return custom[0].rate;
  } catch {}

  const rows = db.getAllSync('SELECT rate FROM currency_rates WHERE code = ?', [upper]) as any[];
  if (rows[0]?.rate > 0) return rows[0].rate;

  return DEFAULT_RATES[upper] || 0;
}

export function convert(value: number, from: string, to: string): number {
  const f = String(from || 'IDR').toUpperCase();
  const t = String(to || 'IDR').toUpperCase();
  if (f === t || value === 0 || !Number.isFinite(value)) return value || 0;
  const fromRate = getRate(f);
  const toRate = getRate(t);
  if (fromRate <= 0 || toRate <= 0) return value;
  const usdValue = value / fromRate;
  return usdValue * toRate;
}
