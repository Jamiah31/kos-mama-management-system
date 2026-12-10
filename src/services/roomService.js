const roomRepository = require('../repositories/roomRepository');
const { userError } = require('../utils/errors');

function handleUnique(err) {
  if (err.code === '23505') throw userError('Kode kamar sudah dipakai.');
  throw err;
}

const list = () => roomRepository.listWithOccupant();
const summary = () => roomRepository.countSummary();
const get = (id) => roomRepository.findById(id);

async function create(data) {
  try {
    await roomRepository.create({
      kode: data.kode_kamar.trim().toUpperCase(),
      harga: data.harga_sewa,
      keterangan: data.keterangan || null,
    });
  } catch (err) {
    handleUnique(err);
  }
}

async function update(id, data) {
  let ditemukan;
  try {
    ditemukan = await roomRepository.update(id, {
      kode: data.kode_kamar.trim().toUpperCase(),
      harga: data.harga_sewa,
      keterangan: data.keterangan || null,
    });
  } catch (err) {
    handleUnique(err);
  }
  if (!ditemukan) throw userError('Kamar tidak ditemukan.');
}

async function deactivate(id) {
  const berhasil = await roomRepository.deactivate(id);
  if (!berhasil) {
    throw userError('Kamar sedang terisi atau tidak ditemukan, sehingga tidak bisa dinonaktifkan.');
  }
}

async function activate(id) {
  const berhasil = await roomRepository.activate(id);
  if (!berhasil) throw userError('Kamar tidak ditemukan atau sudah aktif.');
}

module.exports = { list, summary, get, create, update, deactivate, activate };