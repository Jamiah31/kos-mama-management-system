// Aturan bisnis pengumuman (REQ-SRS-025).
const announcementRepository = require('../repositories/announcementRepository');
const { ANNOUNCEMENT_STATUS } = require('../constants');
const { AppError, NotFoundError } = require('../utils/errors');
const { todayISO } = require('../utils/dates');

const STATUS_FILTERS = Object.freeze({
  draf: ANNOUNCEMENT_STATUS.DRAFT,
  dipublikasikan: ANNOUNCEMENT_STATUS.PUBLISHED,
});

function normalizePayload(data, now = new Date()) {
  if (!Object.values(ANNOUNCEMENT_STATUS).includes(data.status)) {
    throw new AppError('Status pengumuman tidak valid.', 400);
  }
  const rawDate = String(data.tanggal_publikasi || '').trim();
  const tanggalPublikasi = rawDate
    ? rawDate.slice(0, 10)
    : (data.status === ANNOUNCEMENT_STATUS.PUBLISHED ? todayISO(now) : null);

  return {
    judul: String(data.judul).trim(),
    isi: String(data.isi).trim(),
    tanggalPublikasi,
    status: data.status,
  };
}

const listAll = (filterKey) => announcementRepository.list(STATUS_FILTERS[filterKey] || null);
const listPublished = (limit = null) => announcementRepository.listPublished(limit);

async function getDetail(id) {
  const item = await announcementRepository.findById(id);
  if (!item) throw new NotFoundError('Pengumuman tidak ditemukan.');
  return item;
}

async function create(data, adminId, now = new Date()) {
  const payload = normalizePayload(data, now);
  return announcementRepository.create({ ...payload, dibuatOleh: adminId });
}

async function update(id, data, now = new Date()) {
  const payload = normalizePayload(data, now);
  const ok = await announcementRepository.update(id, payload);
  if (!ok) throw new NotFoundError('Pengumuman tidak ditemukan.');
}

async function remove(id) {
  const ok = await announcementRepository.remove(id);
  if (!ok) throw new NotFoundError('Pengumuman tidak ditemukan.');
}

module.exports = { listAll, listPublished, getDetail, create, update, remove };
