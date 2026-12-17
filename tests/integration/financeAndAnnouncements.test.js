const request = require('supertest');
const bcrypt = require('bcrypt');

jest.mock('../../src/utils/transaction', () => ({
  withTransaction: jest.fn((work) => work({})),
}));
jest.mock('../../src/repositories/userRepository');
jest.mock('../../src/repositories/tenantRepository');
jest.mock('../../src/repositories/rentalRepository');
jest.mock('../../src/repositories/roomRepository');
jest.mock('../../src/repositories/billRepository');
jest.mock('../../src/repositories/paymentRepository');
jest.mock('../../src/repositories/kosProfileRepository');
jest.mock('../../src/repositories/complaintRepository');
jest.mock('../../src/repositories/maintenanceRepository');
jest.mock('../../src/repositories/inventoryRepository');
jest.mock('../../src/repositories/expenseRepository');
jest.mock('../../src/repositories/announcementRepository');

const app = require('../../src/app');
const userRepository = require('../../src/repositories/userRepository');
const tenantRepository = require('../../src/repositories/tenantRepository');
const rentalRepository = require('../../src/repositories/rentalRepository');
const roomRepository = require('../../src/repositories/roomRepository');
const billRepository = require('../../src/repositories/billRepository');
const paymentRepository = require('../../src/repositories/paymentRepository');
const kosProfileRepository = require('../../src/repositories/kosProfileRepository');
const complaintRepository = require('../../src/repositories/complaintRepository');
const maintenanceRepository = require('../../src/repositories/maintenanceRepository');
const inventoryRepository = require('../../src/repositories/inventoryRepository');
const expenseRepository = require('../../src/repositories/expenseRepository');
const announcementRepository = require('../../src/repositories/announcementRepository');

const extractCsrf = (html) => (/name="_csrf" value="([a-f0-9]+)"/.exec(html) || [])[1] || '';

