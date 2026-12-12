// Aturan bisnis inventaris/fasilitas dan riwayat perbaikan (REQ-SRS-021, 022).
const inventoryRepository = require('../repositories/inventoryRepository');
const maintenanceRepository = require('../repositories/maintenanceRepository');
const roomRepository = require('../repositories/roomRepository');
const { ITEM_CONDITIONS } = require('../constants');
const { AppError, NotFoundError } = require('../utils/errors');

const emptyToNull = (val) => {
  const text = String(val || '').trim();
  return text === '' ? null : text;
};

async function toRecord(data) {
  if (!ITEM_CONDITIONS.includes(data.kondisi)) {
    throw new AppError('Kondisi barang tidak valid.', 400);
  }
  const roomId = data.room_id ? Number(data.room_id) : null;
  if (roomId) {
    const room = await roomRepository.findById(roomId);
    if (!room) throw new NotFoundError('Kamar tidak ditemukan.');
  }
  const jumlah = Number(data.jumlah);
  if (!Number.isInteger(jumlah) || jumlah < 0) {
    throw new AppError('Jumlah barang harus angka tidak negatif.', 400);
  }
  const harga = data.harga !== undefined && data.harga !== '' && data.harga !== null ? Number(data.harga) : null;
  if (harga !== null && (Number.isNaN(harga) || harga < 0)) {
    throw new AppError('Harga tidak boleh negatif.', 400);
  }

  return {
    roomId,
    namaItem: String(data.nama_item).trim(),
    kategori: emptyToNull(data.kategori),
    jumlah,
    lokasi: emptyToNull(data.lokasi),
    kondisi: data.kondisi,
    tanggalBeli: emptyToNull(data.tanggal_beli),
    harga,
    catatan: emptyToNull(data.catatan),
  };
}

function list({ keyword, kondisi } = {}) {
  const validKondisi = ITEM_CONDITIONS.includes(kondisi) ? kondisi : null;
  return inventoryRepository.list({ keyword, kondisi: validKondisi });
}

async function getDetail(id) {
  const item = await inventoryRepository.findById(id);
  if (!item) throw new NotFoundError('Item inventaris tidak ditemukan.');
  const history = await maintenanceRepository.listByInventory(id);
  return { item, history };
}

async function create(data) {
  const record = await toRecord(data);
  return inventoryRepository.create(record);
}

async function update(id, data) {
  const record = await toRecord(data);
  const ok = await inventoryRepository.update(id, record);
  if (!ok) throw new NotFoundError('Item inventaris tidak ditemukan.');
}

module.exports = { list, getDetail, create, update };
