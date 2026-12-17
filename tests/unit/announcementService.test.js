jest.mock('../../src/repositories/announcementRepository');

const announcementService = require('../../src/services/announcementService');
const announcementRepository = require('../../src/repositories/announcementRepository');
const { AppError, NotFoundError } = require('../../src/utils/errors');

describe('announcementService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('pengumuman Dipublikasikan mengisi tanggal publikasi bawaan jika kosong, Draf tetap null', async () => {
    const now = new Date('2026-12-13T05:00:00Z');
    announcementRepository.create.mockResolvedValue({ id: 1 });

    await announcementService.create(
      { judul: 'Info Air', isi: 'Toren dibersihkan besok.', status: 'Dipublikasikan', tanggal_publikasi: '' },
      1,
      now
    );
    expect(announcementRepository.create).toHaveBeenCalledWith({
      judul: 'Info Air',
      isi: 'Toren dibersihkan besok.',
      tanggalPublikasi: '2026-12-13',
      status: 'Dipublikasikan',
      dibuatOleh: 1,
    });

    await announcementService.create(
      { judul: 'Rencana Kerja', isi: 'Masih draf.', status: 'Draf', tanggal_publikasi: '' },
      1,
      now
    );
    expect(announcementRepository.create).toHaveBeenLastCalledWith({
      judul: 'Rencana Kerja',
      isi: 'Masih draf.',
      tanggalPublikasi: null,
      status: 'Draf',
      dibuatOleh: 1,
    });
  });

  test('menolak status tidak valid dan melempar NotFoundError saat ubah/hapus data tidak ada', async () => {
    await expect(
      announcementService.create({ judul: 'Tes', isi: 'Isi', status: 'Arsip' }, 1)
    ).rejects.toThrow(AppError);

    announcementRepository.update.mockResolvedValue(false);
    await expect(
      announcementService.update(99, { judul: 'Tes', isi: 'Isi', status: 'Draf' })
    ).rejects.toThrow(NotFoundError);

    announcementRepository.remove.mockResolvedValue(false);
    await expect(announcementService.remove(99)).rejects.toThrow(NotFoundError);
  });
});
