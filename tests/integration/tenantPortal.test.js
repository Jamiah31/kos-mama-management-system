const request = require('supertest');
const bcrypt = require('bcrypt');

jest.mock('../../src/repositories/userRepository');
jest.mock('../../src/repositories/tenantRepository');
jest.mock('../../src/repositories/rentalRepository');
jest.mock('../../src/repositories/billRepository');
jest.mock('../../src/repositories/paymentRepository');
jest.mock('../../src/repositories/kosProfileRepository');
jest.mock('../../src/repositories/roomRepository');
jest.mock('../../src/repositories/complaintRepository');
jest.mock('../../src/repositories/maintenanceRepository');
jest.mock('../../src/repositories/inventoryRepository');
jest.mock('../../src/repositories/expenseRepository');
jest.mock('../../src/repositories/announcementRepository');

const app = require('../../src/app');
const userRepository = require('../../src/repositories/userRepository');
const tenantRepository = require('../../src/repositories/tenantRepository');
const rentalRepository = require('../../src/repositories/rentalRepository');
const billRepository = require('../../src/repositories/billRepository');
const paymentRepository = require('../../src/repositories/paymentRepository');
const kosProfileRepository = require('../../src/repositories/kosProfileRepository');
const roomRepository = require('../../src/repositories/roomRepository');
const complaintRepository = require('../../src/repositories/complaintRepository');
const maintenanceRepository = require('../../src/repositories/maintenanceRepository');
const inventoryRepository = require('../../src/repositories/inventoryRepository');
const expenseRepository = require('../../src/repositories/expenseRepository');
const announcementRepository = require('../../src/repositories/announcementRepository');

function extractCsrf(html) {
  const match = /name="_csrf" value="([a-f0-9]+)"/.exec(html);
  return match ? match[1] : '';
}

