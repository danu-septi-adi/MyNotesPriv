# Feature Elaboration — Blueprint Final

> Status: **FIX**
> Expo SDK 56 | Local Database (SQLite)

---

## 1. Catatan Keuangan

### 1.1 Database Model
- ✅ Transaksi: jumlah, kategori_id, tipe (income/expense), tanggal, catatan
- ✅ Kategori: nama, tipe (expense/income/both), icon, warna

### 1.2 Budget
- ✅ Budget per kategori per bulan
- ✅ Progress bar (hijau=aman, kuning=hati-hati, merah=over)
- ✅ Hitung sisa/over

### 1.3 Laporan & Grafik
- ✅ Bar chart pemasukan vs pengeluaran
- ✅ Pie chart pengeluaran per kategori (top 5)
- ✅ Filter: Minggu (pilih minggu ke-), Bulan (pilih bulan), Kustom (date range)

### 1.4 Hutang/Piutang
- ✅ Tracking dengan tanggal jatuh tempo
- ✅ Filter: Semua / Hutang / Piutang
- ✅ Status: aktif/lunas (toggle checkbox)
- ✅ Overdue indicator (merah jika lewat tanggal)
- ✅ Warna: Hutang merah, Piutang hijau

## 2. Catatan Aktifitas Harian
- ✅ Todo: title, description, status, priority, due_date
- ✅ Status: pending → in_progress → completed
- ✅ Priority: high/medium/low
- ⬜ Alarm/reminder
- ✅ Journal: date, content, mood
- ✅ Mood selector: happy/neutral/sad

## 3. Wishlist
- ✅ Field: name, price, priority, target_amount, saved_amount, note
- ✅ Progress tabungan (bar)
- ✅ Priority: urgent/later/save

## 4. Data
- ✅ Export: CSV + JSON via Share
- ✅ Import: JSON via DocumentPicker
- ✅ Reset: double konfirmasi

## 5. Navigasi & UI/UX
- ✅ Bottom Nav: Home, Finance, Aktifitas, Wishlist, Profil
- ✅ Dashboard: saldo, income/expense, stat, budget, debts, trading, investing, wishlist summary
- ✅ Dark/Light/System theme
- ✅ Warna aksen color picker
- ✅ Safe area insets
- ✅ Modal keyboard handling

## 6. Jurnal Trading
- ✅ Field: pair, volume, entry, SL, TP, reason, result
- ✅ Summary: P/L, win rate, total trade

## 7. Jurnal Investing
- ✅ Field: asset_name, type, units, buy_price, total_invest, current_price
- ✅ Update harga: button trigger (CoinGecko, Yahoo Finance, GoldAPI)
- ✅ Konversi ke mata uang user via exchange rate API

## 8. Credential — RENCANA
### 8.1 Database
- credential_categories: id, name, description
- credentials: id, category_id, title, fields (JSON), description
### 8.2 Fitur
- CRUD kategori + CRUD credential
- Fields fleksibel (array of {label, value})
- Hide/show value
- Copy value

## 9. Currency Conversion — RENCANA
### 9.1 Alur
- Harga asli dari API → deteksi currency asli → convert ke USD → convert ke user currency
### 9.2 Tabel
- currency_rates: base, target, rate, source, synced_at
### 9.3 Formula
- amount_usd = original_price / rate_original
- display_price = amount_usd * rate_user_currency

---

**Status: 8 modul selesai, 2 rencana (Credential & Currency Conversion)**
