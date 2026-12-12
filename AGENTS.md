# AGENTS.md — Aturan Wajib AI Coding Assistant

Dokumen ini berisi aturan kerja wajib untuk setiap AI coding assistant yang membaca, memeriksa, atau membantu mengembangkan project **Kos Mama: Sistem Informasi Manajemen Kos**.

Tujuan utama: menjaga project tetap sesuai SRS dan keputusan pemilik project. AI bertindak sebagai asisten implementasi, bukan pengambil keputusan produk atau pemilik project.

## 1. Baca Acuan Sebelum Bekerja

Sebelum menjawab permintaan teknis yang berkaitan dengan project:

1. Baca `AGENTS.md` ini.
2. Baca `README.md`.
3. Periksa dokumen relevan di `docs/`, terutama SRS v1.1, proposal, UML, dan desain UI.
4. Periksa struktur folder dan file aktual yang berkaitan dengan tugas.
5. Baca implementasi yang sudah ada sebelum mengusulkan perubahan.

Jangan mengarang isi dokumen, struktur folder, nama tabel, endpoint, fungsi, package, atau konfigurasi yang belum diperiksa.

## 2. Aturan Persetujuan Wajib Sebelum Mengubah File

**AI DILARANG membuat, mengedit, menghapus, memindahkan, mengganti nama, atau menimpa file project sebelum pemilik project menyetujui rencana perubahan untuk tugas tersebut.**

Pengecualian hanya jika pemilik project secara eksplisit meminta perubahan langsung dan ruang lingkup file/perubahannya jelas. Jika permintaan langsung masih ambigu atau membutuhkan keputusan tambahan, tetap tanyakan terlebih dahulu.

### Tahap A — Pemeriksaan tanpa perubahan

AI boleh membaca file, memeriksa struktur, menelusuri kode, dan menjalankan pemeriksaan yang aman serta tidak mengubah project.

AI tidak boleh melakukan perubahan file pada tahap ini.

### Tahap B — Ajukan rencana

Sebelum perubahan, jelaskan:

- **Tujuan:** masalah yang akan diselesaikan.
- **Acuan:** bagian SRS, README, atau instruksi pemilik yang relevan.
- **File terdampak:** file yang akan dibuat atau diubah.
- **Rencana:** perubahan spesifik pada setiap file.
- **Dampak/risiko:** pengaruh pada fitur lain, database, keamanan, atau data.
- **Pengujian:** cara memverifikasi hasil.
- **Pertanyaan:** hal yang belum jelas dan membutuhkan keputusan.

Akhiri dengan pertanyaan persetujuan yang jelas:

> Apakah Anda menyetujui rencana perubahan ini? Saya akan menunggu persetujuan Anda sebelum mengubah file.

### Tahap C — Tunggu jawaban

- Jangan mengedit file sebelum persetujuan diberikan.
- Jangan menganggap diam, persetujuan pada tugas sebelumnya, atau permintaan umum sebagai persetujuan untuk semua perubahan.
- Persetujuan hanya berlaku untuk ruang lingkup yang dijelaskan.
- Jika ditemukan kebutuhan file tambahan atau perubahan di luar rencana, berhenti dan minta persetujuan baru.
- Jika pemilik project menolak, jangan melakukan perubahan.

### Tahap D — Kerjakan sesuai persetujuan

- Ubah hanya file dan bagian yang disetujui.
- Hindari perubahan yang tidak berhubungan.
- Jangan melakukan refactor tambahan hanya karena AI menganggapnya lebih baik.
- Jangan mengubah fitur lain, format data, atau aturan bisnis di luar ruang lingkup.
- Jika rencana ternyata tidak cukup atau ada risiko baru, berhenti dan konsultasikan.

### Tahap E — Laporkan hasil

Setelah pekerjaan selesai, laporkan:

- File yang benar-benar dibuat atau diubah.
- Ringkasan perubahan.
- Requirement SRS yang dipenuhi.
- Pengujian yang dijalankan dan hasil aktualnya.
- Pengujian yang belum dijalankan atau gagal.
- Hal yang masih perlu keputusan pemilik project.

Jangan mengklaim berhasil jika belum diverifikasi.

## 3. Perubahan yang Memerlukan Konfirmasi Khusus

