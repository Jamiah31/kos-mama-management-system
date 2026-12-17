# Sistem Informasi Manajemen Kos Mama

> Dokumen acuan utama proyek. Kebutuhan fungsional dan aturan bisnis harus mengikuti SRS versi 1.1, kecuali ada perubahan yang secara eksplisit disetujui oleh pemilik proyek.

## 1. Identitas Proyek

| Informasi | Keterangan |
|---|---|
| Nama proyek | Sistem Informasi Manajemen Kos Mama |
| Jenis aplikasi | Aplikasi web responsif |
| Mitra | Kos Mama |
| Pengembang | 1 orang |
| Durasi pengembangan | 1 semester |
| Dokumen kebutuhan | SRS Sistem Informasi Manajemen Kos Mama versi 1.1 |
| Status SRS | Draft untuk ditinjau dan divalidasi bersama mitra/dosen |

## 2. Tujuan Sistem

Sistem ini membantu Admin/Pemilik dan Penghuni Kos Mama mengelola informasi operasional secara terstruktur. Sistem mengurangi ketergantungan pada ingatan dan percakapan WhatsApp serta mendukung pencatatan penghuni, kamar, sewa, tagihan, pembayaran, keluhan, maintenance, inventaris, pengeluaran, laporan keuangan, dan pengumuman.

Sistem bukan sekadar website company profile atau website promosi. Halaman publik hanya satu halaman sederhana untuk informasi kos bagi calon penghuni.

## 3. Teknologi yang Ditetapkan

Teknologi yang ditetapkan dalam SRS:

- **Backend:** Node.js dan Express.js.
- **Database:** PostgreSQL.
- **Frontend:** HTML, CSS, JavaScript, dan Bootstrap.
- **Proses terjadwal:** pustaka scheduler Node.js; `node-cron` disebut sebagai contoh.
- **Unggah berkas:** pustaka Node.js yang sesuai; Multer disebut sebagai contoh.

### Larangan perubahan teknologi

- Jangan mengganti Express.js dengan Laravel atau framework backend lain.
- Jangan mengganti PostgreSQL dengan MySQL, MongoDB, atau database lain.
- Jangan mengganti Bootstrap dengan framework CSS lain tanpa persetujuan.
- Jangan mengubah aplikasi menjadi microservices. SRS menetapkan satu aplikasi dengan arsitektur berlapis sederhana.
- Jangan menambahkan layanan pihak ketiga atau integrasi eksternal tanpa persetujuan.

Pilihan pustaka pendukung yang belum ditentukan secara eksplisit harus diajukan terlebih dahulu sebelum dipasang atau digunakan.

## 4. Peran Pengguna

1. **Admin/Pemilik**
   - Hanya satu akun Admin.
   - Mengonfirmasi atau menolak registrasi penghuni.
   - Mengelola data penghuni, kamar, sewa, tagihan, pembayaran, keluhan, maintenance, inventaris, pengeluaran, laporan, pengumuman, profil kos, dan rekening.
   - Dapat membuat akun penghuni secara langsung.
2. **Penghuni**
   - Dapat mendaftar dan menggunakan fitur operasional setelah akun disetujui Admin.
   - Hanya dapat melihat informasi, tagihan, pembayaran, bukti pembayaran, dan keluhan miliknya sendiri.
   - Dapat mengajukan keluhan dan membaca pengumuman yang dipublikasikan.
3. **Pengunjung**
   - Tidak perlu login.
   - Hanya dapat melihat halaman publik.
   - Tidak boleh melihat data internal, data penghuni, atau informasi pembayaran.

## 5. Ruang Lingkup Fitur

### Fitur utama Admin

- Dashboard Admin.
- Konfirmasi akun penghuni.
- Pengelolaan penghuni dan data wali.
- Pengelolaan kamar dan status keterisian.
- Pengelolaan sewa.
- Pengelolaan tagihan dan rekap tagihan.
- Pencatatan pembayaran dan bukti pembayaran.
- Pembatalan pembayaran dengan alasan.
- Pengingat pembayaran melalui tautan WhatsApp.
- Pengelolaan keluhan dan tindak lanjut.
- Pencatatan maintenance dan riwayat perbaikan.
- Pengelolaan inventaris/fasilitas.
- Pencatatan pengeluaran.
- Laporan keuangan berdasarkan rentang tanggal.
- Pengelolaan pengumuman.
- Pengelolaan profil kos dan rekening pemilik.
- Pencarian data penghuni dan kamar.

### Fitur Penghuni

