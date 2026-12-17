// Menguji alur lengkap lewat HTTP dengan repository palsu (tanpa database).
jest.mock('../../src/repositories/userRepository');
jest.mock('../../src/repositories/roomRepository');
jest.mock('../../src/repositories/tenantRepository');
jest.mock('../../src/repositories/rentalRepository');
jest.mock('../../src/repositories/billRepository');
jest.mock('../../src/repositories/paymentRepository');
jest.mock('../../src/repositories/kosProfileRepository');
jest.mock('../../src/repositories/complaintRepository');
jest.mock('../../src/repositories/maintenanceRepository');
jest.mock('../../src/repositories/inventoryRepository');
jest.mock('../../src/repositories/expenseRepository');
jest.mock('../../src/repositories/announcementRepository');

const bcrypt = require('bcrypt');
const request = require('supertest');
const app = require('../../src/app');
const userRepository = require('../../src/repositories/userRepository');
const roomRepository = require('../../src/repositories/roomRepository');
const tenantRepository = require('../../src/repositories/tenantRepository');
const rentalRepository = require('../../src/repositories/rentalRepository');
const billRepository = require('../../src/repositories/billRepository');
const paymentRepository = require('../../src/repositories/paymentRepository');
const kosProfileRepository = require('../../src/repositories/kosProfileRepository');
const complaintRepository = require('../../src/repositories/complaintRepository');
const maintenanceRepository = require('../../src/repositories/maintenanceRepository');
const inventoryRepository = require('../../src/repositories/inventoryRepository');
const expenseRepository = require('../../src/repositories/expenseRepository');
const announcementRepository = require('../../src/repositories/announcementRepository');

const tokenFrom = (html) => /name="_csrf" value="([0-9a-f]+)"/.exec(html)[1];

async function loginAs(agent, role) {
  const hash = await bcrypt.hash('PasswordUji1', 4);
  userRepository.findByEmail.mockResolvedValue({
    id: 1, nama: 'Pengguna Uji', email: 'uji@kos.com', password_hash: hash, role, status_akun: 'Aktif',
  });
  const page = await agent.get('/login');
  return agent.post('/login').type('form').send({ _csrf: tokenFrom(page.text), email: 'uji@kos.com', password: 'PasswordUji1' });
}

beforeEach(() => {
  jest.resetAllMocks();
  userRepository.countTenantsByStatus.mockResolvedValue(2);
  userRepository.countActiveTenants.mockResolvedValue(13);
  roomRepository.countSummary.mockResolvedValue({ total: 14, terisi: 13, kosong: 1 });
  roomRepository.listWithOccupant.mockResolvedValue([
    { id: 1, kode_kamar: 'A-01', harga_sewa: '850000.00', status: 'Kosong', penghuni: null },
  ]);
  tenantRepository.findByUserId.mockResolvedValue({
    id: 1, user_id: 1, nama: 'Pengguna Uji', email: 'uji@kos.com', status_akun: 'Aktif', kontak: '0812345678', status: 'Aktif',
  });
  rentalRepository.listByTenant.mockResolvedValue([]);
  billRepository.listByTenant.mockResolvedValue([]);
  billRepository.countUnpaid.mockResolvedValue(0);
  billRepository.countOverdue.mockResolvedValue(0);
  billRepository.list.mockResolvedValue([]);
  paymentRepository.list.mockResolvedValue([]);
  paymentRepository.listByTenant.mockResolvedValue([]);
  paymentRepository.sumValidIncomeByRange.mockResolvedValue('0');
  kosProfileRepository.get.mockResolvedValue({ nama_kos: 'Kos Mama' });
  complaintRepository.countSummary.mockResolvedValue({ total: 0, baru: 0, diproses: 0, selesai: 0 });
  complaintRepository.listByTenant.mockResolvedValue([]);
  maintenanceRepository.countSummary.mockResolvedValue({ total: 0, direncanakan: 0, dikerjakan: 0, selesai: 0 });
  inventoryRepository.countSummary.mockResolvedValue({ total: 0, perlu_perhatian: 0 });
  expenseRepository.sumByRange.mockResolvedValue('0');
  announcementRepository.listPublished.mockResolvedValue([]);
});

