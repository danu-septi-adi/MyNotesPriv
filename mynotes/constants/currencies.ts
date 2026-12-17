export interface CurrencyInfo {
  code: string;
  symbol: string;
  locale?: string;
  name: string;
  isCustom?: boolean;
  rate?: number;
}

export const currencies: CurrencyInfo[] = [
  { code: 'IDR', symbol: 'Rp', locale: 'id-ID', name: 'Rupiah Indonesia' },
  { code: 'USD', symbol: '$', locale: 'en-US', name: 'US Dollar' },
  { code: 'SGD', symbol: 'S$', locale: 'en-SG', name: 'Singapore Dollar' },
  { code: 'MYR', symbol: 'RM', locale: 'ms-MY', name: 'Malaysian Ringgit' },
  { code: 'JPY', symbol: '¥', locale: 'ja-JP', name: 'Japanese Yen' },
  { code: 'CNY', symbol: '¥', locale: 'zh-CN', name: 'Chinese Yuan' },
  { code: 'EUR', symbol: '€', locale: 'de-DE', name: 'Euro' },
  { code: 'GBP', symbol: '£', locale: 'en-GB', name: 'British Pound' },
  { code: 'KRW', symbol: '₩', locale: 'ko-KR', name: 'South Korean Won' },
  { code: 'SAR', symbol: '﷼', locale: 'ar-SA', name: 'Saudi Riyal' },
];

// Registry runtime untuk mata uang kustom agar formatCurrency selalu mengenali simbolnya
const customRegistry: Record<string, CurrencyInfo> = {};

export function registerCustomCurrencies(list: CurrencyInfo[]) {
  for (const key of Object.keys(customRegistry)) {
    delete customRegistry[key];
  }
  for (const item of list) {
    customRegistry[item.code.toUpperCase()] = { ...item, code: item.code.toUpperCase(), isCustom: true };
  }
}

export function getCurrencyMeta(code: string): CurrencyInfo {
  const upper = String(code || 'IDR').toUpperCase();
  if (customRegistry[upper]) return customRegistry[upper];
  const builtIn = currencies.find(c => c.code === upper);
  if (builtIn) return builtIn;
  return { code: upper, symbol: upper, name: upper, isCustom: true };
}

export function getCombinedCurrencies(): CurrencyInfo[] {
  const map = new Map<string, CurrencyInfo>();
  for (const c of currencies) map.set(c.code, c);
  for (const c of Object.values(customRegistry)) map.set(c.code, c);
  return Array.from(map.values());
}

export function formatCurrency(amount: number, code: string): string {
  const c = getCurrencyMeta(code);
  const safeAmount = !Number.isFinite(amount) || Math.abs(amount) < 1e-9 ? 0 : amount;
  const isNegative = safeAmount < 0;
  const abs = Math.abs(safeAmount);
  const zeroDecimal = c.code === 'IDR' || c.code === 'JPY' || c.code === 'KRW';

  let formatted: string;
  if (!c.isCustom && c.locale) {
    try {
      formatted = new Intl.NumberFormat(c.locale, {
        style: 'currency',
        currency: c.code,
        minimumFractionDigits: 0,
        maximumFractionDigits: zeroDecimal ? 0 : 2,
      }).format(abs);
    } catch {
      formatted = `${c.symbol} ${abs.toLocaleString('id-ID', { maximumFractionDigits: zeroDecimal ? 0 : 2 })}`;
    }
  } else {
    const decimals = abs >= 100 ? 2 : abs >= 1 ? 4 : 6;
    const numText = abs.toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: decimals });
    formatted = `${c.symbol} ${numText}`;
  }
  return isNegative ? `-${formatted}` : formatted;
}

export function formatCurrencyShort(amount: number, code: string): string {
  const safeAmount = !Number.isFinite(amount) || Math.abs(amount) < 1e-9 ? 0 : amount;
  const abs = Math.abs(safeAmount);
  const sign = safeAmount < 0 ? '-' : '';
  const c = getCurrencyMeta(code);
  const sym = c.symbol;

  if (abs >= 1_000_000_000_000) return `${sign}${sym}${(abs / 1_000_000_000_000).toFixed(1)}T`;
  if (abs >= 1_000_000_000) return `${sign}${sym}${(abs / 1_000_000_000).toFixed(1)}M`;
  if (abs >= 1_000_000) return `${sign}${sym}${(abs / 1_000_000).toFixed(1)}jt`;
  if (abs >= 1_000) return `${sign}${sym}${(abs / 1_000).toFixed(1)}rb`;

  return formatCurrency(safeAmount, code);
}
