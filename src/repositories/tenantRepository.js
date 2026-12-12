// Query SQL untuk data penghuni (tabel tenants digabung dengan users).
const pool = require('../config/db');
const { ACCOUNT_STATUS, TENANT_STATUS, RENTAL_STATUS } = require('../constants');
const { likePattern } = require('../utils/sql');

const SELECT_TENANT = `
  SELECT t.id, t.user_id, u.nama, u.email, u.status_akun,
         t.kontak, t.alamat_asal, t.nama_wali, t.kontak_wali, t.hubungan_wali, t.status
  FROM tenants t JOIN users u ON u.id = t.user_id`;

// Daftar penghuni yang akunnya sudah diproses (Aktif atau Nonaktif), dengan kamar aktif bila ada.
async function search(keyword) {
  const { rows } = await pool.query(
    `SELECT t.id, u.nama, u.email, u.status_akun, t.kontak, t.nama_wali, t.hubungan_wali, t.status,
            rr.id AS rental_id, r.kode_kamar
     FROM tenants t
     JOIN users u ON u.id = t.user_id
     LEFT JOIN rental_records rr ON rr.tenant_id = t.id AND rr.status = $1
     LEFT JOIN rooms r ON r.id = rr.room_id
     WHERE u.status_akun IN ($2, $3)
       AND ($4::text IS NULL OR u.nama ILIKE $4 OR u.email ILIKE $4 OR t.kontak ILIKE $4 OR r.kode_kamar ILIKE $4)
     ORDER BY u.nama`,
    [RENTAL_STATUS.ACTIVE, ACCOUNT_STATUS.ACTIVE, ACCOUNT_STATUS.INACTIVE, likePattern(keyword)]
  );
  return rows;
}

async function findById(id, db = pool) {
  const { rows } = await db.query(`${SELECT_TENANT} WHERE t.id = $1`, [id]);
  return rows[0] || null;
}

async function findByUserId(userId, db = pool) {
  const { rows } = await db.query(`${SELECT_TENANT} WHERE t.user_id = $1`, [userId]);
  return rows[0] || null;
}

async function findByIdForUpdate(id, db) {
  const { rows } = await db.query(`${SELECT_TENANT} WHERE t.id = $1 FOR UPDATE OF t`, [id]);
  return rows[0] || null;
}

// Penghuni yang boleh dibuatkan sewa: akun Aktif, data Aktif, dan belum punya sewa aktif.
async function listAvailableForRental(db = pool) {
  const { rows } = await db.query(
    `SELECT t.id, u.nama, t.kontak
     FROM tenants t JOIN users u ON u.id = t.user_id
     WHERE u.status_akun = $1 AND t.status = $2
       AND NOT EXISTS (SELECT 1 FROM rental_records rr WHERE rr.tenant_id = t.id AND rr.status = $3)
     ORDER BY u.nama`,
    [ACCOUNT_STATUS.ACTIVE, TENANT_STATUS.ACTIVE, RENTAL_STATUS.ACTIVE]
  );
  return rows;
}

async function updateProfile(id, data, db) {
  const { rows } = await db.query('SELECT user_id FROM tenants WHERE id = $1', [id]);
  if (!rows[0]) return false;
  await db.query('UPDATE users SET nama = $2, email = $3 WHERE id = $1', [rows[0].user_id, data.nama, data.email]);
  await db.query(
    `UPDATE tenants SET kontak = $2, alamat_asal = $3, nama_wali = $4, kontak_wali = $5, hubungan_wali = $6
     WHERE id = $1`,
    [id, data.kontak, data.alamatAsal, data.namaWali, data.kontakWali, data.hubunganWali]
  );
  return true;
}

// Mengubah status data penghuni sekaligus status akun login-nya.
async function setStatus(tenant, tenantStatus, fromAccountStatus, toAccountStatus, db) {
  await db.query('UPDATE tenants SET status = $2 WHERE id = $1', [tenant.id, tenantStatus]);
  await db.query('UPDATE users SET status_akun = $3 WHERE id = $1 AND status_akun = $2', [
    tenant.user_id, fromAccountStatus, toAccountStatus,
  ]);
}

async function hasActiveRental(tenantId, db) {
  const { rowCount } = await db.query(
    'SELECT 1 FROM rental_records WHERE tenant_id = $1 AND status = $2',
    [tenantId, RENTAL_STATUS.ACTIVE]
  );
  return rowCount > 0;
}

module.exports = {
  search, findById, findByUserId, findByIdForUpdate, listAvailableForRental, updateProfile, setStatus, hasActiveRental,
};
