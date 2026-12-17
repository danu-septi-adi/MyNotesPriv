import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

type ThemeMode = 'light' | 'dark' | 'system';

interface Settings {
  nativeCurrency: string;
  displayCurrency: string;
  theme: ThemeMode;
  tabColor: string;
}

interface SettingsContextType {
  settings: Settings;
  setNativeCurrency: (code: string) => void;
  setDisplayCurrency: (code: string) => void;
  setTheme: (mode: ThemeMode) => void;
  setTabColor: (color: string) => void;
  resolvedTheme: 'light' | 'dark';
  currencyVersion: number;
  bumpCurrencyVersion: () => void;
}

const defaults: Settings = {
  nativeCurrency: 'IDR',
  displayCurrency: 'IDR',
  theme: 'system',
  tabColor: '#4F46E5',
};

const SettingsContext = createContext<SettingsContextType>({
  settings: defaults,
  setNativeCurrency: () => {},
  setDisplayCurrency: () => {},
  setTheme: () => {},
  setTabColor: () => {},
  resolvedTheme: 'light',
  currencyVersion: 0,
  bumpCurrencyVersion: () => {},
});

export function SettingsProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [settings, setSettings] = useState<Settings>(defaults);
  const [loaded, setLoaded] = useState(false);
  const [currencyVersion, setCurrencyVersion] = useState(0);
  const bumpCurrencyVersion = () => setCurrencyVersion(v => v + 1);

  useEffect(() => {
    AsyncStorage.getItem('@settings').then(str => {
      if (str) {
        const parsed = JSON.parse(str);
        if (!parsed.nativeCurrency) parsed.nativeCurrency = defaults.nativeCurrency;
        if (!parsed.displayCurrency) parsed.displayCurrency = defaults.displayCurrency;
        if (!parsed.tabColor) parsed.tabColor = defaults.tabColor;
        setSettings(parsed);
      }
      setLoaded(true);
    });
  }, []);

  const save = (s: Settings) => {
    setSettings(s);
    AsyncStorage.setItem('@settings', JSON.stringify(s));
  };

  const setNativeCurrency = (code: string) => save({ ...settings, nativeCurrency: code });
  const setDisplayCurrency = (code: string) => save({ ...settings, displayCurrency: code });
  const setTheme = (theme: ThemeMode) => save({ ...settings, theme });
  const setTabColor = (tabColor: string) => save({ ...settings, tabColor });

  const resolvedTheme: 'light' | 'dark' =
    settings.theme === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : settings.theme;

  if (!loaded) return null;

  return (
    <SettingsContext.Provider value={{ settings, setNativeCurrency, setDisplayCurrency, setTheme, setTabColor, resolvedTheme, currencyVersion, bumpCurrencyVersion }}>
      {children}
    </SettingsContext.Provider>
  );
}

export const useSettings = () => useContext(SettingsContext);