describe('Modul Keuangan, Pengumuman, dan Kelengkapan Dashboard', () => {
  let adminHash;
  let tenantHash;

  beforeAll(async () => {
    adminHash = await bcrypt.hash('admin1234', 4);
    tenantHash = await bcrypt.hash('rahasia123', 4);
  });

  beforeEach(() => {
    jest.clearAllMocks();
    userRepository.countTenantsByStatus.mockResolvedValue(1);
    userRepository.countActiveTenants.mockResolvedValue(12);
    userRepository.listTenantsByStatus.mockResolvedValue([]);
    roomRepository.countSummary.mockResolvedValue({ total: 14, terisi: 12, kosong: 2 });
    tenantRepository.findByUserId.mockResolvedValue({
      id: 10, user_id: 2, nama: 'Sari', email: 'sari@example.com', status_akun: 'Aktif', status: 'Aktif',
    });
    rentalRepository.listByTenant.mockResolvedValue([]);
    billRepository.countUnpaid.mockResolvedValue(2);
    billRepository.countOverdue.mockResolvedValue(1);
    billRepository.list.mockResolvedValue([]);
    billRepository.listByTenant.mockResolvedValue([]);
    paymentRepository.list.mockResolvedValue([]);
    paymentRepository.listByTenant.mockResolvedValue([]);
    paymentRepository.listValidIncomeByRange.mockResolvedValue([]);
    paymentRepository.sumValidIncomeByRange.mockResolvedValue('1500000');
    expenseRepository.listByRange.mockResolvedValue([]);
    expenseRepository.sumByRange.mockResolvedValue('350000');
    maintenanceRepository.listWithoutExpense.mockResolvedValue([]);
    maintenanceRepository.countSummary.mockResolvedValue({ total: 4, direncanakan: 1, dikerjakan: 2, selesai: 1 });
    complaintRepository.countSummary.mockResolvedValue({ total: 5, baru: 2, diproses: 1, selesai: 2 });
    complaintRepository.listRecent.mockResolvedValue([]);
    complaintRepository.listByTenant.mockResolvedValue([]);
    inventoryRepository.countSummary.mockResolvedValue({ total: 18, perlu_perhatian: 2 });
    announcementRepository.list.mockResolvedValue([]);
    announcementRepository.listPublished.mockResolvedValue([]);
    kosProfileRepository.get.mockResolvedValue({ nama_kos: 'Kos Mama' });
  });

  async function loginAs(role) {
    userRepository.findByEmail.mockResolvedValue({
      id: role === 'admin' ? 1 : 2,
      nama: role === 'admin' ? 'Arina' : 'Sari',
      email: role === 'admin' ? 'admin@example.com' : 'sari@example.com',
      password_hash: role === 'admin' ? adminHash : tenantHash,
      role,
      status_akun: 'Aktif',
    });
    const agent = request.agent(app);
    const loginPage = await agent.get('/login');
    await agent.post('/login').send({
      _csrf: extractCsrf(loginPage.text),
      email: role === 'admin' ? 'admin@example.com' : 'sari@example.com',
      password: role === 'admin' ? 'admin1234' : 'rahasia123',
    });
    return agent;
  }

  test('dashboard Admin dan Penghuni menampilkan ringkasan lengkap tanpa teks placeholder', async () => {
    userRepository.listTenantsByStatus.mockResolvedValue([
      { id: 24, nama: 'Dinda Maharani', email: 'dinda@example.com', created_at: '2026-12-12', kontak: '081234567890' },
    ]);
    billRepository.countUnpaid.mockResolvedValue(5);
    billRepository.countOverdue.mockResolvedValue(1);
    billRepository.list.mockResolvedValue([
      { id: 31, penghuni: 'Nadya Putri', kontak: '081234567890', kode_kamar: 'A-03', nominal: '850000',
        periode_bulan: 12, periode_tahun: 2026, tanggal_jatuh_tempo: '2026-12-05', status: 'Belum Dibayar' },
    ]);
    paymentRepository.list.mockResolvedValue([
      { id: 40, penghuni: 'Rani Amelia', kode_kamar: 'B-01', nominal: '900000', tanggal_pembayaran: '2026-12-12', metode: 'Transfer' },
    ]);
    complaintRepository.listByTenant.mockResolvedValue([
      { id: 3, judul: 'Lampu redup', kategori: 'Lampu/Kabel', tanggal: '2026-12-10', status: 'Diproses' },
    ]);
    complaintRepository.listRecent.mockResolvedValue([
      { id: 3, judul: 'Lampu lorong mati', penghuni: 'Sari', tanggal: '2026-12-12', created_at: '2026-12-12T10:00:00Z' },
    ]);
    announcementRepository.listPublished.mockResolvedValue([
      { id: 7, judul: 'Jadwal Kuras Toren', isi: 'Hari Minggu pagi.', tanggal_publikasi: '2026-12-12' },
    ]);

    const admin = await loginAs('admin');
    const adminDash = await admin.get('/admin/dashboard');
    expect(adminDash.status).toBe(200);
    expect(adminDash.text).toContain('Tagihan lewat jatuh tempo');
    expect(adminDash.text).toContain('Keuangan bulan ini');
    expect(adminDash.text).toContain('maintenance berjalan');
    expect(adminDash.text).toContain('inventaris perlu perhatian');
    expect(adminDash.text).toContain('Rp1.150.000');
    expect(adminDash.text).toContain('Ingatkan');
    expect(adminDash.text).toContain('wa.me');
    expect(adminDash.text).toContain('Dinda Maharani');
    expect(adminDash.text).toContain('Rani Amelia');
    expect(adminDash.text).toContain('Jadwal Kuras Toren');
    expect(adminDash.text).not.toContain('menyusul pada tahap berikutnya');

    const tenant = await loginAs('penghuni');
    const tenantDash = await tenant.get('/tenant/dashboard');
    expect(tenantDash.status).toBe(200);
    expect(tenantDash.text).toContain('Lampu redup');
    expect(tenantDash.text).toContain('Jadwal Kuras Toren');
    expect(tenantDash.text).not.toContain('pembaruan berikutnya');
  });

  test('Admin dapat melihat laporan keuangan, rekap tagihan cetak, dan mencatat pengeluaran', async () => {
    paymentRepository.listValidIncomeByRange.mockResolvedValue([
      { id: 1, tanggal: '2026-12-05', kategori: 'Pemasukan Sewa', keterangan: 'Sewa K01', metode: 'Transfer', nominal: '850000' },
    ]);
    expenseRepository.listByRange.mockResolvedValue([
      { id: 2, tanggal: '2026-12-08', kategori: 'Air PAM', keterangan: 'Tagihan PAM', nominal: '150000' },
    ]);
    billRepository.list.mockResolvedValue([
      { id: 10, periode_bulan: 12, periode_tahun: 2026, nominal: '850000', tanggal_jatuh_tempo: '2026-12-10', status: 'Sudah Dibayar', penghuni: 'Sari', kode_kamar: 'K01', kontak: '0812' },
    ]);

    const admin = await loginAs('admin');
    const page = await admin.get('/admin/finance?dari=2026-12-01&sampai=2026-12-31&periode=2026-12');
    expect(page.status).toBe(200);
    expect(page.text).toContain('Rp850.000');
    expect(page.text).toContain('Rp150.000');
    expect(page.text).toContain('Rp700.000');
    expect(page.text).toContain('/js/print.js');

    const csrf = extractCsrf(page.text);
    expenseRepository.create.mockResolvedValue({ id: 20 });
    const postOk = await admin.post('/admin/finance/expenses').type('form').send({
      _csrf: csrf,
      tanggal: '2026-12-12',
      kategori: 'Listrik',
      nominal: '250000',
      keterangan: 'Token listrik utama',
    });
    expect(postOk.status).toBe(302);
    expect(expenseRepository.create).toHaveBeenCalledWith({
      tanggal: '2026-12-12',
      kategori: 'Listrik',
      nominal: 250000,
      keterangan: 'Token listrik utama',
      maintenanceId: null,
      adminId: 1,
    });

    const postBad = await admin.post('/admin/finance/expenses').type('form').send({
      _csrf: csrf,
      tanggal: '2026-12-12',
      kategori: 'Listrik',
      nominal: '-5000',
    });
    expect(postBad.status).toBe(400);

    const billsPage = await admin.get('/admin/bills');
    expect(billsPage.status).toBe(200);
    expect(billsPage.text).toContain('Cetak rekap');
    expect(billsPage.text).toContain('Sudah dibayar');
  });

  test('Admin mengelola pengumuman dan Penghuni hanya membaca pengumuman terpublikasi', async () => {
    const admin = await loginAs('admin');
    const page = await admin.get('/admin/announcements');
    expect(page.status).toBe(200);
    const csrf = extractCsrf(page.text);

    announcementRepository.create.mockResolvedValue({ id: 5 });
    const created = await admin.post('/admin/announcements').type('form').send({
      _csrf: csrf,
      judul: 'Pembersihan Koridor',
      isi: 'Dilakukan setiap Sabtu pagi.',
      status: 'Dipublikasikan',
      tanggal_publikasi: '2026-12-13',
    });
    expect(created.status).toBe(302);

    announcementRepository.update.mockResolvedValue(true);
    const updated = await admin.post('/admin/announcements/5').type('form').send({
      _csrf: csrf,
      judul: 'Pembersihan Koridor (Revisi)',
      isi: 'Dilakukan pukul 08.00 WIB.',
      status: 'Dipublikasikan',
      tanggal_publikasi: '2026-12-13',
    });
    expect(updated.status).toBe(302);

    announcementRepository.remove.mockResolvedValue(true);
    const removed = await admin.post('/admin/announcements/5/delete').type('form').send({ _csrf: csrf });
    expect(removed.status).toBe(302);

    const tenant = await loginAs('penghuni');
    expect((await tenant.get('/admin/finance')).status).toBe(403);
    expect((await tenant.get('/admin/announcements')).status).toBe(403);

    announcementRepository.listPublished.mockResolvedValue([
      { id: 5, judul: 'Pembersihan Koridor', isi: 'Dilakukan setiap Sabtu pagi.', tanggal_publikasi: '2026-12-13', status: 'Dipublikasikan' },
    ]);
    const tenantPage = await tenant.get('/tenant/announcements');
    expect(tenantPage.status).toBe(200);
    expect(tenantPage.text).toContain('Pembersihan Koridor');
    expect(announcementRepository.listPublished).toHaveBeenCalledTimes(1);
  });
});
