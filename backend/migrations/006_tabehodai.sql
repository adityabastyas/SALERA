CREATE TABLE IF NOT EXISTS tabehodai_sales (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  people INTEGER NOT NULL,
  price_per_person INTEGER NOT NULL,
  total INTEGER NOT NULL,
  amount_paid INTEGER NOT NULL,
  change_amount INTEGER NOT NULL,
  cashier_id INTEGER,
  started_at TEXT NOT NULL,
  ends_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
