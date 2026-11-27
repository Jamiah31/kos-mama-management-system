const bcrypt = require('bcrypt');
const userRepository = require('../repositories/userRepository');
const { userError } = require('../utils/errors');

async function approve(id) {
  const berhasil = await userRepository.updateStatusIfPending(id, 'Aktif', null);
  if (!berhasil) throw userError('Akun tidak ditemukan atau sudah diproses.');
}

async function reject(id, alasan) {
  const berhasil = await userRepository.updateStatusIfPending(id, 'Ditolak', alasan || null);
  if (!berhasil) throw userError('Akun tidak ditemukan atau sudah diproses.');
}

// Admin membuat akun penghuni: langsung Aktif (REQ-SRS-040)
async function createTenantAccount(data) {
  const passwordHash = await bcrypt.hash(data.password, 10);
  try {
    await userRepository.createUserWithTenant({
      nama: data.nama,
      email: data.email.toLowerCase(),
      passwordHash,
      kontak: data.kontak,
      status: 'Aktif',
      alamatAsal: data.alamat_asal || null,
      namaWali: data.nama_wali || null,
      kontakWali: data.kontak_wali || null,
      hubunganWali: data.hubungan_wali || null,
    });
  } catch (err) {
    if (err.code === '23505') throw userError('Email sudah terdaftar.');
    throw err;
  }
}

module.exports = { approve, reject, createTenantAccount };