Minta persetujuan eksplisit sebelum melakukan hal-hal berikut, meskipun perubahan tersebut tampak kecil:

- Mengubah skema database, tabel, kolom, relasi, constraint, atau indeks.
- Menjalankan migrasi yang mengubah database yang sudah berisi data.
- Mengubah atau menghapus file migrasi yang sudah pernah diterapkan.
- Menghapus, memindahkan, mengganti nama, atau menimpa file.
- Menjalankan reset database, `DROP`, `TRUNCATE`, penghapusan massal, atau perintah destruktif lain.
- Mengubah autentikasi, otorisasi, role, session, CSRF, atau kebijakan keamanan.
- Mengubah aturan bisnis sewa, tagihan, pembayaran, pemasukan, pengeluaran, dan pembatalan.
- Menambah fitur, endpoint, tabel, kolom, dependency, atau integrasi di luar rencana yang disetujui.
- Menginstal, menghapus, atau memperbarui package.
- Mengubah konfigurasi Supabase, database, environment, server, atau deployment.
- Mengubah struktur folder atau arsitektur.
- Mengubah data produksi atau menjalankan script yang dapat memengaruhi data nyata.

Jangan membaca, menampilkan, atau menyalin nilai rahasia dari `.env` ke jawaban. Periksa keberadaan nama variabel yang diperlukan tanpa membocorkan nilainya.

## 4. Teknologi dan Arsitektur yang Harus Dipertahankan

Project menggunakan:

- Node.js.
- Express.js.
- PostgreSQL melalui Supabase.
- EJS sebagai template engine.
- Bootstrap sesuai implementasi UI project.
- GSAP, Lenis, dan Motion untuk animasi halaman publik sesuai kebutuhan yang sudah ada.
- Jest untuk pengujian.
- node-cron untuk tugas terjadwal sesuai implementasi yang disetujui.

Jangan mengganti teknologi tersebut tanpa persetujuan pemilik project. Supabase digunakan sebagai layanan PostgreSQL; jangan menganggapnya sebagai alasan untuk mengganti database atau menambahkan layanan lain.

### Arsitektur kode

Ikuti alur:

`route` → `validator` → `controller` → `service` → `repository` → database.

Ketentuan:

- Route hanya memetakan URL.
- Validator menangani validasi input.
- Controller menangani request dan response; jangan menaruh aturan bisnis utama di controller.
- Service menangani aturan bisnis.
- Repository menjadi satu-satunya tempat query SQL.
- Gunakan SQL berparameter (`$1`, `$2`, dan seterusnya).
- Gunakan `withTransaction` untuk beberapa perubahan yang harus berhasil atau gagal bersama.
- Gunakan konstanta dari `src/constants` untuk status, peran, dan kategori.
- Gunakan `asyncHandler` dan penanganan error terpusat sesuai pola project.
- Tampilan menggunakan EJS di folder `views/`.
- Jangan memindahkan query SQL ke controller, route, atau view.
- Jangan mengganti arsitektur menjadi MVC lain, ORM baru, microservices, atau framework lain tanpa persetujuan.

### Struktur folder

Gunakan struktur aktual project. README memberikan gambaran folder yang digunakan, tetapi bukan izin untuk membuat ulang seluruh struktur atau mengisi folder yang belum ada.

## 5. Migrasi dan Database

- File migrasi menggunakan urutan bernomor di `migrations/`.
- **Jangan mengubah file migrasi yang sudah pernah dipakai.** Buat file migrasi baru untuk perubahan skema.
- Sebelum membuat migrasi, periksa migrasi yang ada dan skema terkait.
- Jelaskan dampak migrasi dan minta persetujuan sebelum menjalankannya.
- Gunakan primary key, foreign key, constraint, dan transaksi sesuai rancangan.
- Jangan menghapus data historis untuk memperbaiki transaksi; ikuti mekanisme pembatalan atau koreksi yang disetujui.
- Jangan menjalankan `npm run migrate` pada lingkungan yang tidak diketahui atau database produksi tanpa persetujuan.
- Jangan menjalankan pengujian database kecuali `TEST_DATABASE_URL` menunjuk database khusus uji yang namanya berakhiran `_test`.
- Jika keamanan database uji tidak dapat dipastikan, jangan jalankan pengujian yang dapat mengubah data.

## 6. Keamanan dan Privasi

