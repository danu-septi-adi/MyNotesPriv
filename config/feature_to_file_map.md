---
name: feature_to_file_map
description: Pemetaan fitur ke file kode (Expo Router file-based routing)
metadata:
  type: reference
---

## Feature to File Map

| Feature | File/Folder |
|---------|-------------|
| **Root Layout** | `app/_layout.tsx` |
| **SettingsProvider** | `contexts/SettingsContext.tsx` |

### Bottom Tab Navigation
| Feature | File |
|---------|------|
| Tab Layout | `app/(tabs)/_layout.tsx` |
| Dashboard (Home) | `app/(tabs)/index.tsx` |
| Finance | `app/(tabs)/finance.tsx` |
| Activities | `app/(tabs)/activities.tsx` |
| Wishlist | `app/(tabs)/wishlist.tsx` |
| Profile | `app/(tabs)/profile.tsx` |

### Sub Screens (Stack)
| Feature | File |
|---------|------|
| Settings (currency, theme, color) | `app/settings.tsx` |
| Manage Categories | `app/categories.tsx` |
| Budget Management | `app/budget.tsx` |
| Hutang/Piutang | `app/debts.tsx` |
| Jurnal Trading | `app/trading.tsx` |
| Jurnal Investing | `app/investing.tsx` |
| Reports & Charts | `app/reports.tsx` |
| Data (Export/Import/Reset) | `app/data.tsx` |

### Components
| Component | File |
|-----------|------|
| Button (primary/sec/outline/danger) | `components/Button.tsx` |
| Card, StatCard, EmptyState | `components/Card.tsx` |
| Input (label + icon + error) | `components/Input.tsx` |
| ModalForm (bottom sheet) | `components/ModalForm.tsx` |
| DatePicker (text input + icon) | `components/DatePicker.tsx` |

### Constants & Helpers
| File | Description |
|------|-------------|
| `constants/theme.ts` | LightColors, DarkColors, Spacing, Typography, Shadow |
| `constants/currencies.ts` | Daftar mata uang + formatCurrency() + formatCurrencyShort() |

### Hooks & Contexts
| File | Description |
|------|-------------|
| `hooks/useColors.ts` | Dynamic colors dari theme + tabColor |
| `hooks/useCurrency.ts` | format() + short() dari settings currency |
| `contexts/SettingsContext.tsx` | Global state: currency, theme, tabColor (persist AsyncStorage) |

### Services
| File | Description |
|------|-------------|
| `services/api.ts` | fetchCryptoPrice(), fetchGoldPrice(), fetchStockPrice() |

### Database
| File | Description |
|------|-------------|
| `database/index.ts` | Init 10 tabel + seed 8 kategori |

### Config & Docs
| File | Description |
|------|-------------|
| `config/ai_command.md` | CLI command log |
| `config/ai_memory.md` | Memory AI, aturan, state |
| `config/tech_stack_config.md` | Tech stack config |
| `config/feature_to_file_map.md` | File ini |
| `docs/*.md` | Dokumentasi fitur |
