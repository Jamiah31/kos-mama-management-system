// Semua query SQL untuk tabel users dan tenants. Tidak ada logika bisnis di sini.
const pool = require('../config/db');
const { ROLE, ACCOUNT_STATUS, TENANT_STATUS } = require('../constants');
const { withTransaction } = require('../utils/transaction');

async function findByEmail(email) {
  const { rows } = await pool.query(
    `SELECT id, nama, email, password_hash, role, status_akun
     FROM users WHERE email = $1`,
    [email]
  );
  return rows[0] || null;
}

// Akun dan data penghuni disimpan dalam satu transaksi (REQ-SRS-001).
function createTenantAccount(data) {
  return withTransaction(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO users (nama, email, password_hash, role, status_akun)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [data.nama, data.email, data.passwordHash, ROLE.TENANT, data.status]
    );
    await client.query(
      `INSERT INTO tenants (user_id, kontak, alamat_asal, nama_wali, kontak_wali, hubungan_wali)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [rows[0].id, data.kontak, data.alamatAsal, data.namaWali, data.kontakWali, data.hubunganWali]
    );
    return rows[0].id;
  });
}

async function listTenantsByStatus(status, limit = null) {
  const params = [ROLE.TENANT, status];
  const limitClause = limit ? `LIMIT $${params.push(limit)}` : '';
  const { rows } = await pool.query(
    `SELECT u.id, u.nama, u.email, u.created_at, t.kontak
     FROM users u LEFT JOIN tenants t ON t.user_id = u.id
     WHERE u.role = $1 AND u.status_akun = $2
     ORDER BY u.created_at ASC ${limitClause}`,
    params
  );
  return rows;
}

async function countTenantsByStatus(status) {
  const { rows } = await pool.query(
    'SELECT COUNT(*)::int AS jumlah FROM users WHERE role = $1 AND status_akun = $2',
    [ROLE.TENANT, status]
  );
  return rows[0].jumlah;
}

async function countActiveTenants() {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS jumlah
     FROM users u JOIN tenants t ON t.user_id = u.id
     WHERE u.role = $1 AND u.status_akun = $2 AND t.status = $3`,
    [ROLE.TENANT, ACCOUNT_STATUS.ACTIVE, TENANT_STATUS.ACTIVE]
  );
  return rows[0].jumlah;
}

// Hanya mengubah akun yang MASIH menunggu konfirmasi (aman jika tombol diklik dua kali).
async function updatePendingStatus(id, status, reason) {
  const { rowCount } = await pool.query(
    `UPDATE users SET status_akun = $2, alasan_penolakan = $3
     WHERE id = $1 AND role = $4 AND status_akun = $5`,
    [id, status, reason, ROLE.TENANT, ACCOUNT_STATUS.PENDING]
  );
  return rowCount > 0;
}

module.exports = {
  findByEmail,
  createTenantAccount,
  listTenantsByStatus,
  countTenantsByStatus,
  countActiveTenants,
  updatePendingStatus,
};
