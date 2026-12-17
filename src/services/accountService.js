// Aturan bisnis pengelolaan akun penghuni oleh Admin.
const bcrypt = require('bcrypt');
const userRepository = require('../repositories/userRepository');
const { ACCOUNT_STATUS } = require('../constants');
const { AppError } = require('../utils/errors');
const { isUniqueViolation } = require('../utils/dbErrors');

const ALREADY_PROCESSED = 'Akun tidak ditemukan atau sudah diproses.';

const listPending = (limit = null) => userRepository.listTenantsByStatus(ACCOUNT_STATUS.PENDING, limit);

async function approve(id) {
  const ok = await userRepository.updatePendingStatus(id, ACCOUNT_STATUS.ACTIVE, null);
  if (!ok) throw new AppError(ALREADY_PROCESSED, 404);
}

async function reject(id, reason) {
  const ok = await userRepository.updatePendingStatus(id, ACCOUNT_STATUS.REJECTED, reason || null);
  if (!ok) throw new AppError(ALREADY_PROCESSED, 404);
}

// Akun yang dibuat Admin langsung Aktif (REQ-SRS-040).
async function createTenantAccount(data) {
  const passwordHash = await bcrypt.hash(data.password, 10);
  try {
    await userRepository.createTenantAccount({
      nama: data.nama,
      email: data.email.toLowerCase(),
      passwordHash,
      kontak: data.kontak,
      status: ACCOUNT_STATUS.ACTIVE,
      alamatAsal: data.alamat_asal || null,
      namaWali: data.nama_wali || null,
      kontakWali: data.kontak_wali || null,
      hubunganWali: data.hubungan_wali || null,
    });
  } catch (err) {
    if (isUniqueViolation(err)) throw new AppError('Email sudah terdaftar.', 409);
    throw err;
  }
}

module.exports = { listPending, approve, reject, createTenantAccount };