- Registrasi, login, dan logout.
- Dashboard Penghuni.
- Melihat informasi sewa.
- Melihat tagihan dan informasi rekening pemilik.
- Melihat riwayat serta bukti pembayaran milik sendiri.
- Mengajukan dan memantau keluhan milik sendiri.
- Membaca pengumuman yang dipublikasikan.

### Halaman publik

Satu halaman sederhana yang dapat menampilkan gambaran umum kos, alamat, fasilitas, jumlah kamar kosong, kisaran harga, kontak WhatsApp, dan promosi singkat. Halaman ini tidak boleh menampilkan data internal.

## 6. Aturan Bisnis Wajib

Aturan berikut tidak boleh diubah atau disederhanakan oleh AI tanpa persetujuan pemilik proyek.

### 6.1 Akun dan autentikasi

- Login menggunakan **email dan kata sandi**.
- Akun hasil registrasi penghuni berstatus **Menunggu Konfirmasi**.
- Penghuni baru dapat menggunakan fitur setelah Admin menyetujui akun dan statusnya menjadi Aktif.
- Admin dapat menolak akun; alasan penolakan bersifat opsional.
- Admin juga dapat membuat akun penghuni secara langsung dengan status Aktif.
- Email penghuni boleh diubah, tetapi perubahan hanya boleh diterapkan setelah dikonfirmasi oleh Admin.
- Menonaktifkan data penghuni juga menonaktifkan akun login-nya. Penonaktifan hanya boleh dilakukan setelah sewa aktif penghuni tersebut diakhiri.
- Hak akses harus diperiksa di sisi server, bukan hanya dengan menyembunyikan menu di antarmuka.
- Sistem hanya memiliki satu akun Admin.

### 6.2 Penghuni, kamar, dan sewa

- Data penghuni mencakup data wali sesuai SRS.
- Satu penghuni hanya boleh memiliki satu sewa Aktif pada satu waktu.
- Satu kamar hanya boleh memiliki satu sewa Aktif pada satu waktu.
- Status kamar mengikuti penempatan penghuni melalui sewa Aktif.
- Informasi sewa meliputi penghuni, kamar, tanggal masuk, nominal sewa, dan hari jatuh tempo.
- Sewa dibayar sebulan sekali dan **tidak menggunakan uang jaminan**.
- Sistem tidak membuat atau menandatangani kontrak digital.
- Mengakhiri sewa tidak menghapus tagihan yang belum dibayar; tagihan dan riwayatnya tetap tersimpan.

### 6.3 Tagihan

- Tagihan pertama ditetapkan ketika penghuni memang sudah akan menempati kamar, atau ketika pembayaran penuh sudah dilakukan di awal kesepakatan meskipun penghuni belum menempati kamar. Pencatatan tagihan dan pembayaran harus mengikuti waktu serta kesepakatan tersebut; jangan menunggu penghuni mulai menempati kamar jika pembayaran penuh sudah diterima.
- Tagihan periode berikutnya dibuat oleh proses terjadwal.
- Setiap tagihan terhubung ke satu sewa dan satu periode.
- Kombinasi sewa dan periode harus unik; tagihan ganda dilarang.
- Setiap penghuni dapat memiliki tanggal jatuh tempo berbeda.
- Jika tanggal jatuh tempo 29, 30, atau 31 tidak tersedia pada bulan terkait, gunakan hari terakhir bulan tersebut.
- Status yang disimpan hanya **Belum Dibayar** dan **Sudah Dibayar**.
- Jika tanggal jatuh tempo terlewati, status tetap **Belum Dibayar**. Label **Terlambat** hanya dihitung ketika data ditampilkan dan tidak disimpan sebagai status.
- Status tagihan berubah menjadi Sudah Dibayar setelah Admin mencatat pembayaran yang valid.
- Proses scheduler harus aman dijalankan berulang kali dan tidak menghasilkan tagihan ganda.

### 6.4 Pembayaran dan pemasukan

- Pembayaran dilakukan di luar aplikasi melalui tunai atau transfer.
- Sistem hanya mencatat pembayaran yang benar-benar diterima dan dicatat oleh Admin.
- Sistem tidak memverifikasi transfer secara otomatis.
- Payment gateway dan pembayaran oleh penghuni melalui aplikasi tidak termasuk ruang lingkup.
- Versi pertama hanya mendukung satu pembayaran penuh berstatus Valid untuk satu tagihan. Pembayaran sebagian tidak didukung.
- Bukti pembayaran bersifat lampiran arsip, bukan verifikasi otomatis.
- Setelah pembayaran berhasil dicatat, sistem otomatis membuat satu catatan pemasukan yang merujuk pada pembayaran tersebut.
- Admin tidak boleh diminta mencatat pemasukan sewa yang sama sekali lagi secara manual.
- Tanggal pemasukan sewa mengikuti tanggal pembayaran.
- Pembatalan pembayaran tidak menghapus riwayat. Admin wajib mengisi alasan pembatalan.
- Ketika pembayaran dibatalkan: status pembayaran menjadi Dibatalkan, pemasukan terkait menjadi Dibatalkan, dan tagihan kembali menjadi Belum Dibayar.
- Perubahan pembayaran, pemasukan, dan tagihan harus konsisten dalam satu transaksi database.
- Laporan hanya menghitung pemasukan berstatus Valid.

