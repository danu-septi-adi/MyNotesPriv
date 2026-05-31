# Implement Feature — Final

> Status: **FIX**
> Expo SDK 56 | Local Database (SQLite)

---

## ✅ 1. Catatan Keuangan
- CRUD transaksi (pemasukan & pengeluaran)
- Kategori transaksi (custom, editable, pilih warna)
- Filter kategori by tipe (income/expense)
- Budget per kategori per bulan dengan progress bar (hijau/kuning/merah)
- Hutang/Piutang dengan filter Semua/Hutang/Piutang, status checkbox lunas
- Date picker custom tanpa library tambahan

## ✅ 2. Catatan Aktifitas Harian
- CRUD todo (title, description, priority, due date)
- Status toggle: pending → in_progress → completed
- Daily journal dengan mood (happy/neutral/sad)
- Tab switching Todo / Journal

## ✅ 3. Wishlist
- CRUD wishlist (name, price, priority, target_amount, saved_amount)
- Progress bar tabungan
- Summary total impian vs terkumpul

## ✅ 4. Data
- Export JSON — semua tabel dalam 1 file
- Export CSV — spreadsheet format
- Import JSON via DocumentPicker
- Reset All Data — double confirmation sebelum hapus

## ✅ 5. Navigasi & UI/UX
- Bottom Tab: Home, Finance, Aktifitas, Wishlist, Profil
- Dark/Light/System theme + warna aksen custom (color picker wheel)
- Safe area insets untuk notch & navigation bar
- KeyboardAvoidingView + auto scroll untuk modal forms
- Dynamic currency formatting (IDR, USD, EUR, dll)

## ⬜ 6. Autentikasi
- Belum diimplementasi

## ✅ 7. Jurnal Trading
- CRUD trading (pair, volume, entry, SL, TP, reason, result)
- Summary: Total P/L, Win Rate, Total Trade
- Status: open / closed

## ✅ 8. Jurnal Investing
- CRUD investing (asset_name, type, units, buy_price, total_invest)
- Live price update button via CoinGecko + Yahoo Finance + GoldAPI
- Harga dikonversi ke mata uang user (from Settings)
- Summary: Total Invest, Nilai Kini, P/L

## ⬜ 9. Credential — RENCANA
- Menyimpan data credential milik user

## ⬜ 10. Currency Conversion — RENCANA
- USD sebagai base internal, convert ke mata uang user

---

**Fitur Selesai: 8/10 (90%)**
**Fitur TODO: 2 (Credential, Currency Conversion)**
