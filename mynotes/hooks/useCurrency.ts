import { useCallback, useMemo } from 'react';
import { useSettings } from '../contexts/SettingsContext';
import { formatCurrency, formatCurrencyShort, getCombinedCurrencies } from '../constants/currencies';
import { convert as convertRate } from '../services/rates';

export function useCurrency() {
  const { settings, currencyVersion, bumpCurrencyVersion } = useSettings();
  const display = settings.displayCurrency;
  const nativeCode = settings.nativeCurrency;

  const format = useCallback(
    (amount: number, fromCurrency?: string) => {
      if (fromCurrency && fromCurrency.toUpperCase() !== display.toUpperCase()) {
        const converted = convertRate(amount, fromCurrency, display);
        return formatCurrency(converted, display);
      }
      return formatCurrency(amount, display);
    },
    [display, currencyVersion]
  );

  const short = useCallback(
    (amount: number, fromCurrency?: string) => {
      if (fromCurrency && fromCurrency.toUpperCase() !== display.toUpperCase()) {
        const converted = convertRate(amount, fromCurrency, display);
        return formatCurrencyShort(converted, display);
      }
      return formatCurrencyShort(amount, display);
    },
    [display, currencyVersion]
  );

  const convert = useCallback(
    (amount: number, from: string, to?: string) => convertRate(amount, from, to || display),
    [display, currencyVersion]
  );

  const allCurrencies = useMemo(() => getCombinedCurrencies(), [currencyVersion]);

  return useMemo(
    () => ({
      nativeCode,
      displayCode: display,
      currencyVersion,
      bumpCurrencyVersion,
      allCurrencies,
      format,
      short,
      convert,
    }),
    [nativeCode, display, currencyVersion, bumpCurrencyVersion, allCurrencies, format, short, convert]
  );
}
