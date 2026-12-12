const { pool, resetDatabase, createTenant, createRoom, one } = require('../helpers/db');
const rentalService = require('../../src/services/rentalService');
const tenantService = require('../../src/services/tenantService');
const authService = require('../../src/services/authService');
const roomService = require('../../src/services/roomService');
const accountService = require('../../src/services/accountService');
const bcrypt = require('bcrypt');

beforeEach(resetDatabase);
afterAll(() => pool.end());

const rentalData = (tenantId, roomId, extra = {}) => ({
  tenantId, roomId, tanggalMasuk: '2026-12-10', nominalSewa: '850000', hariJatuhTempo: 18, ...extra,
});

describe('Membuat sewa', () => {
  test('menyimpan sewa, mengubah kamar menjadi Terisi, dan membuat tagihan pertama', async () => {
    const tenant = await createTenant();
    const roomId = await createRoom();

    const rental = await rentalService.createRental(rentalData(tenant.id, roomId));

    expect((await one('SELECT status FROM rooms WHERE id=$1', [roomId])).status).toBe('Terisi');
    const bill = await one('SELECT * FROM bills WHERE rental_id=$1', [rental.id]);
    expect(bill.periode_bulan).toBe(12);
    expect(bill.periode_tahun).toBe(2026);
    expect(bill.tanggal_jatuh_tempo).toBe('2026-12-18');
    expect(bill.status).toBe('Belum Dibayar');
    expect(Number(bill.nominal)).toBe(850000);
  });

  test('jatuh tempo tagihan pertama = tanggal masuk jika tanggal jatuh tempo sudah lewat', async () => {
    const tenant = await createTenant();
    const roomId = await createRoom();
    const rental = await rentalService.createRental(rentalData(tenant.id, roomId, { tanggalMasuk: '2026-12-20' }));
    expect((await one('SELECT tanggal_jatuh_tempo FROM bills WHERE rental_id=$1', [rental.id])).tanggal_jatuh_tempo).toBe('2026-12-20');
  });

  test('tanggal 31 pada bulan Februari memakai hari terakhir bulan', async () => {
    const tenant = await createTenant();
    const roomId = await createRoom();
    const rental = await rentalService.createRental(rentalData(tenant.id, roomId, { tanggalMasuk: '2027-02-01', hariJatuhTempo: 31 }));
    expect((await one('SELECT tanggal_jatuh_tempo FROM bills WHERE rental_id=$1', [rental.id])).tanggal_jatuh_tempo).toBe('2027-02-28');
  });

  test('kamar yang sudah terisi ditolak dan tidak ada data setengah tersimpan', async () => {
    const a = await createTenant();
    const b = await createTenant();
    const roomId = await createRoom();
    await rentalService.createRental(rentalData(a.id, roomId));

    await expect(rentalService.createRental(rentalData(b.id, roomId))).rejects.toThrow('Kamar tidak tersedia');
    expect((await one('SELECT COUNT(*)::int n FROM rental_records')).n).toBe(1);
    expect((await one('SELECT COUNT(*)::int n FROM bills')).n).toBe(1);
  });

  test('penghuni yang sudah punya sewa aktif ditolak, kamar kedua tetap Kosong', async () => {
    const tenant = await createTenant();
    const room1 = await createRoom('A-01');
    const room2 = await createRoom('A-02');
    await rentalService.createRental(rentalData(tenant.id, room1));

    await expect(rentalService.createRental(rentalData(tenant.id, room2))).rejects.toThrow('sudah memiliki sewa aktif');
    expect((await one('SELECT status FROM rooms WHERE id=$1', [room2])).status).toBe('Kosong');
  });

  test('kegagalan di tengah transaksi membatalkan semuanya (rollback)', async () => {
    const tenant = await createTenant();
    const roomId = await createRoom();
    // nominal negatif melanggar CHECK di database
    await expect(rentalService.createRental(rentalData(tenant.id, roomId, { nominalSewa: '-1' }))).rejects.toThrow();
    expect((await one('SELECT status FROM rooms WHERE id=$1', [roomId])).status).toBe('Kosong');
    expect((await one('SELECT COUNT(*)::int n FROM rental_records')).n).toBe(0);
  });

  test('akun yang belum aktif tidak bisa disewakan', async () => {
    const tenant = await createTenant({ status: 'Menunggu Konfirmasi' });
    const roomId = await createRoom();
    await expect(rentalService.createRental(rentalData(tenant.id, roomId))).rejects.toThrow('belum aktif');
  });

  test('dua permintaan bersamaan untuk kamar yang sama: hanya satu berhasil', async () => {
    const a = await createTenant();
    const b = await createTenant();
    const roomId = await createRoom();
    const results = await Promise.allSettled([
      rentalService.createRental(rentalData(a.id, roomId)),
      rentalService.createRental(rentalData(b.id, roomId)),
    ]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect((await one('SELECT COUNT(*)::int n FROM rental_records')).n).toBe(1);
  });
});

describe('Mengakhiri sewa', () => {
  test('sewa menjadi Selesai dan kamar kembali Kosong; tagihan tetap ada', async () => {
    const tenant = await createTenant();
    const roomId = await createRoom();
    const rental = await rentalService.createRental(rentalData(tenant.id, roomId));

    await rentalService.endRental(rental.id, '2027-01-31');

    const row = await one('SELECT status, tanggal_akhir FROM rental_records WHERE id=$1', [rental.id]);
    expect(row.status).toBe('Selesai');
    expect(row.tanggal_akhir).toBe('2027-01-31');
    expect((await one('SELECT status FROM rooms WHERE id=$1', [roomId])).status).toBe('Kosong');
    expect((await one('SELECT COUNT(*)::int n FROM bills')).n).toBe(1);
  });

  test('tidak bisa diakhiri dua kali atau sebelum tanggal masuk', async () => {
    const tenant = await createTenant();
    const roomId = await createRoom();
    const rental = await rentalService.createRental(rentalData(tenant.id, roomId));

    await expect(rentalService.endRental(rental.id, '2026-12-01')).rejects.toThrow('sebelum tanggal masuk');
    await rentalService.endRental(rental.id, '2026-12-31');
    await expect(rentalService.endRental(rental.id, '2026-12-31')).rejects.toThrow('sudah berakhir');
  });

  test('setelah diakhiri, kamar dan penghuni bisa disewakan lagi', async () => {
    const tenant = await createTenant();
    const roomId = await createRoom();
    const first = await rentalService.createRental(rentalData(tenant.id, roomId));
    await rentalService.endRental(first.id, '2026-12-31');
    const second = await rentalService.createRental(rentalData(tenant.id, roomId, { tanggalMasuk: '2027-01-05' }));
    expect(second.id).not.toBe(first.id);
  });
});

describe('Penghuni', () => {
  test('tidak bisa dinonaktifkan saat masih punya sewa aktif', async () => {
    const tenant = await createTenant();
    const roomId = await createRoom();
    await rentalService.createRental(rentalData(tenant.id, roomId));
    await expect(tenantService.deactivate(tenant.id)).rejects.toThrow('masih memiliki sewa aktif');
  });

  test('dinonaktifkan: status data dan akun berubah, login ditolak; bisa diaktifkan lagi', async () => {
    const hash = await bcrypt.hash('PasswordUji1', 4);
    const tenant = await createTenant({ passwordHash: hash });

    await tenantService.deactivate(tenant.id);
    expect((await one('SELECT status FROM tenants WHERE id=$1', [tenant.id])).status).toBe('Nonaktif');
    await expect(authService.login(tenant.email, 'PasswordUji1')).rejects.toThrow('tidak aktif');

    await tenantService.activate(tenant.id);
    await expect(authService.login(tenant.email, 'PasswordUji1')).resolves.toMatchObject({ role: 'penghuni' });
  });

  test('ubah data memperbarui nama dan data wali', async () => {
    const tenant = await createTenant();
    await tenantService.updateProfile(tenant.id, {
      nama: 'Nama Baru', kontak: '0899999999', alamat_asal: 'Bukittinggi',
      nama_wali: 'Ibu Ratna', kontak_wali: '0811111111', hubungan_wali: 'Ibu',
    });
    await tenantService.updateProfile(tenant.id, {
      nama: 'Nama Baru', email: tenant.email, kontak: '0899999999', alamat_asal: 'Bukittinggi',
      nama_wali: 'Ibu Ratna', kontak_wali: '0811111111', hubungan_wali: 'Ibu',
    });
    const { tenant: detail } = await tenantService.getDetail(tenant.id);
    expect(detail).toMatchObject({ nama: 'Nama Baru', nama_wali: 'Ibu Ratna', hubungan_wali: 'Ibu', alamat_asal: 'Bukittinggi' });
  });

    test('Admin dapat mengubah email: huruf kecil, harus unik, dan login memakai email baru', async () => {
    const hash = await bcrypt.hash('PasswordUji1', 4);
    const a = await createTenant({ passwordHash: hash });
    const b = await createTenant();
    const base = { nama: 'Nama', kontak: '0812345678' };

    await tenantService.updateProfile(a.id, { ...base, email: 'Baru.Email@Kos.COM' });
    expect((await tenantService.getDetail(a.id)).tenant.email).toBe('baru.email@kos.com');
    await expect(authService.login('baru.email@kos.com', 'PasswordUji1')).resolves.toMatchObject({ role: 'penghuni' });
    await expect(authService.login(a.email, 'PasswordUji1')).rejects.toThrow();

    await expect(tenantService.updateProfile(b.id, { ...base, email: 'baru.email@kos.com' }))
      .rejects.toMatchObject({ status: 409, message: 'Email sudah dipakai akun lain.' });
  });

  test('pencarian berdasarkan nama, nomor HP, dan kode kamar; pendaftar belum disetujui tidak muncul', async () => {
    const a = await createTenant({ nama: 'Nadya Putri', kontak: '0812000111' });
    await createTenant({ nama: 'Rani Amelia', kontak: '0813000222' });
    await createTenant({ nama: 'Calon Baru', status: 'Menunggu Konfirmasi' });
    const roomId = await createRoom('A-03');
    await rentalService.createRental(rentalData(a.id, roomId));

    expect(await tenantService.search('')).toHaveLength(2);
    expect((await tenantService.search('nadya'))[0].nama).toBe('Nadya Putri');
    expect((await tenantService.search('0813'))[0].nama).toBe('Rani Amelia');
    expect((await tenantService.search('a-03'))[0].kode_kamar).toBe('A-03');
    expect(await tenantService.search('100%')).toHaveLength(0);
  });
});

describe('Kamar dan akun', () => {
  test('kamar terisi tidak bisa dinonaktifkan, kamar kosong bisa', async () => {
    const tenant = await createTenant();
    const occupied = await createRoom('A-01');
    const vacant = await createRoom('A-02');
    await rentalService.createRental(rentalData(tenant.id, occupied));

    await expect(roomService.deactivate(occupied)).rejects.toThrow('sedang terisi');
    await roomService.deactivate(vacant);
    expect((await one('SELECT status FROM rooms WHERE id=$1', [vacant])).status).toBe('Nonaktif');
    await roomService.activate(vacant);
  });

  test('kode kamar ganda ditolak', async () => {
    await roomService.create({ kode_kamar: 'a-09', harga_sewa: '800000' });
    await expect(roomService.create({ kode_kamar: 'A-09', harga_sewa: '900000' })).rejects.toThrow('sudah dipakai');
  });

  test('registrasi menyimpan akun dan penghuni bersamaan, email ganda ditolak', async () => {
    await authService.register({ nama: 'Calon', email: 'Calon@Kos.com', kontak: '0812345678', password: 'PasswordUji1' });
    const row = await one("SELECT u.status_akun, t.id FROM users u JOIN tenants t ON t.user_id=u.id WHERE u.email='calon@kos.com'");
    expect(row.status_akun).toBe('Menunggu Konfirmasi');
    await expect(authService.register({ nama: 'X', email: 'calon@kos.com', kontak: '0812345678', password: 'PasswordUji1' }))
      .rejects.toThrow('Email sudah terdaftar');
  });

  test('persetujuan akun hanya berlaku sekali', async () => {
    await authService.register({ nama: 'Calon', email: 'calon@kos.com', kontak: '0812345678', password: 'PasswordUji1' });
    const { id } = await one("SELECT id FROM users WHERE email='calon@kos.com'");
    await accountService.approve(id);
    await expect(accountService.approve(id)).rejects.toThrow('sudah diproses');
    await expect(authService.login('calon@kos.com', 'PasswordUji1')).resolves.toBeTruthy();
  });
});
