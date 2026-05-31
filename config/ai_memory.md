---
name: ai_memory
description: Memory otak AI - aturan, keputusan, state terakhir
metadata:
  type: user
---

## Project Context

**Project:** Aplikasi Catatan Keuangan & Aktifitas Harian + Wishlist + Trading + Investing  
**Platform:** Expo SDK 56  
**Database:** Local (Expo SQLite) - no backend  
**Date:** 2026-05-29

## Keputusan Arsitektur

1. **Database Lokal** - Tidak pakai backend API, data tersimpan lokal di device
2. **Real-time API** - CoinGecko (crypto), Yahoo Finance (stock), GoldAPI (gold), ExchangeRate-API (currency rates)
3. **No Auth Wajib** - Autentikasi bersifat opsional (pin/biometric lock)
4. **Framework Expo** - Expo SDK 56, file-based routing (Expo Router)

## Expo-specific Libraries
- `expo-sqlite` → Database lokal
- `expo-notifications` → Alarm/reminder
- `expo-local-authentication` → Biometric auth
- `expo-file-system` + `expo-sharing` → Export file
- `@react-native-async-storage/async-storage` + ContextAPI → Settings state

## Fitur Status

| Modul | Status |
|-------|--------|
| Catatan Keuangan (CRUD transaksi, kategori) | ✅ Selesai |
| Budget per kategori | ✅ Selesai |
| Laporan & Grafik | ✅ Selesai |
| Hutang/Piutang | ✅ Selesai |
| Aktifitas Harian (Todo + Journal) | ✅ Selesai |
| Wishlist | ✅ Selesai |
| Jurnal Trading | ✅ Selesai |
| Jurnal Investing + API | ✅ Selesai |
| Export/Import/Reset | ✅ Selesai |
| Settings (currency, theme, color) | ✅ Selesai |
| Manajemen Kategori | ✅ Selesai |
| Credential | ⬜ Rencana |
| Currency Conversion (via API) | ⬜ Rencana |
| Alarm/Reminder | ⬜ TODO |
| Auth (PIN/Biometric) | ⬜ TODO |

## State Terakhir

- **Phase:** 4 - Development
- **Build:** Debug APK via Gradle (release build error MAX_PATH)
- **Next Step:** Credential feature, Currency Conversion, Alarm/Reminder, Auth

## Aturan Khusus

1. Dokumentasi to the point, hindari over-explain
2. Kode clean, minimal, tanpa comment berlebihan
3. Folder rapi, terstruktur sesuai feature
4. Gunakan Expo SQLite untuk database lokal
5. Gunakan API gratis untuk real-time price
6. Install packages via `npx expo install` (bukan npm) agar versi compatible dengan Expo
7. Import path: file di `app/(tabs)/*` pakai `../../`. File di `app/*` (langsung) pakai `../`.
8. UI/UX skill di `.claude/skills/ui-ux-pro-max/` — terapkan prinsip: color-semantic, font-scale 12-32, spacing 8pt, touch target 44×44pt, bottom-nav max 5, platform-adaptive (safe area), dark-mode pairing
9. Currency: settings currency di formatCurrency(), harga live CoinGecko dikonversi pake ExchangeRate-API ke target currency
10. FormatCurrencyShort: Rp1jt, $1.5M untuk nominal besar
