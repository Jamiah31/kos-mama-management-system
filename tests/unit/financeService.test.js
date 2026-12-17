jest.mock('../../src/utils/transaction', () => ({
  withTransaction: jest.fn((work) => work({})),
}));
jest.mock('../../src/repositories/expenseRepository');
jest.mock('../../src/repositories/paymentRepository');
jest.mock('../../src/repositories/maintenanceRepository');
jest.mock('../../src/repositories/billRepository');

const financeService = require('../../src/services/financeService');
const billService = require('../../src/services/billService');
const expenseRepository = require('../../src/repositories/expenseRepository');
const paymentRepository = require('../../src/repositories/paymentRepository');
const maintenanceRepository = require('../../src/repositories/maintenanceRepository');
const billRepository = require('../../src/repositories/billRepository');
const { AppError, NotFoundError } = require('../../src/utils/errors');

describe('financeService & rekap tagihan', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('resolveDateRange memakai bulan berjalan WIB secara bawaan dan menolak tanggal terbalik', () => {
    const now = new Date('2026-12-13T05:00:00Z');
    expect(financeService.resolveDateRange(undefined, undefined, now)).toEqual({
      from: '2026-12-01',
      to: '2026-12-31',
    });

    expect(() => financeService.resolveDateRange('2026-12-20', '2026-12-10', now)).toThrow(AppError);
    expect(() => financeService.resolveDateRange('2026-02-30', '2026-03-01', now)).toThrow(AppError);
  });

  test('getReport menghitung total pemasukan valid, total pengeluaran, saldo bersih, dan rekap tagihan', async () => {
    const now = new Date('2026-12-15T05:00:00Z');
    paymentRepository.listValidIncomeByRange.mockResolvedValue([
      { id: 1, tanggal: '2026-12-05', kategori: 'Pemasukan Sewa', nominal: '850000.00', metode: 'Transfer' },
      { id: 2, tanggal: '2026-12-06', kategori: 'Pemasukan Sewa', nominal: '750000.00', metode: 'Tunai' },
    ]);
    expenseRepository.listByRange.mockResolvedValue([
      { id: 10, tanggal: '2026-12-07', kategori: 'Listrik', nominal: '300000.00', keterangan: 'Token' },
      { id: 11, tanggal: '2026-12-08', kategori: 'Air PAM', nominal: '150000.00', keterangan: 'PAM' },
    ]);
    maintenanceRepository.listWithoutExpense.mockResolvedValue([]);
    billRepository.list.mockResolvedValue([
      { id: 1, periode_bulan: 12, periode_tahun: 2026, nominal: '850000.00', tanggal_jatuh_tempo: '2026-12-10', status: 'Sudah Dibayar' },
      { id: 2, periode_bulan: 12, periode_tahun: 2026, nominal: '750000.00', tanggal_jatuh_tempo: '2026-12-10', status: 'Belum Dibayar' },
      { id: 3, periode_bulan: 12, periode_tahun: 2026, nominal: '700000.00', tanggal_jatuh_tempo: '2026-12-20', status: 'Belum Dibayar' },
    ]);

    const report = await financeService.getReport({ dari: '2026-12-01', sampai: '2026-12-31', periode: '2026-12' }, now);

    expect(report.totalPemasukan).toBe(1600000);
    expect(report.totalPengeluaran).toBe(450000);
    expect(report.saldoBersih).toBe(1150000);
    expect(report.expenseByCategory).toEqual([
      { kategori: 'Air PAM', total: 150000 },
      { kategori: 'Listrik', total: 300000 },
    ]);
    expect(report.billRecap).toMatchObject({
      totalJumlah: 3,
      totalNominal: 2300000,
      sudahDibayarJumlah: 1,
      sudahDibayarNominal: 850000,
      belumDibayarJumlah: 2,
      belumDibayarNominal: 1450000,
      terlambatJumlah: 1,
      terlambatNominal: 750000,
    });
  });

  test('createExpense menolak nominal negatif, kategori salah, dan mencegah duplikasi pengeluaran maintenance', async () => {
    await expect(
      financeService.createExpense({ tanggal: '2026-12-10', kategori: 'Air PAM', nominal: '-1000' }, 1)
    ).rejects.toThrow(AppError);

    await expect(
      financeService.createExpense({ tanggal: '2026-12-10', kategori: 'Tidak Ada', nominal: '50000' }, 1)
    ).rejects.toThrow(AppError);

    maintenanceRepository.findById.mockResolvedValue(null);
    await expect(
      financeService.createExpense({ tanggal: '2026-12-10', kategori: 'Perbaikan', nominal: '50000', maintenance_id: '99' }, 1)
    ).rejects.toThrow(NotFoundError);

    maintenanceRepository.findById.mockResolvedValue({ id: 5, judul: 'Ganti keran' });
    expenseRepository.existsForMaintenance.mockResolvedValue(true);
    await expect(
      financeService.createExpense({ tanggal: '2026-12-10', kategori: 'Perbaikan', nominal: '50000', maintenance_id: '5' }, 1)
    ).rejects.toThrow('sudah memiliki catatan pengeluaran');
    expect(expenseRepository.create).not.toHaveBeenCalled();
  });

  test('summarizeRecap menghitung tagihan terlambat tanpa mengubah status asli', () => {
    const decorated = [
      billService.decorate({ id: 1, periode_bulan: 12, periode_tahun: 2026, nominal: '500000', tanggal_jatuh_tempo: '2026-12-05', status: 'Belum Dibayar' }, new Date('2026-12-10T05:00:00Z')),
      billService.decorate({ id: 2, periode_bulan: 12, periode_tahun: 2026, nominal: '500000', tanggal_jatuh_tempo: '2026-12-05', status: 'Sudah Dibayar' }, new Date('2026-12-10T05:00:00Z')),
    ];
    expect(billService.summarizeRecap(decorated)).toEqual({
      totalJumlah: 2,
      totalNominal: 1000000,
      sudahDibayarJumlah: 1,
      sudahDibayarNominal: 500000,
      belumDibayarJumlah: 1,
      belumDibayarNominal: 500000,
      terlambatJumlah: 1,
      terlambatNominal: 500000,
    });
  });
});
