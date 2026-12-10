# Kos Mama: Sistem Informasi Manajemen Kos

Aplikasi web internal untuk Kos Mama (Node.js, Express, PostgreSQL/Supabase, EJS).
Acuan: `docs/` (SRS v1.1, proposal, UML, desain UI).

## Menjalankan

```bash
npm install
cp .env.example .env        # isi DATABASE_URL dan SESSION_SECRET
node scripts/createAdmin.js "Nama" email@contoh.com KataSandi123   # sekali saja
npm run dev                 # http://localhost:3000
npm run migrate             # menerapkan file SQL di migrations/ (aman diulang)
npm test                    # pengujian cepat (tanpa database)
npm run test:db             # pengujian dengan database uji (lihat bagian Pengujian)
```

Tambahkan ke `scripts` di `package.json`:

```json
"start": "node src/server.js",
"dev": "nodemon src/server.js",
"migrate": "node scripts/migrate.js",
"test": "jest",
"test:db": "jest -c jest.db.config.js --runInBand"
```

## Struktur folder

```
src/
  server.js        titik awal (menyalakan server)
  app.js           merakit middleware dan route
  config/          env.js (validasi .env), db.js (koneksi), session.js
  constants/       semua status, peran, kategori (jangan menulis string status di tempat lain)
  routes/          daftar URL; admin/ dan tenant/ dijaga peran di index.js masing-masing
  controllers/     menerima request, memanggil service, memilih tampilan
  validators/      aturan validasi input (express-validator)
  services/        aturan bisnis (tagihan, pembayaran, dsb.)
  repositories/    SEMUA query SQL ada di sini
  middleware/      auth, csrf, flash, locals, errorHandler
  utils/           fungsi bantu murni (dates, money, errors, transaction)
  jobs/            tugas terjadwal (node-cron), mulai Langkah tagihan otomatis
views/             template EJS: partials/, auth/, admin/, tenant/, public/
public/            css/app.css, js/, img/
migrations/        file SQL bernomor (001_..., 002_...), jangan diubah setelah dipakai
scripts/           skrip sekali jalan (createAdmin.js)
uploads/           bukti pembayaran dan foto keluhan (di luar public/)
tests/             unit/ dan integration/
docs/              dokumen proyek
```

## Aturan alur kode

`route` → `validator` → `controller` → `service` → `repository` → database.

- Route hanya memetakan URL, tidak berisi logika.
- Controller tipis: baca request, panggil service, render atau redirect.
- Service berisi aturan bisnis dan melempar `AppError` untuk pesan yang aman ditampilkan.
- Repository berisi SQL berparameter (`$1, $2`), tidak pernah menyambung string.
- Beberapa perubahan data yang harus utuh bersama memakai `withTransaction`.
- Status dan kategori diambil dari `src/constants`.
- Controller async dibungkus `asyncHandler`; error ditangani satu tempat di `middleware/errorHandler.js`.

## Menambah fitur baru (urutan kerja)

1. Migrasi SQL baru di `migrations/` bila perlu tabel atau kolom.
2. `repositories/xRepository.js` (SQL).
3. `services/xService.js` (aturan bisnis) + uji unit.
4. `validators/xValidators.js`.
5. `controllers/` + `routes/` + `views/`.
6. Aktifkan menunya di `views/partials/sidebar-*.ejs` (ganti `null` dengan alamat).
7. Tambah uji di `tests/` lalu `git commit`.

## Penamaan

- File: `camelCase.js` (contoh `roomService.js`); tampilan: `kebab-case.ejs`.
- Tabel dan kolom database: `snake_case` (sesuai ERD).
- Fungsi: kata kerja (`listPending`, `createTenantAccount`).

## Pengujian

- `npm test`: unit dan integrasi dengan data palsu. Cepat, aman dijalankan kapan saja.
- `npm run test:db`: memakai PostgreSQL sungguhan untuk menguji SQL, transaksi, constraint, dan
  alur lengkap lewat HTTP. Isi `TEST_DATABASE_URL` (di `.env` atau variabel lingkungan) dengan
  database KHUSUS uji. **Nama database wajib berakhiran `_test`**; jika tidak, pengujian
  dibatalkan otomatis agar data asli tidak terhapus. Contoh: proyek Supabase kedua bernama
  `kos-mama-test`, atau PostgreSQL lokal.
- Setiap fitur baru wajib punya uji untuk aturan bisnisnya sebelum di-commit.

## Keputusan bisnis yang perlu dikonfirmasi ke mitra

SRS belum menetapkan hal berikut, jadi sementara diputuskan seperti ini:

1. Tagihan pertama: periode = bulan tanggal masuk. Jika tanggal jatuh tempo bulan itu sudah
   lewat sebelum penghuni masuk, jatuh tempo tagihan pertama = tanggal masuk.
2. Menonaktifkan penghuni juga menonaktifkan akun login-nya, dan hanya boleh jika sewa aktifnya
   sudah diakhiri.
3. Email penghuni tidak dapat diubah (dipakai untuk login).
4. Mengakhiri sewa tidak menghapus tagihan yang belum dibayar.
