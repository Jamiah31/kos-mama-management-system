// Aturan bisnis sewa: membuat sewa (sekaligus tagihan pertama dan status kamar) dan mengakhirinya.
const rentalRepository = require('../repositories/rentalRepository');
const roomRepository = require('../repositories/roomRepository');
const tenantRepository = require('../repositories/tenantRepository');
const billService = require('./billService');
const { ROOM_STATUS, TENANT_STATUS, ACCOUNT_STATUS, RENTAL_STATUS } = require('../constants');
const { AppError, NotFoundError } = require('../utils/errors');
const { isUniqueViolation } = require('../utils/dbErrors');
const { withTransaction } = require('../utils/transaction');
const { todayISO } = require('../utils/dates');

const getDetail = async (id) => {
  const rental = await rentalRepository.findDetail(id);
  if (!rental) throw new NotFoundError('Data sewa tidak ditemukan.');
  return rental;
};

// Data untuk formulir sewa baru: penghuni yang boleh disewakan dan kamar yang kosong.
async function getFormOptions() {
  const [tenants, rooms] = await Promise.all([
    tenantRepository.listAvailableForRental(),
    roomRepository.listVacant(),
  ]);
  return { tenants, rooms };
}

const UNIQUE_MESSAGES = {
  uq_sewa_aktif_per_kamar: 'Kamar ini sudah memiliki sewa aktif.',
  uq_sewa_aktif_per_penghuni: 'Penghuni ini sudah memiliki sewa aktif.',
};

// Semua langkah dalam satu transaksi: jika satu gagal, tidak ada yang tersimpan (REQ-SRS-008, 009, 032, 041).
function createRental(data) {
  return withTransaction(async (client) => {
    const room = await roomRepository.findByIdForUpdate(data.roomId, client);
    if (!room) throw new NotFoundError('Kamar tidak ditemukan.');
    if (room.status !== ROOM_STATUS.VACANT) {
      throw new AppError('Kamar tidak tersedia (sedang terisi atau nonaktif).', 409);
    }

    const tenant = await tenantRepository.findByIdForUpdate(data.tenantId, client);
    if (!tenant) throw new NotFoundError('Penghuni tidak ditemukan.');
    if (tenant.status !== TENANT_STATUS.ACTIVE || tenant.status_akun !== ACCOUNT_STATUS.ACTIVE) {
      throw new AppError('Akun penghuni belum aktif, sewa belum bisa dibuat.', 409);
    }

    let rental;
    try {
      rental = await rentalRepository.insert(data, client);
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new AppError(UNIQUE_MESSAGES[err.constraint] || 'Sewa aktif sudah ada.', 409);
      }
      throw err;
    }

    await roomRepository.changeStatus(room.id, ROOM_STATUS.VACANT, ROOM_STATUS.OCCUPIED, client);
    await billService.createFirstBill(rental, client);
    return rental;
  });
}

// Mengakhiri sewa: sewa menjadi Selesai dan kamar kembali Kosong (REQ-SRS-032).
function endRental(id, tanggalAkhir) {
  return withTransaction(async (client) => {
    const rental = await rentalRepository.findByIdForUpdate(id, client);
    if (!rental) throw new NotFoundError('Data sewa tidak ditemukan.');
    if (rental.status !== RENTAL_STATUS.ACTIVE) throw new AppError('Sewa ini sudah berakhir.', 409);

    const endDate = tanggalAkhir || todayISO();
    if (endDate < String(rental.tanggal_masuk).slice(0, 10)) {
      throw new AppError('Tanggal berakhir tidak boleh sebelum tanggal masuk.', 400);
    }

    await rentalRepository.markEnded(id, endDate, client);
    await roomRepository.changeStatus(rental.room_id, ROOM_STATUS.OCCUPIED, ROOM_STATUS.VACANT, client);
  });
}

module.exports = { getDetail, getFormOptions, createRental, endRental };