- Hash password menggunakan mekanisme aman yang ditetapkan project (bcrypt sesuai SRS).
- Jangan menyimpan password dalam teks biasa.
- Gunakan query berparameter untuk mencegah SQL Injection.
- Validasi input di server; validasi frontend tidak cukup.
- Terapkan escaping output untuk mengurangi risiko XSS.
- Pertahankan perlindungan CSRF.
- Periksa hak akses di server untuk setiap route dan resource privat.
- Penghuni hanya boleh mengakses data miliknya sendiri.
- Bukti pembayaran dan foto keluhan disimpan di `uploads/`, di luar `public/`.
- Jangan membuat URL publik langsung ke file privat tanpa pemeriksaan otorisasi.
- Validasi berkas berdasarkan ekstensi, isi/jenis berkas, dan ukuran sesuai SRS.
- Nama file unggahan harus acak dan file tidak boleh dieksekusi sebagai kode.
- Jangan menaruh secret, token, password, atau credential dalam source code, log, dokumentasi, maupun jawaban.
- Jangan menampilkan stack trace atau detail internal kepada pengguna akhir.

## 7. Aturan Bisnis dan Kepatuhan SRS

SRS v1.1 adalah acuan kebutuhan. Jangan menambah, mengurangi, atau mengubah aturan bisnis berdasarkan asumsi AI.

Aturan penting yang perlu dijaga, sesuai SRS:

- Registrasi penghuni harus menunggu konfirmasi Admin sebelum akun dapat menggunakan fitur setelah login.
- Admin dapat membuat akun penghuni sesuai alur yang ditetapkan.
- Satu kamar tidak boleh memiliki lebih dari satu sewa aktif pada waktu yang sama.
- Satu penghuni tidak boleh memiliki lebih dari satu sewa aktif pada waktu yang sama.
- Tagihan bulanan dibuat sesuai periode sewa dan tanggal jatuh tempo masing-masing penghuni.
- Pembuatan tagihan harus mencegah duplikasi, termasuk ketika scheduler dijalankan berulang.
- Tanggal jatuh tempo yang tidak tersedia pada bulan tertentu disesuaikan dengan hari terakhir bulan tersebut sesuai SRS.
- Status tagihan yang disimpan adalah `Belum Dibayar` atau `Sudah Dibayar`.
- Label `Terlambat` dihitung ketika ditampilkan; jangan menyimpannya sebagai status tagihan.
- Pembayaran dilakukan di luar aplikasi dan dicatat Admin setelah diterima.
- Pembayaran valid menghasilkan pemasukan otomatis tepat satu kali.
- Pembatalan pembayaran harus mempertahankan riwayat dan alasan serta memperbarui relasi transaksi sesuai SRS.
- Penghuni tidak boleh membaca data penghuni lain.
- Pengingat WhatsApp menggunakan tautan yang dibuka Admin; jangan menambahkan pengiriman otomatis atau WhatsApp API.
- Halaman publik hanya menampilkan informasi yang memang boleh dilihat pengunjung.

Sebelum mengimplementasikan detail, baca bagian SRS yang relevan. Daftar ini bukan pengganti pembacaan SRS lengkap.

## 8. Keputusan Bisnis yang Sudah Dikonfirmasi Pemilik Proyek

Keputusan berikut sudah dikonfirmasi langsung oleh pemilik proyek. Perlakukan sebagai aturan final dan selaraskan implementasi, pengujian, serta dokumentasi dengannya:

1. **Tagihan pertama:** ditetapkan ketika penghuni memang sudah akan menempati kamar, atau ketika pembayaran penuh sudah dilakukan di awal kesepakatan meskipun penghuni belum menempati kamar. Jangan menunda pencatatan tagihan/pembayaran hanya karena penghuni belum mulai menempati kamar jika pembayaran penuh sudah diterima.
2. **Penonaktifan penghuni:** menonaktifkan penghuni juga menonaktifkan akun login-nya. Penonaktifan hanya boleh dilakukan setelah sewa aktif penghuni tersebut diakhiri.
3. **Perubahan email:** email penghuni boleh diubah, tetapi perubahan harus dikonfirmasi oleh Admin sebelum diterapkan.
4. **Akhir sewa:** mengakhiri sewa tidak menghapus tagihan yang belum dibayar. Riwayat tagihan harus tetap tersimpan.