describe('Portal Penghuni & CSRF Multipart', () => {
  let tenantHash;
  let adminHash;

  beforeAll(async () => {
    tenantHash = await bcrypt.hash('rahasia123', 4);
    adminHash = await bcrypt.hash('admin1234', 4);
  });

  beforeEach(() => {
    jest.clearAllMocks();

    tenantRepository.findByUserId.mockResolvedValue({
      id: 10,
      user_id: 2,
      nama: 'Sari',
      email: 'sari@example.com',
      status_akun: 'Aktif',
      kontak: '081234567890',
      alamat_asal: 'Padang',
      nama_wali: 'Ibu Sari',
      kontak_wali: '081299998888',
      hubungan_wali: 'Ibu',
      status: 'Aktif',
    });

    rentalRepository.listByTenant.mockResolvedValue([
      {
        id: 5,
        tanggal_masuk: '2026-10-01',
        tanggal_akhir: null,
        nominal_sewa: '750000.00',
        hari_jatuh_tempo: 10,
        status: 'Aktif',
        kode_kamar: 'K01',
      },
    ]);

    billRepository.listByTenant.mockResolvedValue([
      {
        id: 101,
        rental_id: 5,
        periode_bulan: 11,
        periode_tahun: 2026,
        nominal: '750000.00',
        tanggal_jatuh_tempo: '2026-11-10',
        status: 'Belum Dibayar',
        tenant_id: 10,
        kode_kamar: 'K01',
        penghuni: 'Sari',
        kontak: '081234567890',
        payment_id: null,
        tanggal_pembayaran: null,
      },
      {
        id: 102,
        rental_id: 5,
        periode_bulan: 12,
        periode_tahun: 2026,
        nominal: '750000.00',
        tanggal_jatuh_tempo: '2026-12-18',
        status: 'Belum Dibayar',
        tenant_id: 10,
        kode_kamar: 'K01',
        penghuni: 'Sari',
        kontak: '081234567890',
        payment_id: null,
        tanggal_pembayaran: null,
      },
    ]);

    paymentRepository.listByTenant.mockResolvedValue([
      {
        id: 50,
        bill_id: 100,
        tanggal_pembayaran: '2026-10-10',
        nominal: '750000.00',
        metode: 'Transfer',
        bukti_pembayaran: 'a'.repeat(32) + '.png',
        catatan: 'Lunas Oktober',
        status: 'Valid',
        alasan_pembatalan: null,
        periode_bulan: 10,
        periode_tahun: 2026,
        tenant_id: 10,
        kode_kamar: 'K01',
        penghuni: 'Sari',
      },
    ]);

    kosProfileRepository.get.mockResolvedValue({
      nama_kos: 'Kos Mama',
      kontak_wa: '081200001111',
      nama_bank: 'BCA',
      no_rekening: '1234567890',
      atas_nama_rekening: 'Arina',
    });

    userRepository.countTenantsByStatus.mockResolvedValue(1);
    userRepository.countActiveTenants.mockResolvedValue(1);
    roomRepository.countSummary.mockResolvedValue({ total: 14, terisi: 1, kosong: 13 });
    billRepository.countUnpaid.mockResolvedValue(1);
    billRepository.countOverdue.mockResolvedValue(1);
    billRepository.list.mockResolvedValue([]);
    paymentRepository.list.mockResolvedValue([]);
    paymentRepository.sumValidIncomeByRange.mockResolvedValue('0');
    complaintRepository.countSummary.mockResolvedValue({ total: 0, baru: 0, diproses: 0, selesai: 0 });
    complaintRepository.listByTenant.mockResolvedValue([]);
    maintenanceRepository.countSummary.mockResolvedValue({ total: 0, direncanakan: 0, dikerjakan: 0, selesai: 0 });
    inventoryRepository.countSummary.mockResolvedValue({ total: 0, perlu_perhatian: 0 });
    expenseRepository.sumByRange.mockResolvedValue('0');
    announcementRepository.listPublished.mockResolvedValue([]);
  });

  async function loginAs(user) {
    userRepository.findByEmail.mockResolvedValue(user);
    const agent = request.agent(app);
    const loginPage = await agent.get('/login');
    const csrf = extractCsrf(loginPage.text);
    const res = await agent.post('/login').send({
      _csrf: csrf,
      email: user.email,
      password: user.role === 'admin' ? 'admin1234' : 'rahasia123',
    });
    expect(res.status).toBe(302);
    return agent;
  }

  test('pengguna belum login diarahkan ke /login saat membuka portal penghuni', async () => {
    const res = await request(app).get('/tenant/bills');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/login');
  });

  test('penghuni dapat melihat dashboard, sewa, tagihan (dengan rekening & terlambat), dan riwayat pembayaran', async () => {
    rentalRepository.listByTenant.mockResolvedValue([
      {
        id: 5,
        tanggal_masuk: '2026-10-01',
        tanggal_akhir: null,
        nominal_sewa: '750000.00',
        hari_jatuh_tempo: 10,
        status: 'Aktif',
        kode_kamar: 'K01',
      },
      {
        id: 4,
        tanggal_masuk: '2025-08-01',
        tanggal_akhir: '2026-08-01',
        nominal_sewa: '700000.00',
        hari_jatuh_tempo: 5,
        status: 'Selesai',
        kode_kamar: 'J02',
      },
    ]);
    complaintRepository.listByTenant.mockResolvedValue([
      { id: 7, judul: 'Lampu lorong mati', kategori: 'Lampu/Kabel', tanggal: '2026-12-11', status: 'Diproses' },
      { id: 8, judul: 'Keran bocor', kategori: 'Air', tanggal: '2026-12-09', status: 'Baru' },
      { id: 9, judul: 'Pintu diperbaiki', kategori: 'Lainnya', tanggal: '2026-12-08', status: 'Selesai' },
    ]);
    announcementRepository.listPublished.mockResolvedValue([
      { id: 4, judul: 'Pembersihan area bersama', isi: 'Area dapur dan lorong dibersihkan Sabtu pukul 08.00 sampai 10.00 WIB.', tanggal_publikasi: '2026-12-12' },
    ]);
    const agent = await loginAs({
      id: 2,
      nama: 'Sari',
      email: 'sari@example.com',
      password_hash: tenantHash,
      role: 'penghuni',
      status_akun: 'Aktif',
    });

    const dash = await agent.get('/tenant/dashboard');
    expect(dash.status).toBe(200);
    expect(dash.text).toContain('Halo,');
    expect(dash.text).toContain('Kamar K01');
    expect(dash.text).toContain('Aktif sejak');
    expect(dash.text).toContain('November 2026');
    expect(dash.text).toContain('Keluhan aktif');
    expect(dash.text).toContain('Lampu lorong mati');
    expect(dash.text).toContain('Pembersihan area bersama');
    expect(dash.text).toContain('Ajukan keluhan');
    expect(dash.text).toContain('1234567890');

    const rental = await agent.get('/tenant/rental');
    expect(rental.status).toBe(200);
    expect(rental.text).toContain('Kamar K01');
    expect(rental.text).toContain('Sewa per bulan');
    expect(rental.text).toContain('Tanggal 10 setiap bulan');
    expect(rental.text).toContain('tanpa uang jaminan');
    expect(rental.text).toContain('Ibu Sari');
    expect(rental.text).toContain('J02');
    expect(rental.text).toContain('Selesai');

    const bills = await agent.get('/tenant/bills');
    expect(bills.status).toBe(200);
    expect(bills.text).toContain('Terlambat');
    expect(bills.text).toContain('BCA');
    expect(bills.text).toContain('1234567890');

    const payments = await agent.get('/tenant/payments');
    expect(payments.status).toBe(200);
    expect(payments.text).toContain('/tenant/payments/50/proof');
  });

  test('dashboard penghuni menampilkan keadaan kosong tanpa data sewa atau aktivitas', async () => {
    rentalRepository.listByTenant.mockResolvedValue([]);
    billRepository.listByTenant.mockResolvedValue([]);
    paymentRepository.listByTenant.mockResolvedValue([]);
    complaintRepository.listByTenant.mockResolvedValue([]);
    announcementRepository.listPublished.mockResolvedValue([]);

    const agent = await loginAs({
      id: 2,
      nama: 'Sari',
      email: 'sari@example.com',
      password_hash: tenantHash,
      role: 'penghuni',
      status_akun: 'Aktif',
    });

    const dash = await agent.get('/tenant/dashboard');
    expect(dash.status).toBe(200);
    expect(dash.text).toContain('Belum ada sewa aktif');
    expect(dash.text).toContain('Belum ada tagihan');
    expect(dash.text).toContain('Belum ada pembayaran');
    expect(dash.text).toContain('Tidak ada keluhan yang sedang ditangani');
    expect(dash.text).toContain('Belum ada pengumuman terbaru');
    expect(dash.text).toContain('Ajukan keluhan');

    const rental = await agent.get('/tenant/rental');
    expect(rental.status).toBe(200);
    expect(rental.text).toContain('Belum ada sewa aktif');
    expect(rental.text).toContain('Belum ada riwayat sewa');
  });

  test('penghuni tidak bisa melihat bukti pembayaran milik penghuni lain', async () => {
    paymentRepository.findById.mockResolvedValue({
      id: 99,
      tenant_id: 999,
      bukti_pembayaran: 'b'.repeat(32) + '.png',
    });

    const agent = await loginAs({
      id: 2,
      nama: 'Sari',
      email: 'sari@example.com',
      password_hash: tenantHash,
      role: 'penghuni',
      status_akun: 'Aktif',
    });

    const res = await agent.get('/tenant/payments/99/proof');
    expect(res.status).toBe(404);
  });

  test('admin tidak diizinkan mengakses route penghuni', async () => {
    const agent = await loginAs({
      id: 1,
      nama: 'Admin',
      email: 'admin@example.com',
      password_hash: adminHash,
      role: 'admin',
      status_akun: 'Aktif',
    });

    const res = await agent.get('/tenant/bills');
    expect(res.status).toBe(403);
  });

  test('form pembayaran multipart admin lolos validasi CSRF dengan query _csrf', async () => {
    const agent = await loginAs({
      id: 1,
      nama: 'Admin',
      email: 'admin@example.com',
      password_hash: adminHash,
      role: 'admin',
      status_akun: 'Aktif',
    });

    const billsPage = await agent.get('/admin/bills');
    expect(billsPage.status).toBe(200);
    const csrf = extractCsrf(billsPage.text);

    // Kirim form multipart dengan field tidak valid (tanggal kosong) -> harus redirect validasi, bukan 403 CSRF
    const res = await agent
      .post(`/admin/bills/101/payments?_csrf=${csrf}`)
      .field('metode', 'Transfer');

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/admin/bills?pilih=101');
  });
});
