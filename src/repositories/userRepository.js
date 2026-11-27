const pool = require('../config/db');

async function findByEmail(email) {
  const { rows } = await pool.query(
    `SELECT id, nama, email, password_hash, role, status_akun
     FROM users WHERE email = $1`,
    [email]
  );
  return rows[0] || null;
}

// Registrasi: akun + data penghuni disimpan dalam SATU transaksi (REQ-SRS-001)
async function createUserWithTenant({ nama, email, passwordHash, kontak }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      `INSERT INTO users (nama, email, password_hash, role, status_akun)
       VALUES ($1, $2, $3, 'penghuni', 'Menunggu Konfirmasi')
       RETURNING id`,
      [nama, email, passwordHash]
    );

    await client.query(
      'INSERT INTO tenants (user_id, kontak) VALUES ($1, $2)',
      [rows[0].id, kontak]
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

module.exports = { findByEmail, createUserWithTenant };