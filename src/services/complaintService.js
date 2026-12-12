// Aturan bisnis keluhan penghuni dan tindak lanjut Admin (REQ-SRS-017, 018, 019, 034, 035).
const complaintRepository = require('../repositories/complaintRepository');
const rentalRepository = require('../repositories/rentalRepository');
const { COMPLAINT_CATEGORIES, COMPLAINT_STATUS, RENTAL_STATUS } = require('../constants');
const { AppError, NotFoundError } = require('../utils/errors');
const { todayISO } = require('../utils/dates');

const STATUS_FILTERS = Object.freeze({
  baru: COMPLAINT_STATUS.NEW,
  diproses: COMPLAINT_STATUS.IN_PROGRESS,
  selesai: COMPLAINT_STATUS.DONE,
});

async function submit({ tenantId, judul, kategori, lokasiTipe, lokasiDetail, deskripsi, foto }, now = new Date()) {
  if (!COMPLAINT_CATEGORIES.includes(kategori)) {
    throw new AppError('Kategori keluhan tidak valid.', 400);
  }

  let roomId = null;
  if (lokasiTipe === 'kamar') {
    const rentals = await rentalRepository.listByTenant(tenantId);
    const active = rentals.find((r) => r.status === RENTAL_STATUS.ACTIVE);
    if (!active) {
      throw new AppError('Anda belum memiliki sewa kamar aktif. Pilih lokasi Area Umum.', 400);
    }
    roomId = active.room_id;
  }

  const detail = String(lokasiDetail || '').trim() || null;
  return complaintRepository.create({
    tenantId,
    roomId,
    lokasiDetail: detail,
    judul: String(judul).trim(),
    kategori,
    deskripsi: String(deskripsi).trim(),
    foto: foto || null,
    tanggal: todayISO(now),
  });
}

const list = (filterKey) => complaintRepository.list(STATUS_FILTERS[filterKey] || null);
const listByTenant = (tenantId) => complaintRepository.listByTenant(tenantId);

async function getDetail(id) {
  const complaint = await complaintRepository.findById(id);
  if (!complaint) throw new NotFoundError('Keluhan tidak ditemukan.');
  return complaint;
}

async function updateStatus(id, { status, catatan }) {
  if (!Object.values(COMPLAINT_STATUS).includes(status)) {
    throw new AppError('Status keluhan tidak valid.', 400);
  }
  const ok = await complaintRepository.updateStatus(id, {
    status,
    catatan: String(catatan || '').trim() || null,
  });
  if (!ok) throw new NotFoundError('Keluhan tidak ditemukan.');
}

// Foto keluhan hanya boleh diakses oleh Admin atau penghuni pengaju (REQ-SRS-034, 035).
async function getPhotoFile(complaintId, { tenantId } = {}) {
  const complaint = await complaintRepository.findById(complaintId);
  if (!complaint || !complaint.foto) throw new NotFoundError('Foto keluhan tidak ditemukan.');
  if (tenantId !== undefined && Number(complaint.tenant_id) !== Number(tenantId)) {
    throw new NotFoundError('Foto keluhan tidak ditemukan.');
  }
  return complaint.foto;
}

module.exports = { submit, list, listByTenant, getDetail, updateStatus, getPhotoFile };