describe('Alur Admin', () => {
  test('login Admin masuk ke dashboard dan melihat ringkasan', async () => {
    const agent = request.agent(app);
    const res = await loginAs(agent, 'admin');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/admin/dashboard');
    const dash = await agent.get('/admin/dashboard');
    expect(dash.status).toBe(200);
    expect(dash.text).toContain('13');
  });

  test('Admin tidak bisa membuka halaman Penghuni (403)', async () => {
    const agent = request.agent(app);
    await loginAs(agent, 'admin');
    expect((await agent.get('/tenant/dashboard')).status).toBe(403);
  });

  test('Penghuni tidak bisa membuka halaman Admin (403)', async () => {
    const agent = request.agent(app);
    await loginAs(agent, 'penghuni');
    expect((await agent.get('/admin/rooms')).status).toBe(403);
    expect((await agent.get('/tenant/dashboard')).status).toBe(200);
  });

  test('tambah kamar: data valid tersimpan, harga negatif ditolak', async () => {
    const agent = request.agent(app);
    await loginAs(agent, 'admin');
    const page = await agent.get('/admin/rooms');
    const _csrf = tokenFrom(page.text);

    roomRepository.create.mockResolvedValue();
    const ok = await agent.post('/admin/rooms').type('form').send({ _csrf, kode_kamar: 'a-05', harga_sewa: '850000' });
    expect(ok.status).toBe(302);
    expect(roomRepository.create).toHaveBeenCalledWith({ kode: 'A-05', harga: '850000', keterangan: null });

    const bad = await agent.post('/admin/rooms').type('form').send({ _csrf, kode_kamar: 'A-06', harga_sewa: '-5' });
    expect(bad.status).toBe(400);
    expect(bad.text).toContain('Harga sewa harus berupa angka');
  });

  test('kamar terisi tidak bisa dinonaktifkan', async () => {
    const agent = request.agent(app);
    await loginAs(agent, 'admin');
    const _csrf = tokenFrom((await agent.get('/admin/rooms')).text);
    roomRepository.changeStatus.mockResolvedValue(false);
    const res = await agent.post('/admin/rooms/1/deactivate').type('form').send({ _csrf });
    expect(res.status).toBe(302);
    const after = await agent.get('/admin/rooms');
    expect(after.text).toContain('tidak bisa dinonaktifkan');
  });

  test('setujui akun yang sudah diproses menampilkan pesan, bukan error', async () => {
    const agent = request.agent(app);
    await loginAs(agent, 'admin');
    userRepository.listTenantsByStatus.mockResolvedValue([]);
    const _csrf = tokenFrom((await agent.get('/admin/accounts/pending')).text);
    userRepository.updatePendingStatus.mockResolvedValue(false);
    await agent.post('/admin/accounts/5/approve').type('form').send({ _csrf });
    const after = await agent.get('/admin/accounts/pending');
    expect(after.text).toContain('sudah diproses');
  });
});

describe('Alur login dan registrasi', () => {
  test('akun yang menunggu konfirmasi ditolak saat login', async () => {
    const hash = await bcrypt.hash('PasswordUji1', 4);
    userRepository.findByEmail.mockResolvedValue({
      id: 2, nama: 'Baru', email: 'baru@kos.com', password_hash: hash, role: 'penghuni', status_akun: 'Menunggu Konfirmasi',
    });
    const agent = request.agent(app);
    const _csrf = tokenFrom((await agent.get('/login')).text);
    const res = await agent.post('/login').type('form').send({ _csrf, email: 'baru@kos.com', password: 'PasswordUji1' });
    expect(res.status).toBe(403);
    expect(res.text).toContain('menunggu konfirmasi');
  });

  test('kata sandi salah menghasilkan pesan umum', async () => {
    userRepository.findByEmail.mockResolvedValue(null);
    const agent = request.agent(app);
    const _csrf = tokenFrom((await agent.get('/login')).text);
    const res = await agent.post('/login').type('form').send({ _csrf, email: 'x@kos.com', password: 'salah' });
    expect(res.status).toBe(401);
    expect(res.text).toContain('Email atau kata sandi salah');
  });

  test('registrasi valid membuat akun berstatus Menunggu Konfirmasi', async () => {
    userRepository.createTenantAccount.mockResolvedValue(7);
    const agent = request.agent(app);
    const _csrf = tokenFrom((await agent.get('/register')).text);
    const res = await agent.post('/register').type('form').send({
      _csrf, nama: 'Calon Penghuni', email: 'calon@kos.com', kontak: '0812345678',
      password: 'PasswordUji1', konfirmasi_password: 'PasswordUji1',
    });
    expect(res.status).toBe(302);
    expect(userRepository.createTenantAccount).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'Menunggu Konfirmasi', email: 'calon@kos.com' })
    );
  });

  test('logout mengakhiri sesi', async () => {
    const agent = request.agent(app);
    await loginAs(agent, 'admin');
    const _csrf = tokenFrom((await agent.get('/admin/dashboard')).text);
    await agent.post('/logout').type('form').send({ _csrf });
    expect((await agent.get('/admin/dashboard')).status).toBe(302);
  });
});
