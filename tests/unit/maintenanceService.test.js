jest.mock('../../src/utils/transaction', () => ({
  withTransaction: jest.fn((work) => work({})),
}));
jest.mock('../../src/repositories/maintenanceRepository');
jest.mock('../../src/repositories/expenseRepository');
jest.mock('../../src/repositories/complaintRepository');
jest.mock('../../src/repositories/inventoryRepository');
jest.mock('../../src/repositories/roomRepository');

const maintenanceService = require('../../src/services/maintenanceService');
const maintenanceRepository = require('../../src/repositories/maintenanceRepository');
const expenseRepository = require('../../src/repositories/expenseRepository');
const complaintRepository = require('../../src/repositories/complaintRepository');
const { AppError, NotFoundError } = require('../../src/utils/errors');

describe('maintenanceService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('maintenance Direncanakan tidak membuat pengeluaran otomatis', async () => {
    maintenanceRepository.create.mockResolvedValue({
      id: 1,
      judul: 'Perbaiki keran',
      tanggal_lapor: '2026-12-12',
      tanggal_selesai: null,
      biaya: null,
      status: 'Direncanakan',
    });

    await maintenanceService.create(
      { judul: 'Perbaiki keran', tanggal_lapor: '2026-12-12', status: 'Direncanakan' },
      1
    );

    expect(maintenanceRepository.create).toHaveBeenCalledTimes(1);
    expect(expenseRepository.insertFromMaintenance).not.toHaveBeenCalled();
  });

  test('maintenance Selesai dengan biaya > 0 otomatis membuat pengeluaran perbaikan', async () => {
    const now = new Date('2026-12-12T05:00:00Z');
    maintenanceRepository.create.mockResolvedValue({
      id: 7,
      judul: 'Ganti saklar kamar',
      tanggal_lapor: '2026-12-10',
      tanggal_selesai: '2026-12-12',
      biaya: '150000',
      status: 'Selesai',
    });

    await maintenanceService.create(
      {
        judul: 'Ganti saklar kamar',
        tanggal_lapor: '2026-12-10',
        biaya: '150000',
        status: 'Selesai',
      },
      99,
      now
    );

    expect(expenseRepository.insertFromMaintenance).toHaveBeenCalledWith(
      {
        tanggal: '2026-12-12',
        nominal: '150000',
        keterangan: 'Perbaikan: Ganti saklar kamar',
        maintenanceId: 7,
        adminId: 99,
      },
      expect.any(Object)
    );
  });

  test('maintenance Selesai dengan biaya 0 tidak mencatat pengeluaran', async () => {
    maintenanceRepository.findByIdForUpdate.mockResolvedValue({ id: 3 });
    maintenanceRepository.update.mockResolvedValue({
      id: 3,
      judul: 'Bersihkan saluran',
      tanggal_lapor: '2026-12-10',
      tanggal_selesai: '2026-12-12',
      biaya: 0,
      status: 'Selesai',
    });

    await maintenanceService.update(
      3,
      { judul: 'Bersihkan saluran', tanggal_lapor: '2026-12-10', biaya: '0', status: 'Selesai' },
      1
    );

    expect(expenseRepository.insertFromMaintenance).not.toHaveBeenCalled();
  });

  test('menolak tanggal selesai sebelum tanggal lapor', async () => {
    await expect(
      maintenanceService.create(
        {
          judul: 'Cek atap',
          tanggal_lapor: '2026-12-12',
          tanggal_selesai: '2026-12-11',
          status: 'Selesai',
        },
        1
      )
    ).rejects.toThrow(AppError);
    expect(maintenanceRepository.create).not.toHaveBeenCalled();
  });

  test('menolak jika complaint_id tidak ditemukan', async () => {
    complaintRepository.findById.mockResolvedValue(null);

    await expect(
      maintenanceService.create(
        {
          judul: 'Perbaiki AC',
          complaint_id: '888',
          tanggal_lapor: '2026-12-12',
          status: 'Direncanakan',
        },
        1
      )
    ).rejects.toThrow(NotFoundError);
  });
});
