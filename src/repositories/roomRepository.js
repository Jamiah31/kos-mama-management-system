const pool = require('../config/db');

async function listWithOccupant() {
  const { rows } = await pool.query(
    `SELECT r.id, r.kode_kamar, r.harga_sewa, r.keterangan, r.status,
            u.nama AS penghuni
     FROM rooms r
     LEFT JOIN rental_records rr ON rr.room_id = r.id AND rr.status = 'Aktif'
     LEFT JOIN tenants t ON t.id = rr.tenant_id
     LEFT JOIN users u ON u.id = t.user_id
     ORDER BY r.kode_kamar`
  );
  return rows;
}

async function findById(id) {
  const { rows } = await pool.query(
    'SELECT id, kode_kamar, harga_sewa, keterangan, status FROM rooms WHERE id = $1',
    [id]
  );
  return rows[0] || null;
}

async function create({ kode, harga, keterangan }) {
  await pool.query(
    `INSERT INTO rooms (kode_kamar, harga_sewa, keterangan, status)
     VALUES ($1, $2, $3, 'Kosong')`,
    [kode, harga, keterangan]
  );
}

async function update(id, { kode, harga, keterangan }) {
  const { rowCount } = await pool.query(
    `UPDATE rooms SET kode_kamar = $2, harga_sewa = $3, keterangan = $4
     WHERE id = $1`,
    [id, kode, harga, keterangan]
  );
  return rowCount > 0;
}

// Hanya kamar Kosong yang bisa dinonaktifkan (satu perintah, aman dari balapan data)
async function deactivate(id) {
  const { rowCount } = await pool.query(
    "UPDATE rooms SET status = 'Nonaktif' WHERE id = $1 AND status = 'Kosong'",
    [id]
  );
  return rowCount > 0;
}

async function activate(id) {
  const { rowCount } = await pool.query(
    "UPDATE rooms SET status = 'Kosong' WHERE id = $1 AND status = 'Nonaktif'",
    [id]
  );
  return rowCount > 0;
}

async function countSummary() {
  const { rows } = await pool.query(
    `SELECT COUNT(*) FILTER (WHERE status <> 'Nonaktif')::int AS total,
            COUNT(*) FILTER (WHERE status = 'Terisi')::int AS terisi,
            COUNT(*) FILTER (WHERE status = 'Kosong')::int AS kosong
     FROM rooms`
  );
  return rows[0];
}

module.exports = {
  listWithOccupant, findById, create, update, deactivate, activate, countSummary,
};