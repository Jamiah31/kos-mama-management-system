// Aturan bisnis maintenance & pengeluaran perbaikan otomatis (REQ-SRS-020, 021, 023).
const maintenanceRepository = require('../repositories/maintenanceRepository');
const expenseRepository = require('../repositories/expenseRepository');
const complaintRepository = require('../repositories/complaintRepository');
const inventoryRepository = require('../repositories/inventoryRepository');
const roomRepository = require('../repositories/roomRepository');
const { MAINTENANCE_STATUS } = require('../constants');
const { AppError, NotFoundError } = require('../utils/errors');
const { withTransaction } = require('../utils/transaction');
const { todayISO } = require('../utils/dates');

const STATUS_FILTERS = Object.freeze({
  direncanakan: MAINTENANCE_STATUS.PLANNED,
  dikerjakan: MAINTENANCE_STATUS.IN_PROGRESS,
  selesai: MAINTENANCE_STATUS.DONE,
});

const emptyToNull = (val) => {
  const text = String(val || '').trim();
  return text === '' ? null : text;
};

const toIdOrNull = (val) => {
  const n = Number(val);
  return Number.isInteger(n) && n > 0 ? n : null;
};

async function validateRelations({ complaintId, inventoryId, roomId }, db) {
  if (complaintId) {
    const complaint = await complaintRepository.findById(complaintId, db);
    if (!complaint) throw new NotFoundError('Keluhan terkait tidak ditemukan.');
  }
  if (inventoryId) {
    const item = await inventoryRepository.findById(inventoryId, db);
    if (!item) throw new NotFoundError('Item inventaris tidak ditemukan.');
  }
  if (roomId) {
    const room = await roomRepository.findById(roomId, db);
    if (!room) throw new NotFoundError('Kamar terkait tidak ditemukan.');
  }
}

function normalizePayload(data, now = new Date()) {
  if (!Object.values(MAINTENANCE_STATUS).includes(data.status)) {
    throw new AppError('Status maintenance tidak valid.', 400);
  }

  const tanggalLapor = String(data.tanggal_lapor).slice(0, 10);
  let tanggalSelesai = emptyToNull(data.tanggal_selesai);
  if (data.status === MAINTENANCE_STATUS.DONE && !tanggalSelesai) {
    tanggalSelesai = todayISO(now);
  }
  if (tanggalSelesai && tanggalSelesai < tanggalLapor) {
    throw new AppError('Tanggal selesai tidak boleh sebelum tanggal lapor.', 400);
  }

  const biaya = data.biaya !== undefined && data.biaya !== '' && data.biaya !== null ? Number(data.biaya) : null;
  if (biaya !== null && (Number.isNaN(biaya) || biaya < 0)) {
    throw new AppError('Biaya perbaikan tidak boleh negatif.', 400);
  }

  return {
    complaintId: toIdOrNull(data.complaint_id),
    inventoryId: toIdOrNull(data.inventory_id),
    roomId: toIdOrNull(data.room_id),
    judul: String(data.judul).trim(),
    deskripsi: emptyToNull(data.deskripsi),
    tanggalLapor,
    tanggalSelesai,
    penanggungJawab: emptyToNull(data.penanggung_jawab),
    biaya,
    status: data.status,
  };
}

// Jika maintenance selesai dengan biaya > 0, buat satu pengeluaran otomatis kategori Perbaikan (REQ-SRS-023).
async function syncExpenseIfDone(maintenance, adminId, client) {
  if (maintenance.status === MAINTENANCE_STATUS.DONE && Number(maintenance.biaya) > 0) {
    await expenseRepository.insertFromMaintenance(
      {
        tanggal: maintenance.tanggal_selesai,
        nominal: maintenance.biaya,
        keterangan: `Perbaikan: ${maintenance.judul}`,
        maintenanceId: maintenance.id,
        adminId,
      },
      client
    );
  }
}

const list = (filterKey) => maintenanceRepository.list(STATUS_FILTERS[filterKey] || null);

async function getDetail(id) {
  const item = await maintenanceRepository.findById(id);
  if (!item) throw new NotFoundError('Data maintenance tidak ditemukan.');
  return item;
}

async function getFormOptions() {
  const [rooms, inventories, complaints] = await Promise.all([
    roomRepository.listWithOccupant(),
    inventoryRepository.list(),
    complaintRepository.list(),
  ]);
  return { rooms, inventories, complaints };
}

async function create(data, adminId, now = new Date()) {
  const payload = normalizePayload(data, now);
  return withTransaction(async (client) => {
    await validateRelations(payload, client);
    const created = await maintenanceRepository.create(payload, client);
    await syncExpenseIfDone(created, adminId, client);
    return created;
  });
}

async function update(id, data, adminId, now = new Date()) {
  const payload = normalizePayload(data, now);
  return withTransaction(async (client) => {
    const existing = await maintenanceRepository.findByIdForUpdate(id, client);
    if (!existing) throw new NotFoundError('Data maintenance tidak ditemukan.');

    await validateRelations(payload, client);
    const updated = await maintenanceRepository.update(id, payload, client);
    await syncExpenseIfDone(updated, adminId, client);
    return updated;
  });
}

module.exports = { list, getDetail, getFormOptions, create, update };
