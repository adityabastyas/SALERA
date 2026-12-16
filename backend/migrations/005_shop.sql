-- Migrasi 005: supermarket kecil Salira (toko).
-- Katalog toko terpisah dari menu restoran: pelanggan meja tidak
-- melihat produk toko. Semua CREATE TABLE IF NOT EXISTS supaya aman
-- dijalankan di database live yang sudah berisi data restoran.
-- Uang integer yen. stock: -1 = tidak dilacak, 0 = habis.

CREATE TABLE IF NOT EXISTS shop_categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS shop_products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category_id INTEGER NOT NULL REFERENCES shop_categories(id),
    name TEXT NOT NULL,
    price INTEGER NOT NULL CHECK (price >= 0),
    image_url TEXT NOT NULL DEFAULT '',
    stock INTEGER NOT NULL DEFAULT -1,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS shop_sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    subtotal INTEGER NOT NULL DEFAULT 0,
    tax_percent INTEGER NOT NULL DEFAULT 10,
    tax_enabled INTEGER NOT NULL DEFAULT 1,
    tax_amount INTEGER NOT NULL DEFAULT 0,
    total INTEGER NOT NULL DEFAULT 0,
    amount_paid INTEGER NOT NULL,
    change_amount INTEGER NOT NULL,
    cashier_id INTEGER REFERENCES users(id),
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS shop_sale_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id INTEGER NOT NULL REFERENCES shop_sales(id),
    product_id INTEGER NOT NULL REFERENCES shop_products(id),
    name_snapshot TEXT NOT NULL,
    price_snapshot INTEGER NOT NULL,
    qty INTEGER NOT NULL CHECK (qty > 0),
    subtotal INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_shop_sales_created ON shop_sales(created_at);
CREATE INDEX IF NOT EXISTS idx_shop_products_category ON shop_products(category_id, is_active);
