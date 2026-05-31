# Planning Todo List

> Status: **IN PROGRESS**
> Expo SDK 56 | Local Database (SQLite)

---

## Progress: 35/40 Task Selesai (87.5%)

---

## Phase 1: Project Setup ✅

| # | Task | Status | Output | Validation |
|---|------|--------|--------|------------|
| 1 | Init Expo project | [x] Done | Folder project dengan Expo SDK 56 | ✅ |
| 2 | Setup folder structure | [x] Done | `app/`, `components/`, `database/`, `constants/`, `hooks/`, `contexts/`, `services/` | ✅ |
| 3 | Install dependencies | [x] Done | expo-sqlite, expo-router, expo-notifications, dll | ✅ |
| 4 | Setup Expo Router | [x] Done | File-based routing | ✅ |

---

## Phase 2: Database Setup ✅

| # | Task | Status | Output | Validation |
|---|------|--------|--------|------------|
| 1-11 | 11 tabel SQLite + 5 ALTER TABLE | [x] Done | categories, transactions, budgets, debts, todos, journals, wishlists, tradings, investings, credential_categories, credentials, currency_rates + currency column di 5 tabel | ✅ |

---

## Phase 3: Navigation & UI ✅

| # | Task | Status | Output | Validation |
|---|------|--------|--------|------------|
| 1 | Bottom Tab Navigation (5 tab) | [x] Done | Home, Finance, Aktifitas, Wishlist, Profil | ✅ |
| 2 | Reusable components | [x] Done | Button, Card, Input, ModalForm (KeyboardAvoidingView + keyboard auto-scroll) | ✅ |
| 3 | Design System | [x] Done | LightColors, DarkColors, Spacing, Typography, Shadow | ✅ |
| 4 | Dashboard | [x] Done | Balance hero, quick actions, ringkasan semua modul | ✅ |
| 5 | Finance Screen | [x] Done | CRUD transaksi + kategori, filter, pilih currency per transaksi | ✅ |
| 6 | Activities Screen | [x] Done | Todo + Journal, priority, status toggle | ✅ |
| 7 | Wishlist Screen | [x] Done | Progress bar, prioritas, summary | ✅ |
| 8 | Profile Screen | [x] Done | Menu navigasi ke semua sub-screen | ✅ |
| 9 | Dark Mode | [x] Done | Light/Dark/System + color picker | ✅ |
| 10 | Settings Screen | [x] Done | Native currency, display currency, sync rates, theme, color aksen | ✅ |
| 11 | Manajemen Kategori | [x] Done | CRUD kategori + 20 pilihan warna | ✅ |

---

## Phase 4: Feature Implementation

| # | Task | Status | Output | Validation |
|---|------|--------|--------|------------|
| 1 | Budget Management | [x] Done | Budget per kategori, progress bar, sisa/over | ✅ |
| 2 | Laporan & Grafik | [x] Done | Bar chart, Pie chart, filter minggu/bulan/kustom | ✅ |
| 3 | Hutang/Piutang | [x] Done | Filter Semua/Hutang/Piutang, status toggle, overdue | ✅ |
| 4 | CRUD Trading | [x] Done | Pair, entry, SL/TP, P/L, win rate | ✅ |
| 5 | CRUD Investing | [x] Done | Aset crypto/gold/stock, update harga button, P/L, pilih currency aset | ✅ |
| 6 | Export/Import Data | [x] Done | JSON/CSV export, JSON import, reset data double confirm | ✅ |
| 7 | Credential Manager | [x] Done | Kategori + CRUD credential, fields fleksibel, hide/show value, copy value | ✅ |
| 8 | Currency Conversion | [x] Done | Dual currency (native/display), sync rates, auto convert IDR→USD/dll | ✅ |

---

## Phase 5: Testing & Polish

| # | Task | Status | Output | Validation |
|---|------|--------|--------|------------|
| 1 | Alarm/Reminder | [ ] Not Started | Notifikasi todo reminder | |
| 2 | Auth (Opsional) | [ ] Not Started | Pin/biometric lock | |
| 3 | Nominal besar fix | [x] Done | adjustsFontSizeToFit di semua fmt() | ✅ |
| 4 | Safe area & keyboard | [x] Done | Bottom nav safe area, modal keyboard auto-scroll | ✅ |
| 5 | Label input currency | [x] Done | Label mengikuti native currency user | ✅ |

---

**Last Updated:** 2026-05-29
