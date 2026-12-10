// Aturan bisnis kamar. Status Terisi hanya diatur sistem lewat sewa, bukan manual.
const roomRepository = require('../repositories/roomRepository');
const { ROOM_STATUS } = require('../constants');
const { AppError, NotFoundError } = require('../utils/errors');
const { isUniqueViolation } = require('../utils/dbErrors');

const list = (keyword) => roomRepository.listWithOccupant(keyword);
const summary = () => roomRepository.countSummary();
const get = (id) => roomRepository.findById(id);

const toRecord = (data) => ({
  kode: data.kode_kamar.trim().toUpperCase(),
  harga: data.harga_sewa,
  keterangan: data.keterangan || null,
});

async function create(data) {
  try {
    await roomRepository.create(toRecord(data));
  } catch (err) {
    if (isUniqueViolation(err)) throw new AppError('Kode kamar sudah dipakai.', 409);
    throw err;
  }
}

async function update(id, data) {
  let found;
  try {
    found = await roomRepository.update(id, toRecord(data));
  } catch (err) {
    if (isUniqueViolation(err)) throw new AppError('Kode kamar sudah dipakai.', 409);
    throw err;
  }
  if (!found) throw new NotFoundError('Kamar tidak ditemukan.');
}

async function deactivate(id) {
  const ok = await roomRepository.changeStatus(id, ROOM_STATUS.VACANT, ROOM_STATUS.INACTIVE);
  if (!ok) throw new AppError('Kamar sedang terisi atau tidak ditemukan, sehingga tidak bisa dinonaktifkan.', 409);
}

async function activate(id) {
  const ok = await roomRepository.changeStatus(id, ROOM_STATUS.INACTIVE, ROOM_STATUS.VACANT);
  if (!ok) throw new AppError('Kamar tidak ditemukan atau sudah aktif.', 409);
}

module.exports = { list, summary, get, create, update, deactivate, activate };
