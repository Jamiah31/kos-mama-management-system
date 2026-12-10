const pool = require('../config/db');

async function findByEmail(email) {
  const { rows } = await pool.query(
    `SELECT id, nama, email, password_hash, role, status_akun
     FROM users WHERE email = $1`,
    [email]
  );
  return rows[0] || null;
}

// Akun + data penghuni disimpan dalam SATU transaksi
async function createUserWithTenant({
  nama, email, passwordHash, kontak,
  status = 'Menunggu Konfirmasi',
  alamatAsal = null, namaWali = null, kontakWali = null, hubunganWali = null,
}) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      `INSERT INTO users (nama, email, password_hash, role, status_akun)
       VALUES ($1, $2, $3, 'penghuni', $4)
       RETURNING id`,
      [nama, email, passwordHash, status]
    );

    await client.query(
      `INSERT INTO tenants (user_id, kontak, alamat_asal, nama_wali, kontak_wali, hubungan_wali)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [rows[0].id, kontak, alamatAsal, namaWali, kontakWali, hubunganWali]
    );

    await client.query('COMMIT');
    return rows[0].id;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function listByStatus(status) {
  const { rows } = await pool.query(
    `SELECT u.id, u.nama, u.email, u.created_at, t.kontak
     FROM users u
     LEFT JOIN tenants t ON t.user_id = u.id
     WHERE u.role = 'penghuni' AND u.status_akun = $1
     ORDER BY u.created_at ASC`,
    [status]
  );
  return rows;
}

async function countByStatus(status) {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS jumlah
     FROM users WHERE role = 'penghuni' AND status_akun = $1`,
    [status]
  );
  return rows[0].jumlah;
}

// Hanya mengubah akun yang MASIH Menunggu Konfirmasi.
// Mengembalikan true jika ada baris yang berubah.
async function updateStatusIfPending(id, status, alasan) {
  const { rowCount } = await pool.query(
    `UPDATE users
     SET status_akun = $2, alasan_penolakan = $3
     WHERE id = $1 AND role = 'penghuni' AND status_akun = 'Menunggu Konfirmasi'`,
    [id, status, alasan]
  );
  return rowCount > 0;
}

async function countActiveTenants() {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS jumlah
     FROM users u JOIN tenants t ON t.user_id = u.id
     WHERE u.role = 'penghuni' AND u.status_akun = 'Aktif' AND t.status = 'Aktif'`
  );
  return rows[0].jumlah;
}

module.exports = {
  findByEmail,
  createUserWithTenant,
  listByStatus,
  countByStatus,
  updateStatusIfPending,
  countActiveTenants,
};