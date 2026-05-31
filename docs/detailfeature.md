# Detail Feature — Blueprint Final

> Status: **FIX**
> Expo SDK 56 | Local Database (SQLite)

---

## 1. Catatan Keuangan

**Model Transaksi:** id, amount, category_id, type (income/expense), date, note ✅
**Kategori:** id, name, type, icon, color — CRUD di halaman kelola kategori ✅
**Budget:** Budget per kategori per bulan + progress bar sisa/over ✅
**Grafik:** Pie chart (kategori) + Bar chart (per hari) — filter minggu/bulan/kustom ✅
**Hutang/Piutang:** Filter Semua/Hutang/Piutang, status aktif/lunas, overdue indicator ✅

## 2. Catatan Aktifitas Harian

**Status:** Belum → Sedang → Selesai ✅
**Prioritas:** Tinggi, Sedang, Rendah ✅
**Alarm:** ❌ Belum diimplementasi
**Journal:** Satu halaman dengan tab (Todo + Journal) + mood selector ✅

## 3. Wishlist

**Field:** Nama, harga, prioritas (Mendesak/Nanti/Nabung dulu), target tabungan, terkumpul ✅
**Progress bar:** Target vs terkumpul ✅

## 4. Database & Data

**Export:** CSV + JSON via Share ✅
**Import:** JSON via DocumentPicker ✅
**Reset Data:** Double konfirmasi ✅

## 5. Navigasi & UI/UX

**Bottom Nav:** 5 menu — Home, Finance, Aktifitas, Wishlist, Profil ✅
**Dashboard:** Saldo, income/expense, budget, hutang, trading, investasi, wishlist, todo ✅
**Dark Mode:** Light/Dark/System + warna aksen color picker ✅
**Mata Uang:** Pilih currency (IDR/USD/EUR/dll) ✅
**Safe Area:** Notch & navigation bar handling ✅
**Keyboard:** Modal auto-scroll saat keyboard muncul ✅

## 6. Jurnal Trading

**Field:** pair, volume, entry, SL, TP, alasan, hasil, status (open/closed) ✅
**Summary:** Total P/L, Win Rate, Total Trade ✅

## 7. Jurnal Investing

**Field:** Nama aset, tipe (crypto/gold/stock/other), unit, harga beli, total invest, current_price ✅
**Update Harga:** Button trigger — CoinGecko(crypto) + Yahoo Finance(stock) + GoldAPI(gold) ✅
**Konversi:** Mengikuti mata uang user dari Settings ✅
**Summary:** Total invest, nilai kini, P/L ✅

## 8. Credential — RENCANA ❌

**Database:**
- `credential_categories`: id, name, description, created_at, updated_at
- `credentials`: id, category_id, title, fields (JSON array {label, value}), description, created_at, updated_at

**Fitur:**
- CRUD kategori credential
- CRUD credential
- Fields fleksibel (label + value)
- Hide/show value
- Copy value

## 9. Currency Conversion — RENCANA ❌

**Alur:**
- Harga asli dari API → deteksi original_currency → convert ke USD → convert ke user_currency

**Tabel:**
- `currency_rates`: id, base_currency, target_currency, rate, source, synced_at

**Formula:**
- `price_usd = original_price / rate_original`
- `display_price = price_usd * rate_user_currency`

---

## Database Schema (10 Tabel Aktif)

```sql
categories, transactions, budgets, debts,
todos, journals, wishlists, tradings, investings
-- + seed 8 kategori default
```
