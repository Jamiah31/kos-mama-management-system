const request = require('supertest');
const bcrypt = require('bcrypt');

jest.mock('../../src/utils/transaction', () => ({
  withTransaction: jest.fn((work) => work({})),
}));
jest.mock('../../src/repositories/userRepository');
jest.mock('../../src/repositories/tenantRepository');
jest.mock('../../src/repositories/rentalRepository');
jest.mock('../../src/repositories/roomRepository');
jest.mock('../../src/repositories/complaintRepository');
jest.mock('../../src/repositories/inventoryRepository');
jest.mock('../../src/repositories/maintenanceRepository');
jest.mock('../../src/repositories/expenseRepository');

const app = require('../../src/app');
const userRepository = require('../../src/repositories/userRepository');
const tenantRepository = require('../../src/repositories/tenantRepository');
const rentalRepository = require('../../src/repositories/rentalRepository');
const roomRepository = require('../../src/repositories/roomRepository');
const complaintRepository = require('../../src/repositories/complaintRepository');
const inventoryRepository = require('../../src/repositories/inventoryRepository');
const maintenanceRepository = require('../../src/repositories/maintenanceRepository');
const expenseRepository = require('../../src/repositories/expenseRepository');

const extractCsrf = (html) => (/name="_csrf" value="([a-f0-9]+)"/.exec(html) || [])[1] || '';

describe('Modul Keluhan, Inventaris, dan Maintenance', () => {
  let tenantHash;
  let adminHash;

  beforeAll(async () => {
    tenantHash = await bcrypt.hash('rahasia123', 4);
    adminHash = await bcrypt.hash('admin1234', 4);
  });

  beforeEach(() => {
    jest.clearAllMocks();
    tenantRepository.findByUserId.mockResolvedValue({
      id: 10, user_id: 2, nama: 'Sari', email: 'sari@example.com', status_akun: 'Aktif', status: 'Aktif',
    });
    rentalRepository.listByTenant.mockResolvedValue([
      { id: 5, room_id: 3, kode_kamar: 'K03', status: 'Aktif' },
    ]);
    complaintRepository.listByTenant.mockResolvedValue([]);
    complaintRepository.list.mockResolvedValue([]);
    roomRepository.listWithOccupant.mockResolvedValue([
      { id: 3, kode_kamar: 'K03', harga_sewa: '700000', status: 'Terisi' },
    ]);
    inventoryRepository.list.mockResolvedValue([]);
    maintenanceRepository.list.mockResolvedValue([]);
  });

  async function loginAs(role) {
    userRepository.findByEmail.mockResolvedValue({
      id: role === 'admin' ? 1 : 2,
      nama: role === 'admin' ? 'Admin' : 'Sari',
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

  test('penghuni dapat mengajukan keluhan kamar dan PDF ditolak untuk foto keluhan', async () => {
    const agent = await loginAs('penghuni');
    const page = await agent.get('/tenant/complaints');
    expect(page.status).toBe(200);
    const csrf = extractCsrf(page.text);

    // PDF ditolak karena foto keluhan hanya boleh JPG/PNG (REQ-SRS-034, 035)
    const bad = await agent
      .post(`/tenant/complaints?_csrf=${csrf}`)
      .field('judul', 'Keran bocor')
      .field('kategori', 'Air')
      .field('lokasi_tipe', 'kamar')
      .field('deskripsi', 'Keran kamar mandi menetes terus')
      .attach('foto', Buffer.from('%PDF-1.4 test'), { filename: 'dokumen.pdf', contentType: 'application/pdf' });

    expect(bad.status).toBe(400);
    expect(bad.text).toContain('JPG, PNG');
    expect(complaintRepository.create).not.toHaveBeenCalled();

    complaintRepository.create.mockResolvedValue({ id: 1, status: 'Baru' });
    const ok = await agent
      .post(`/tenant/complaints?_csrf=${csrf}`)
      .field('judul', 'Keran bocor')
      .field('kategori', 'Air')
      .field('lokasi_tipe', 'kamar')
      .field('deskripsi', 'Keran kamar mandi menetes terus');

    expect(ok.status).toBe(302);
    expect(complaintRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        tenantId: 10,
        roomId: 3,
        judul: 'Keran bocor',
        kategori: 'Air',
      })
    );
  });

  test('penghuni tidak dapat melihat foto keluhan penghuni lain (404)', async () => {
    complaintRepository.findById.mockResolvedValue({
      id: 77,
      tenant_id: 999,
      foto: 'a'.repeat(32) + '.jpg',
    });

    const agent = await loginAs('penghuni');
    const res = await agent.get('/tenant/complaints/77/photo');
    expect(res.status).toBe(404);
  });

  test('admin dapat memperbarui status keluhan, menambah inventaris, dan menyelesaikan maintenance berbiaya', async () => {
    const agent = await loginAs('admin');

    const compPage = await agent.get('/admin/complaints');
    expect(compPage.status).toBe(200);
    const csrfComp = extractCsrf(compPage.text);

    complaintRepository.updateStatus.mockResolvedValue(true);
    const updateComp = await agent.post('/admin/complaints/1').type('form').send({
      _csrf: csrfComp,
      status: 'Diproses',
      catatan_tindak_lanjut: 'Sedang dicek tukang',
    });
    expect(updateComp.status).toBe(302);
    expect(complaintRepository.updateStatus).toHaveBeenCalledWith(1, {
      status: 'Diproses',
      catatan: 'Sedang dicek tukang',
    });

    inventoryRepository.findById.mockResolvedValue({ id: 2, nama_item: 'Pompa Air' });
    maintenanceRepository.listByInventory.mockResolvedValue([
      { id: 9, judul: 'Servis pompa', tanggal_lapor: '2026-12-01', biaya: '100000', status: 'Selesai' },
    ]);
    const invPage = await agent.get('/admin/inventory?riwayat=2');
    expect(invPage.status).toBe(200);
    expect(invPage.text).toContain('Riwayat perbaikan: Pompa Air');
    expect(invPage.text).toContain('Servis pompa');

    const maintPage = await agent.get('/admin/maintenance');
    const csrfMaint = extractCsrf(maintPage.text);
    maintenanceRepository.create.mockResolvedValue({
      id: 12,
      judul: 'Ganti keran K03',
      tanggal_lapor: '2026-12-12',
      tanggal_selesai: '2026-12-12',
      biaya: '85000',
      status: 'Selesai',
    });

    const createMaint = await agent.post('/admin/maintenance').type('form').send({
      _csrf: csrfMaint,
      judul: 'Ganti keran K03',
      room_id: '',
      inventory_id: '2',
      tanggal_lapor: '2026-12-12',
      penanggung_jawab: 'Pak Budi',
      biaya: '85000',
      status: 'Selesai',
    });
    expect(createMaint.status).toBe(302);
    expect(expenseRepository.insertFromMaintenance).toHaveBeenCalledWith(
      expect.objectContaining({
        nominal: '85000',
        maintenanceId: 12,
        adminId: 1,
      }),
      expect.any(Object)
    );
  });
});