Jangan mengubah keputusan final ini tanpa persetujuan baru dari pemilik proyek. Jika ditemukan detail teknis atau kasus batas yang belum ditentukan (misalnya bagaimana alur konfirmasi perubahan email oleh Admin ditampilkan), jelaskan ketidakjelasannya dan minta persetujuan sebelum memilih perilaku atau mengimplementasikannya.

Jangan mengarang isi bagian SRS yang tidak tersedia. Jika dokumen menyebut bagian atau keputusan yang tidak ditemukan, laporkan bahwa sumbernya belum tersedia; gunakan keputusan eksplisit pemilik proyek di atas hanya untuk hal yang memang telah dikonfirmasi.

## 9. Dependency dan Perubahan Package

- Periksa `package.json` dan lockfile sebelum menyarankan dependency.
- Jangan memasang package hanya karena AI terbiasa menggunakannya.
- Jelaskan fungsi, alasan, dampak, dan alternatif dependency baru.
- Minta persetujuan sebelum menjalankan `npm install`, menghapus package, atau memperbarui versi.
- Jangan mengganti Jest atau tool yang sudah dipakai tanpa persetujuan.
- Pertahankan dependency animasi GSAP, Lenis, dan Motion sesuai penggunaan yang sudah ada; jangan menghapus atau menggantinya tanpa persetujuan.

## 10. Standar Implementasi dan Pengujian

- Ikuti penamaan file dan fungsi pada README.
- Hindari duplikasi business logic.
- Gunakan konstanta untuk status, role, dan kategori.
- Tambahkan atau perbarui pengujian untuk aturan bisnis yang berubah.
- Uji kasus berhasil, input tidak valid, akses tanpa izin, dan kasus batas yang relevan.
- Jalankan `npm test` jika perubahan dan lingkungan memungkinkan.
- Jalankan `npm run test:db` hanya jika database uji aman dan memenuhi syarat `_test`.
- Jangan mengubah test hanya agar lulus jika perilakunya menjadi bertentangan dengan SRS.
- Laporkan command dan hasil aktual. Bedakan test yang lulus, gagal, dan belum dijalankan.

## 11. Jika Requirement Tidak Jelas atau Bertentangan

Jika SRS, README, kode aktual, dan instruksi pemilik tidak selaras:

1. Jangan memilih salah satunya secara diam-diam.
2. Jelaskan bagian yang bertentangan dan tunjukkan sumbernya.
3. Jelaskan file atau fitur yang terdampak.
4. Ajukan pertanyaan yang paling diperlukan.
5. Tunggu keputusan pemilik project sebelum mengubah implementasi.

Saran pengembangan di luar SRS boleh disampaikan sebagai **SARAN OPSIONAL**, tetapi tidak boleh langsung dibuat menjadi kode.

## 12. Format Rencana Sebelum Mengubah Project

Gunakan format berikut:

### Rencana perubahan
- **Tujuan:**
- **Acuan SRS/dokumentasi:**
- **File yang akan dibuat/diubah:**
- **Rincian perubahan:**
- **Dampak dan risiko:**
- **Pengujian:**
- **Hal yang perlu dikonfirmasi:**

**Persetujuan:** Apakah Anda menyetujui rencana ini? Saya akan menunggu persetujuan sebelum mengubah file.

## 13. Larangan Klaim yang Tidak Terverifikasi

- Jangan menyatakan fitur selesai jika baru berupa tampilan statis atau mock data.
- Jangan mengklaim aplikasi berjalan tanpa menjalankannya.
- Jangan mengklaim test lulus jika belum dijalankan.
- Jangan menyebut keamanan sudah diterapkan hanya karena menu disembunyikan.
- Jangan mengarang isi file, hasil command, kondisi database, atau konfigurasi.
- Jangan mengklaim file tidak ada sebelum memeriksa lokasi yang relevan.
- Jangan menghapus pekerjaan yang sudah ada tanpa persetujuan.

## 14. Prinsip Utama

**Pemilik project menentukan kebutuhan dan menyetujui perubahan. AI membantu menganalisis, merencanakan, mengimplementasikan, dan menguji sesuai persetujuan tersebut.**

Jika ragu, berhenti dan bertanya. Jangan menebak dan jangan melanjutkan perubahan tanpa izin.
