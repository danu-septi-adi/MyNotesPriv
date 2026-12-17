import * as SQLite from 'expo-sqlite';

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().split('T')[0];
}

function daysFromNow(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().split('T')[0];
}

export function seedDemoData(db: SQLite.SQLiteDatabase, force = false) {
  db.execSync(`
    CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY,
      value TEXT
    );
  `);

  if (!force) {
    const seeded = db.getAllSync(`SELECT value FROM app_meta WHERE key = 'demo_seeded'`) as { value: string }[];
    if (seeded.length > 0) return;
  }

  // Ensure categories exist and map by name
  const catRows = db.getAllSync('SELECT id, name FROM categories') as { id: number; name: string }[];
  const catMap: Record<string, number> = {};
  for (const c of catRows) catMap[c.name] = c.id;

  const makanan = catMap['Makanan'] || 1;
  const transport = catMap['Transport'] || 2;
  const belanja = catMap['Belanja'] || 3;
  const hiburan = catMap['Hiburan'] || 4;
  const tagihan = catMap['Tagihan'] || 5;
  const gaji = catMap['Gaji'] || 6;
  const bonus = catMap['Bonus'] || 7;

  const today = daysAgo(0);
  const currentMonth = today.slice(0, 7);

  if (force) {
    const tables = [
      'transactions',
      'budgets',
      'debts',
      'todos',
      'journals',
      'wishlists',
      'tradings',
      'investings',
      'credentials',
      'credential_categories',
    ];
    for (const t of tables) {
      db.runSync(`DELETE FROM ${t}`);
    }
  }

  // 1. Transactions (Income: 7.700.000, Expense: 9.350.000 => Net Balance: -1.650.000 untuk test saldo minus!)
  const txCount = (db.getAllSync('SELECT COUNT(*) as c FROM transactions') as any[])[0]?.c || 0;
  if (force || txCount < 3) {
    const sampleTxs = [
      [6500000, gaji, 'income', daysAgo(12), 'Gaji bulanan', 'IDR'],
      [1200000, bonus, 'income', daysAgo(5), 'Bonus proyek freelance', 'IDR'],
      [2500000, tagihan, 'expense', daysAgo(11), 'Bayar sewa kost & air', 'IDR'],
      [1850000, belanja, 'expense', daysAgo(9), 'Belanja kebutuhan bulanan supermarket', 'IDR'],
      [1400000, transport, 'expense', daysAgo(7), 'Servis motor & isi bensin', 'IDR'],
      [850000, tagihan, 'expense', daysAgo(6), 'Tagihan listrik & internet WiFi', 'IDR'],
      [650000, hiburan, 'expense', daysAgo(4), 'Nonton bioskop & nongkrong akhir pekan', 'IDR'],
      [1150000, belanja, 'expense', daysAgo(2), 'Beli aksesoris kerja & kabel charger', 'IDR'],
      [550000, makanan, 'expense', daysAgo(1), 'Makan siang & traktir teman', 'IDR'],
      [400000, makanan, 'expense', today, 'Kopi pagi & makan hari ini', 'IDR'],
    ];
    for (const [amount, catId, type, date, note, currency] of sampleTxs) {
      db.runSync(
        'INSERT INTO transactions (amount, category_id, type, date, note, currency) VALUES (?, ?, ?, ?, ?, ?)',
        [amount as number, catId as number, type as string, date as string, note as string, currency as string]
      );
    }
  }

  // 2. Budgets (current month)
  const budgetCount = (db.getAllSync('SELECT COUNT(*) as c FROM budgets') as any[])[0]?.c || 0;
  if (force || budgetCount === 0) {
    const sampleBudgets = [
      [makanan, 1200000, currentMonth, 'IDR'],
      [transport, 1000000, currentMonth, 'IDR'], // Over budget (1.4jt / 1jt)
      [belanja, 2500000, currentMonth, 'IDR'],
      [tagihan, 3500000, currentMonth, 'IDR'],
    ];
    for (const [catId, amount, month, currency] of sampleBudgets) {
      db.runSync(
        'INSERT INTO budgets (category_id, amount, month, currency) VALUES (?, ?, ?, ?)',
        [catId as number, amount as number, month as string, currency as string]
      );
    }
  }

  // 3. Debts & Receivables
  const debtCount = (db.getAllSync('SELECT COUNT(*) as c FROM debts') as any[])[0]?.c || 0;
  if (force || debtCount === 0) {
    const sampleDebts = [
      ['Budi Santoso', 500000, 'debt', daysFromNow(5), 'active', 'Patungan liburan kemarin', 'IDR'],
      ['Cicilan Paylater', 1200000, 'debt', daysFromNow(10), 'active', 'Cicilan bulan ini', 'IDR'],
      ['Andi Pratama', 750000, 'receivable', daysFromNow(7), 'active', 'Pinjam uang makan & transport', 'IDR'],
      ['Rina Wijaya', 300000, 'receivable', daysAgo(3), 'settled', 'Sudah transfer balik', 'IDR'],
    ];
    for (const [name, amount, type, dueDate, status, note, currency] of sampleDebts) {
      db.runSync(
        'INSERT INTO debts (name, amount, type, due_date, status, note, currency) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [name as string, amount as number, type as string, dueDate as string, status as string, note as string, currency as string]
      );
    }
  }

  // 4. Todos
  const todoCount = (db.getAllSync('SELECT COUNT(*) as c FROM todos') as any[])[0]?.c || 0;
  if (force || todoCount === 0) {
    const sampleTodos = [
      ['Review laporan keuangan bulanan', 'Cek pengeluaran yang melebihi budget', 'pending', 'high', today],
      ['Bayar tagihan internet', 'Transfer sebelum tanggal 20', 'in_progress', 'medium', today],
      ['Olahraga lari pagi 5K', 'Rutin jaga stamina di taman kota', 'pending', 'low', daysFromNow(1)],
      ['Backup database MyNotes', 'Export JSON ke penyimpanan lokal', 'pending', 'medium', daysFromNow(3)],
      ['Rapikan catatan proyek', 'Dokumentasi fitur terbaru selesai', 'completed', 'low', daysAgo(1)],
    ];
    for (const [title, desc, status, priority, dueDate] of sampleTodos) {
      db.runSync(
        'INSERT INTO todos (title, description, status, priority, due_date) VALUES (?, ?, ?, ?, ?)',
        [title as string, desc as string, status as string, priority as string, dueDate as string]
      );
    }
  }

  // 5. Journals
  const journalCount = (db.getAllSync('SELECT COUNT(*) as c FROM journals') as any[])[0]?.c || 0;
  if (force || journalCount === 0) {
    const sampleJournals = [
      [today, 'Hari ini mulai merapikan catatan keuangan. Ternyata pengeluaran transport bulan ini cukup besar, perlu lebih hemat minggu depan.', 'neutral'],
      [daysAgo(2), 'Senang banget proyek freelance selesai tepat waktu dan bonusnya langsung cair!', 'happy'],
      [daysAgo(5), 'Agak capek karena motor mendadak harus servis besar, tapi untung sudah beres semua.', 'sad'],
    ];
    for (const [date, content, mood] of sampleJournals) {
      db.runSync('INSERT INTO journals (date, content, mood) VALUES (?, ?, ?)', [date as string, content as string, mood as string]);
    }
  }

  // 6. Wishlists
  const wishCount = (db.getAllSync('SELECT COUNT(*) as c FROM wishlists') as any[])[0]?.c || 0;
  if (force || wishCount === 0) {
    const sampleWish = [
      ['MacBook Air M3', 16500000, 'save', 16500000, 6500000, 'Upgrade laptop kerja utama'],
      ['Sepatu Lari Carbon', 1450000, 'urgent', 1450000, 900000, 'Sepatu lama sudah mulai aus'],
      ['Monitor 27" 4K', 4200000, 'later', 4200000, 1000000, 'Untuk setup meja kerja di rumah'],
      ['Mechanical Keyboard', 1100000, 'save', 1100000, 750000, 'Switch tactile biar nyaman ngetik'],
    ];
    for (const [name, price, priority, target, saved, note] of sampleWish) {
      db.runSync(
        'INSERT INTO wishlists (name, price, priority, target_amount, saved_amount, note) VALUES (?, ?, ?, ?, ?, ?)',
        [name as string, price as number, priority as string, target as number, saved as number, note as string]
      );
    }
  }

  // 7. Tradings (Total P/L = -150.000 untuk test P/L minus!)
  const tradeCount = (db.getAllSync('SELECT COUNT(*) as c FROM tradings') as any[])[0]?.c || 0;
  if (force || tradeCount === 0) {
    const sampleTrades = [
      ['BTC/USDT', 0.05, 1450000000, 1400000000, 1550000000, 'Breakout resistance H4', 850000, 'closed', daysAgo(8)],
      ['EUR/USD', 0.1, 17800, 17600, 18200, 'Fakeout sesi London', -320000, 'closed', daysAgo(6)],
      ['XAU/USD', 0.05, 42000000, 41500000, 43000000, 'Rebound support harian', 450000, 'closed', daysAgo(4)],
      ['ETH/USDT', 0.2, 52000000, 50000000, 56000000, 'Kena stop loss pas news CPI', -1250000, 'closed', daysAgo(2)],
      ['BBCA', 100, 9600, 9300, 10200, 'Swing mingguan', 120000, 'closed', daysAgo(1)],
    ];
    for (const [pair, vol, entry, sl, tp, reason, result, status, date] of sampleTrades) {
      db.runSync(
        'INSERT INTO tradings (pair, volume, entry_price, stop_loss, take_profit, reason, result, status, date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [pair as string, vol as number, entry as number, sl as number, tp as number, reason as string, result as number, status as string, date as string]
      );
    }
  }

  // 8. Investings (gabungan profit & loss)
  const invCount = (db.getAllSync('SELECT COUNT(*) as c FROM investings') as any[])[0]?.c || 0;
  if (force || invCount === 0) {
    const sampleInv = [
      ['Bitcoin', 'crypto', 0.015, 1400000000, 21000000, 1520000000, 'DCA jangka panjang', daysAgo(30), 'IDR'],
      ['Emas Antam', 'gold', 5, 1350000, 6750000, 1480000, 'Dana darurat fisik', daysAgo(60), 'IDR'],
      ['BBCA', 'stock', 500, 9800, 4900000, 9350, 'Saham dividen bluechip', daysAgo(20), 'IDR'],
    ];
    for (const [name, type, units, buy, total, current, note, date, cur] of sampleInv) {
      db.runSync(
        'INSERT INTO investings (asset_name, asset_type, units, buy_price, total_invest, current_price, note, date, currency) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [name as string, type as string, units as number, buy as number, total as number, current as number, note as string, date as string, cur as string]
      );
    }
  }

  // 9. Credential Categories & Credentials
  const credCatCount = (db.getAllSync('SELECT COUNT(*) as c FROM credential_categories') as any[])[0]?.c || 0;
  if (force || credCatCount === 0) {
    db.runSync('INSERT INTO credential_categories (name, description) VALUES (?, ?)', ['Akun Kerja', 'Email & tools produktivitas']);
    db.runSync('INSERT INTO credential_categories (name, description) VALUES (?, ?)', ['Keuangan & Bank', 'Catatan rekening & e-wallet']);
    const cCats = db.getAllSync('SELECT id FROM credential_categories ORDER BY id ASC') as { id: number }[];
    if (cCats.length >= 2) {
      db.runSync(
        'INSERT INTO credentials (category_id, title, description, fields) VALUES (?, ?, ?, ?)',
        [
          cCats[0].id,
          'GitHub Developer',
          'Akun repository proyek',
          JSON.stringify([
            { label: 'Username', value: 'danu-septi-adi', secret: false },
            { label: 'Email', value: 'demo@mynotes.app', secret: false },
          ]),
        ]
      );
      db.runSync(
        'INSERT INTO credentials (category_id, title, description, fields) VALUES (?, ?, ?, ?)',
        [
          cCats[1].id,
          'Rekening Tabungan',
          'Nomor rekening utama untuk terima transfer',
          JSON.stringify([
            { label: 'Bank', value: 'BCA', secret: false },
            { label: 'No. Rekening', value: '1234567890', secret: false },
          ]),
        ]
      );
    }
  }

  db.runSync(`INSERT OR REPLACE INTO app_meta (key, value) VALUES ('demo_seeded', '1')`);
}
