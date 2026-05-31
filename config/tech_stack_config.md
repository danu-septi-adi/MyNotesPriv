---
name: tech_stack_config
description: Tech stack configuration untuk project Aplikasi Catatan Keuangan & Aktifitas Harian
metadata:
  type: reference
---

## Tech Stack

| Kategori | Teknologi |
|----------|-----------|
| Framework | Expo SDK 56 (React Native 0.85) |
| Routing | Expo Router (file-based) |
| State Management | React Context (SettingsContext) |
| Database | Expo SQLite (sync API) |
| UI Library | Custom components (Button, Input, Card, ModalForm) |
| Chart/Graph | react-native-chart-kit |
| API | Fetch (CoinGecko, Yahoo Finance, ExchangeRate-API) |
| Local Storage | AsyncStorage (settings persist) |

## API Real-time (Investing)
| Asset | API | Endpoint |
|-------|-----|----------|
| Crypto | CoinGecko | `api.coingecko.com/api/v3/simple/price` |
| Stock | Yahoo Finance | `query1.finance.yahoo.com/v8/finance/chart` |
| Gold | GoldAPI.io (demo) | `www.goldapi.io/api/XAU/USD` |
| Currency Rates | ExchangeRate-API | `api.exchangerate-api.com/v4/latest/USD` |

## Library Terinstall
| Package | Version | Fungsi |
|---------|---------|--------|
| expo-sqlite | ~56.0.4 | Database lokal |
| expo-router | ~56.2.7 | File-based routing |
| expo-notifications | ~56.0.14 | Alarm/reminder |
| expo-local-authentication | ~56.0.4 | Biometric auth |
| expo-file-system | ~56.0.7 | Export file |
| expo-sharing | ~56.0.14 | Share file |
| expo-secure-store | ~56.0.4 | Secure storage |
| react-native-paper | ^5.15.3 | UI components |
| react-native-chart-kit | ^6.12.2 | Charts |
| react-native-safe-area-context | ~5.7.0 | Safe area |
| @react-native-async-storage/async-storage | 2.2.0 | Local storage |

## Struktur Folder
```
mynotes/
├── app/               # Expo Router pages
│   ├── _layout.tsx
│   ├── (tabs)/        # Bottom tab screens
│   ├── settings.tsx
│   ├── categories.tsx
│   ├── budget.tsx
│   ├── debts.tsx
│   ├── trading.tsx
│   ├── investing.tsx
│   ├── reports.tsx
│   └── data.tsx
├── components/        # Reusable UI components
├── constants/         # Theme, currencies
├── contexts/          # SettingsContext
├── hooks/             # useColors, useCurrency
├── services/          # API clients
├── database/          # SQLite init + schema
├── docs/              # Dokumentasi
└── config/            # AI config & memory
```