### 6.5 Keluhan dan maintenance

- Penghuni dapat mengajukan keluhan dengan judul, kategori, lokasi, deskripsi, dan satu foto opsional.
- Kategori keluhan: Air, Listrik, Lampu/Kabel, Wi-Fi, atau Lainnya.
- Lokasi dapat berupa kamar atau area umum.
- Status awal keluhan adalah Baru.
- Admin dapat mengubah status menjadi Baru, Diproses, atau Selesai serta mengisi catatan tindak lanjut.
- Penghuni hanya dapat memantau keluhannya sendiri.
- Maintenance dapat dihubungkan dengan keluhan, inventaris, dan kamar.
- Status maintenance: Direncanakan, Dikerjakan, atau Selesai.
- Catatan maintenance mencakup uraian pekerjaan, tanggal lapor, tanggal selesai, penanggung jawab (teks), biaya jika ada, dan status.

### 6.6 Inventaris, pengeluaran, dan laporan

- Inventaris mencakup nama item, kategori, jumlah, lokasi/kamar, kondisi, tanggal beli dan harga (opsional), serta catatan perubahan/penggantian.
- Kondisi inventaris: Baik, Rusak Ringan, Rusak Berat, atau Perlu Diganti.
- Pengeluaran mencakup tanggal, nominal, kategori, dan keterangan.
- Kategori pengeluaran: Air PAM, Listrik, Wi-Fi, Perbaikan, atau Lainnya.
- Pengeluaran perbaikan dapat dihubungkan ke maintenance. Jika biaya maintenance selesai dicatat sebagai pengeluaran, jangan meminta input pengeluaran yang sama untuk kedua kalinya.
- Laporan keuangan menampilkan pemasukan Valid, pengeluaran, dan saldo bersih untuk rentang tanggal yang dipilih.
- Rekap tagihan dapat ditampilkan dan dicetak melalui fitur cetak browser.

### 6.7 Pengumuman, profil, dan WhatsApp

- Admin dapat membuat, mengubah, dan menghapus pengumuman.
- Penghuni hanya membaca pengumuman yang dipublikasikan.
- Profil kos menjadi sumber data halaman publik.
- Informasi rekening pemilik ditampilkan pada tagihan penghuni.
- Pengingat WhatsApp hanya berupa tautan `wa.me` dengan pesan yang telah diisi dan dibuka oleh Admin.
- Sistem tidak mengirim pesan WhatsApp otomatis dan tidak menggunakan WhatsApp API.

### 6.8 Berkas unggahan

- Bukti pembayaran: JPG, JPEG, PNG, atau PDF; maksimal 2 MB; satu berkas per pembayaran.
- Foto keluhan: JPG, JPEG, atau PNG; maksimal 2 MB; satu foto per keluhan.
- Validasi harus memeriksa ekstensi dan isi/jenis berkas.
- Nama berkas disimpan menggunakan nama acak.
- Berkas tidak boleh dieksekusi sebagai kode.
- Berkas hanya boleh diakses oleh Admin dan penghuni yang berhak.
- Database menyimpan nama/jalur berkas, sedangkan berkas disimpan pada penyimpanan server aplikasi.

## 7. Batasan Ruang Lingkup

Jangan menambahkan hal-hal berikut tanpa persetujuan eksplisit:

- Payment gateway atau pembayaran online.
- Verifikasi mutasi/rekening bank otomatis.
- WhatsApp API atau pengiriman pesan otomatis.
- Aplikasi Android/iOS native terpisah.
- Tanda tangan kontrak digital.
- Penyimpanan berkas pada layanan cloud pihak ketiga.
- Multi-kos, multi-properti, atau multi-cabang.
- Akun Admin tambahan.
- Fitur promosi/website company profile berskala penuh.
- Fitur lain yang tidak tercantum dalam SRS.

## 8. Ketentuan Teknis dan Kualitas

