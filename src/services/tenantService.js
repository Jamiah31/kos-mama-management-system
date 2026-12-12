// Aturan bisnis data penghuni.
const tenantRepository = require('../repositories/tenantRepository');
const rentalRepository = require('../repositories/rentalRepository');
const { ACCOUNT_STATUS, TENANT_STATUS } = require('../constants');
const { AppError, NotFoundError } = require('../utils/errors');
const { isUniqueViolation } = require('../utils/dbErrors');
const { withTransaction } = require('../utils/transaction');

const search = (keyword) => tenantRepository.search(keyword);

async function getDetail(id) {
  const tenant = await tenantRepository.findById(id);
  if (!tenant) throw new NotFoundError('Penghuni tidak ditemukan.');
  const rentals = await rentalRepository.listByTenant(id);
  return { tenant, rentals };
}

// Email dipakai untuk login, jadi hanya Admin yang boleh mengubahnya (penghuni mengajukan lewat pengelola).
async function updateProfile(id, data) {
  let found;
  try {
    found = await withTransaction((client) =>
      tenantRepository.updateProfile(
        id,
        {
          nama: data.nama,
          email: data.email.toLowerCase(),
          kontak: data.kontak,
          alamatAsal: data.alamat_asal || null,
          namaWali: data.nama_wali || null,
          kontakWali: data.kontak_wali || null,
          hubunganWali: data.hubungan_wali || null,
        },
        client
      )
    );
  } catch (err) {
    if (isUniqueViolation(err)) throw new AppError('Email sudah dipakai akun lain.', 409);
    throw err;
  }
  if (!found) throw new NotFoundError('Penghuni tidak ditemukan.');
}

// Penghuni yang masih punya sewa aktif tidak boleh dinonaktifkan (akhiri sewanya dulu).
function deactivate(id) {
  return withTransaction(async (client) => {
    const tenant = await tenantRepository.findByIdForUpdate(id, client);
    if (!tenant) throw new NotFoundError('Penghuni tidak ditemukan.');
    if (tenant.status === TENANT_STATUS.INACTIVE) throw new AppError('Penghuni sudah nonaktif.', 409);
    if (await tenantRepository.hasActiveRental(id, client)) {
      throw new AppError('Penghuni masih memiliki sewa aktif. Akhiri sewanya terlebih dahulu.', 409);
    }
    await tenantRepository.setStatus(tenant, TENANT_STATUS.INACTIVE, ACCOUNT_STATUS.ACTIVE, ACCOUNT_STATUS.INACTIVE, client);
  });
}

function activate(id) {
  return withTransaction(async (client) => {
    const tenant = await tenantRepository.findByIdForUpdate(id, client);
    if (!tenant) throw new NotFoundError('Penghuni tidak ditemukan.');
    if (tenant.status === TENANT_STATUS.ACTIVE) throw new AppError('Penghuni sudah aktif.', 409);
    await tenantRepository.setStatus(tenant, TENANT_STATUS.ACTIVE, ACCOUNT_STATUS.INACTIVE, ACCOUNT_STATUS.ACTIVE, client);
  });
}

module.exports = { search, getDetail, updateProfile, deactivate, activate };