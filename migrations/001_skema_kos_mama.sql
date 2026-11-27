-- =====================================================================
-- SKEMA DATABASE: Sistem Informasi Manajemen Kos Mama
-- Target : Supabase (PostgreSQL)  |  Sumber: SRS 3.5 + ERD (UML v1.0)
-- Cara pakai: tempel seluruh isi file ini di Supabase > SQL Editor > Run
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. Fungsi pembantu: otomatis memperbarui kolom updated_at
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---------------------------------------------------------------------
-- 1. users  (akun Admin & Penghuni)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nama              VARCHAR(100) NOT NULL,
  email             VARCHAR(150) NOT NULL UNIQUE,
  password_hash     VARCHAR(255) NOT NULL,
  role              VARCHAR(20)  NOT NULL
                      CHECK (role IN ('admin', 'penghuni')),
  status_akun       VARCHAR(30)  NOT NULL DEFAULT 'Menunggu Konfirmasi'
                      CHECK (status_akun IN ('Menunggu Konfirmasi', 'Aktif', 'Ditolak', 'Nonaktif')),
  alasan_penolakan  TEXT,
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Hanya boleh ada satu akun Admin
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_satu_admin
  ON users (role) WHERE role = 'admin';

-- ---------------------------------------------------------------------
-- 2. tenants  (data penghuni; satu akun = satu penghuni)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tenants (
  id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id         BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE RESTRICT,
  kontak          VARCHAR(20) NOT NULL,
  alamat_asal     TEXT,
  nama_wali       VARCHAR(100),
  kontak_wali     VARCHAR(20),
  hubungan_wali   VARCHAR(50),
  status          VARCHAR(10) NOT NULL DEFAULT 'Aktif'
                    CHECK (status IN ('Aktif', 'Nonaktif')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 3. rooms  (kamar)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS rooms (
  id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kode_kamar   VARCHAR(20) NOT NULL UNIQUE,
  harga_sewa   NUMERIC(12,2) NOT NULL CHECK (harga_sewa >= 0),
  keterangan   TEXT,
  status       VARCHAR(10) NOT NULL DEFAULT 'Kosong'
                 CHECK (status IN ('Terisi', 'Kosong', 'Nonaktif')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 4. rental_records  (sewa)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS rental_records (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id         BIGINT NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
  room_id           BIGINT NOT NULL REFERENCES rooms(id)   ON DELETE RESTRICT,
  tanggal_masuk     DATE NOT NULL,
  tanggal_akhir     DATE,
  nominal_sewa      NUMERIC(12,2) NOT NULL CHECK (nominal_sewa >= 0),
  hari_jatuh_tempo  SMALLINT NOT NULL CHECK (hari_jatuh_tempo BETWEEN 1 AND 31),
  status            VARCHAR(10) NOT NULL DEFAULT 'Aktif'
                      CHECK (status IN ('Aktif', 'Selesai')),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (tanggal_akhir IS NULL OR tanggal_akhir >= tanggal_masuk)
);

-- Satu sewa Aktif per kamar dan satu sewa Aktif per penghuni
CREATE UNIQUE INDEX IF NOT EXISTS uq_sewa_aktif_per_kamar
  ON rental_records (room_id)   WHERE status = 'Aktif';
CREATE UNIQUE INDEX IF NOT EXISTS uq_sewa_aktif_per_penghuni
  ON rental_records (tenant_id) WHERE status = 'Aktif';

-- ---------------------------------------------------------------------
-- 5. bills  (tagihan)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS bills (
  id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  rental_id           BIGINT NOT NULL REFERENCES rental_records(id) ON DELETE RESTRICT,
  periode_bulan       SMALLINT NOT NULL CHECK (periode_bulan BETWEEN 1 AND 12),
  periode_tahun       SMALLINT NOT NULL CHECK (periode_tahun BETWEEN 2000 AND 2100),
  nominal             NUMERIC(12,2) NOT NULL CHECK (nominal >= 0),
  tanggal_jatuh_tempo DATE NOT NULL,
  status              VARCHAR(15) NOT NULL DEFAULT 'Belum Dibayar'
                        CHECK (status IN ('Belum Dibayar', 'Sudah Dibayar')),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- Mencegah tagihan ganda untuk sewa + periode yang sama
  CONSTRAINT uq_tagihan_per_periode UNIQUE (rental_id, periode_bulan, periode_tahun)
);

-- ---------------------------------------------------------------------
-- 6. payments  (pembayaran; tidak pernah dihapus, hanya dibatalkan)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payments (
  id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  bill_id             BIGINT NOT NULL REFERENCES bills(id) ON DELETE RESTRICT,
  tanggal_pembayaran  DATE NOT NULL,
  nominal             NUMERIC(12,2) NOT NULL CHECK (nominal >= 0),
  metode              VARCHAR(10) NOT NULL CHECK (metode IN ('Tunai', 'Transfer')),
  bukti_pembayaran    VARCHAR(255),            -- nama/jalur berkas, boleh kosong
  catatan             TEXT,
  status              VARCHAR(10) NOT NULL DEFAULT 'Valid'
                        CHECK (status IN ('Valid', 'Dibatalkan')),
  alasan_pembatalan   TEXT,
  dicatat_oleh        BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  dibatalkan_oleh     BIGINT REFERENCES users(id) ON DELETE RESTRICT,
  dibatalkan_pada     TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- Pembayaran yang dibatalkan wajib punya alasan
  CHECK (status <> 'Dibatalkan' OR alasan_pembatalan IS NOT NULL)
);

-- Hanya satu pembayaran berstatus Valid per tagihan
CREATE UNIQUE INDEX IF NOT EXISTS uq_pembayaran_valid_per_tagihan
  ON payments (bill_id) WHERE status = 'Valid';

-- ---------------------------------------------------------------------
-- 7. income_transactions  (pemasukan otomatis dari pembayaran)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS income_transactions (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  payment_id  BIGINT NOT NULL UNIQUE REFERENCES payments(id) ON DELETE RESTRICT,
  tanggal     DATE NOT NULL,
  kategori    VARCHAR(50) NOT NULL DEFAULT 'Pemasukan Sewa',
  nominal     NUMERIC(12,2) NOT NULL CHECK (nominal >= 0),
  keterangan  TEXT,
  status      VARCHAR(10) NOT NULL DEFAULT 'Valid'
                CHECK (status IN ('Valid', 'Dibatalkan')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 8. complaints  (keluhan)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS complaints (
  id                     BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id              BIGINT NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
  room_id                BIGINT REFERENCES rooms(id) ON DELETE RESTRICT, -- NULL = area umum
  lokasi_detail          VARCHAR(150),
  judul                  VARCHAR(150) NOT NULL,
  kategori               VARCHAR(20) NOT NULL
                           CHECK (kategori IN ('Air', 'Listrik', 'Lampu/Kabel', 'Wi-Fi', 'Lainnya')),
  deskripsi              TEXT NOT NULL,
  foto                   VARCHAR(255),         -- nama/jalur berkas, boleh kosong
  tanggal                DATE NOT NULL DEFAULT CURRENT_DATE,
  status                 VARCHAR(10) NOT NULL DEFAULT 'Baru'
                           CHECK (status IN ('Baru', 'Diproses', 'Selesai')),
  catatan_tindak_lanjut  TEXT,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 9. inventory  (inventaris / fasilitas)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS inventory (
  id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  room_id      BIGINT REFERENCES rooms(id) ON DELETE RESTRICT, -- NULL = area umum
  nama_item    VARCHAR(100) NOT NULL,
  kategori     VARCHAR(50),
  jumlah       INTEGER NOT NULL DEFAULT 1 CHECK (jumlah >= 0),
  lokasi       VARCHAR(100),
  kondisi      VARCHAR(20) NOT NULL DEFAULT 'Baik'
                 CHECK (kondisi IN ('Baik', 'Rusak Ringan', 'Rusak Berat', 'Perlu Diganti')),
  tanggal_beli DATE,
  harga        NUMERIC(12,2) CHECK (harga IS NULL OR harga >= 0),
  catatan      TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 10. maintenance  (pemeliharaan / perbaikan)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS maintenance (
  id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  complaint_id     BIGINT REFERENCES complaints(id) ON DELETE RESTRICT,
  inventory_id     BIGINT REFERENCES inventory(id)  ON DELETE RESTRICT,
  room_id          BIGINT REFERENCES rooms(id)      ON DELETE RESTRICT,
  judul            VARCHAR(150) NOT NULL,
  deskripsi        TEXT,
  tanggal_lapor    DATE NOT NULL DEFAULT CURRENT_DATE,
  tanggal_selesai  DATE,
  penanggung_jawab VARCHAR(100),               -- teks bebas
  biaya            NUMERIC(12,2) CHECK (biaya IS NULL OR biaya >= 0),
  status           VARCHAR(15) NOT NULL DEFAULT 'Direncanakan'
                     CHECK (status IN ('Direncanakan', 'Dikerjakan', 'Selesai')),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (tanggal_selesai IS NULL OR tanggal_selesai >= tanggal_lapor)
);

-- ---------------------------------------------------------------------
-- 11. expenses  (pengeluaran)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS expenses (
  id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tanggal         DATE NOT NULL,
  kategori        VARCHAR(20) NOT NULL
                    CHECK (kategori IN ('Air PAM', 'Listrik', 'Wi-Fi', 'Perbaikan', 'Lainnya')),
  nominal         NUMERIC(12,2) NOT NULL CHECK (nominal >= 0),
  keterangan      TEXT,
  maintenance_id  BIGINT REFERENCES maintenance(id) ON DELETE RESTRICT,
  dicatat_oleh    BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Satu maintenance hanya menghasilkan satu pengeluaran otomatis (tanpa input ganda)
CREATE UNIQUE INDEX IF NOT EXISTS uq_pengeluaran_per_maintenance
  ON expenses (maintenance_id) WHERE maintenance_id IS NOT NULL;

-- ---------------------------------------------------------------------
-- 12. announcements  (pengumuman)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS announcements (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  judul             VARCHAR(150) NOT NULL,
  isi               TEXT NOT NULL,
  tanggal_publikasi DATE,
  status            VARCHAR(15) NOT NULL DEFAULT 'Draf'
                      CHECK (status IN ('Draf', 'Dipublikasikan')),
  dibuat_oleh       BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 13. kos_profile  (profil kos & rekening; tepat satu baris)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS kos_profile (
  id                  INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  nama_kos            VARCHAR(100) NOT NULL,
  alamat              TEXT,
  deskripsi           TEXT,
  fasilitas_umum      TEXT,
  kontak_wa           VARCHAR(20),
  nama_bank           VARCHAR(50),
  no_rekening         VARCHAR(50),
  atas_nama_rekening  VARCHAR(100),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 14. session  (penyimpanan sesi login untuk connect-pg-simple)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS session (
  sid     VARCHAR      NOT NULL PRIMARY KEY,
  sess    JSON         NOT NULL,
  expire  TIMESTAMP(6) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_session_expire ON session (expire);

-- ---------------------------------------------------------------------
-- 15. Indeks pada foreign key & kolom yang sering dicari
-- ---------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_rental_tenant      ON rental_records (tenant_id);
CREATE INDEX IF NOT EXISTS idx_rental_room        ON rental_records (room_id);
CREATE INDEX IF NOT EXISTS idx_bills_status_jt    ON bills (status, tanggal_jatuh_tempo);
CREATE INDEX IF NOT EXISTS idx_payments_bill      ON payments (bill_id);
CREATE INDEX IF NOT EXISTS idx_income_tanggal     ON income_transactions (tanggal);
CREATE INDEX IF NOT EXISTS idx_complaints_tenant  ON complaints (tenant_id);
CREATE INDEX IF NOT EXISTS idx_complaints_status  ON complaints (status);
CREATE INDEX IF NOT EXISTS idx_maint_complaint    ON maintenance (complaint_id);
CREATE INDEX IF NOT EXISTS idx_maint_inventory    ON maintenance (inventory_id);
CREATE INDEX IF NOT EXISTS idx_inventory_room     ON inventory (room_id);
CREATE INDEX IF NOT EXISTS idx_expenses_tanggal   ON expenses (tanggal);
CREATE INDEX IF NOT EXISTS idx_users_status       ON users (status_akun);

-- ---------------------------------------------------------------------
-- 16. Trigger updated_at untuk semua tabel yang memilikinya
-- ---------------------------------------------------------------------
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'users','tenants','rooms','rental_records','bills','payments',
    'income_transactions','complaints','inventory','maintenance',
    'expenses','announcements','kos_profile'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%1$s_updated_at ON %1$I;', t);
    EXECUTE format(
      'CREATE TRIGGER trg_%1$s_updated_at BEFORE UPDATE ON %1$I
       FOR EACH ROW EXECUTE FUNCTION set_updated_at();', t);
  END LOOP;
END $$;

-- ---------------------------------------------------------------------
-- 17. KEAMANAN SUPABASE: aktifkan Row Level Security
--     Tanpa policy, tabel TIDAK bisa diakses lewat API publik Supabase
--     (anon key). Server Express tetap bisa mengakses lewat koneksi
--     Postgres langsung, sehingga data penghuni tetap aman.
-- ---------------------------------------------------------------------
ALTER TABLE users               ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenants             ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms               ENABLE ROW LEVEL SECURITY;
ALTER TABLE rental_records      ENABLE ROW LEVEL SECURITY;
ALTER TABLE bills               ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments            ENABLE ROW LEVEL SECURITY;
ALTER TABLE income_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE complaints          ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory           ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance         ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses            ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements       ENABLE ROW LEVEL SECURITY;
ALTER TABLE kos_profile         ENABLE ROW LEVEL SECURITY;
ALTER TABLE session             ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------
-- 18. Data awal (seed)
--     CATATAN: harga_sewa di bawah hanya contoh. Ubah sesuai harga asli.
--     Akun Admin TIDAK dibuat di sini karena butuh hash bcrypt;
--     akan dibuat lewat skrip Node.js pada Langkah 2.
-- ---------------------------------------------------------------------
INSERT INTO kos_profile (id, nama_kos, alamat, deskripsi, fasilitas_umum, kontak_wa,
                         nama_bank, no_rekening, atas_nama_rekening)
VALUES (
  1,
  'Kos Mama',
  'Jalan Batang Kapur Nomor 14, Alai Parak Kopi, Kecamatan Padang Utara, Kota Padang, Sumatera Barat',
  'Kos khusus putri yang nyaman dan terjangkau.',
  'Isi fasilitas umum di sini',
  NULL,
  NULL, NULL, NULL
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO rooms (kode_kamar, harga_sewa, keterangan, status)
SELECT 'K' || LPAD(n::text, 2, '0'), 500000, 'Contoh: ubah harga & keterangan sesuai kenyataan', 'Kosong'
FROM generate_series(1, 14) AS n
ON CONFLICT (kode_kamar) DO NOTHING;

-- ---------------------------------------------------------------------
-- 19. Verifikasi cepat (hasil: 14 tabel, 14 kamar, 1 profil)
-- ---------------------------------------------------------------------
SELECT
  (SELECT COUNT(*) FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name IN ('users','tenants','rooms','rental_records','bills','payments',
                         'income_transactions','complaints','inventory','maintenance',
                         'expenses','announcements','kos_profile','session')) AS jumlah_tabel,
  (SELECT COUNT(*) FROM rooms)       AS jumlah_kamar,
  (SELECT COUNT(*) FROM kos_profile) AS jumlah_profil;