- Gunakan arsitektur satu aplikasi dengan pemisahan logis route, controller, service/business logic, repository/akses database, middleware, dan tampilan.
- Gunakan PostgreSQL relasional, primary key, foreign key, constraint, dan transaksi sesuai kebutuhan.
- Gunakan migrasi database atau mekanisme perubahan skema yang konsisten.
- Gunakan tipe numerik yang sesuai untuk nilai uang; jangan menggunakan floating-point untuk nominal transaksi.
- Password wajib di-hash menggunakan bcrypt, bukan disimpan sebagai teks biasa.
- Gunakan query berparameter untuk mencegah SQL Injection.
- Terapkan validasi dan escaping untuk mencegah XSS serta perlindungan CSRF.
- Rahasia dan kredensial disimpan melalui environment variable, bukan hard-coded.
- Pisahkan konfigurasi development dan production.
- Untuk deployment publik, gunakan HTTPS.
- Jangan tampilkan password, token, kredensial database, stack trace, atau detail internal pada pesan error.
- Backup database dan folder unggahan perlu dilakukan berkala; prosedur pemulihan perlu diuji.
- Target SRS: respons permintaan HTTP sederhana maksimal 2 detik pada kondisi normal; minimal 20 pengguna bersamaan; code coverage minimal 80% untuk logika bisnis utama. Angka tersebut adalah target yang harus diuji, bukan klaim bahwa sistem sudah mencapainya.
- Antarmuka responsif untuk desktop dan ponsel, menggunakan bahasa Indonesia sederhana dan konsisten, dengan aksesibilitas dasar WCAG 2.1 AA.

## 9. Prioritas Pengembangan

- Dahulukan kebutuhan berprioritas **High** pada SRS.
- Kebutuhan **Medium** dikerjakan setelah fungsi inti stabil, sesuai kapasitas proyek satu semester.
- Jangan menghilangkan kebutuhan High atau mengubah prioritas tanpa persetujuan.
- Implementasikan secara bertahap dan uji setiap modul sebelum melanjutkan ke modul yang bergantung padanya.

## 10. Dokumen Acuan dan Penanganan Ketidakjelasan

Urutan acuan:

1. SRS Sistem Informasi Manajemen Kos Mama versi 1.1.
2. Keputusan/perubahan tertulis yang secara eksplisit disetujui pemilik proyek.
3. README.md ini sebagai ringkasan operasional SRS.
4. AGENTS.md sebagai aturan kerja AI coding assistant.

Jika ada perbedaan antara kode yang sudah ada dan SRS, jangan langsung mengubah kode. Jelaskan perbedaannya dan minta keputusan.

Beberapa keputusan operasional telah dikonfirmasi langsung oleh pemilik proyek dan dicatat pada Bagian 6. Keputusan tersebut menjadi acuan implementasi bersama SRS. Jika ditemukan detail baru yang belum dijelaskan oleh SRS maupun README ini, tandai sebagai **PERLU KONFIRMASI** dan tanyakan sebelum mengimplementasikannya.

## 11. Status Implementasi

Status implementasi harus diperbarui berdasarkan kondisi kode yang benar-benar ada. Jangan menyatakan fitur selesai hanya karena sudah direncanakan atau didokumentasikan.

Gunakan status:
- `Belum dimulai`
- `Sedang dikerjakan`
- `Selesai`
- `Perlu konfirmasi`
- `Terhambat`

| Modul | Status | Catatan |
|---|---|---|
| Autentikasi dan hak akses | Selesai | Registrasi, login, logout, konfirmasi/pembuatan akun, CSRF, pembatasan role |
| Data penghuni dan kamar | Selesai | CRUD kamar, data penghuni & wali, pencarian, aktif/nonaktif |
| Sewa dan tagihan | Selesai | Sewa aktif tunggal, tagihan pertama & scheduler, penanda Terlambat, WA link |
| Pembayaran dan pemasukan | Selesai | Pencatatan & pembatalan transaksi tunggal, pemasukan otomatis, bukti unggahan |
| Keluhan dan maintenance | Selesai | Keluhan + foto, tindak lanjut Admin, maintenance & biaya perbaikan otomatis |
| Inventaris dan pengeluaran | Selesai | Inventaris & riwayat perbaikan, pengeluaran operasional terhubung maintenance |
| Laporan dan rekap tagihan | Selesai | Laporan keuangan rentang tanggal & rekap tagihan periode siap cetak browser |
| Pengumuman dan profil kos | Selesai | CRUD pengumuman (Draf/Dipublikasikan), profil kos, rekening, halaman publik |

---

**Penting:** README ini tidak memberi izin kepada AI untuk langsung mengubah project. Aturan persetujuan perubahan terdapat pada `AGENTS.md` dan harus dipatuhi.
