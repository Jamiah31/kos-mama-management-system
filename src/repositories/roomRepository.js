// Semua query SQL untuk tabel rooms.
// Fungsi yang dipakai di dalam transaksi menerima parameter "db" (client transaksi atau pool).
const pool = require('../config/db');
const { ROOM_STATUS, RENTAL_STATUS } = require('../constants');
const { likePattern } = require('../utils/sql');

async function listWithOccupant(keyword) {
  const { rows } = await pool.query(
    `SELECT r.id, r.kode_kamar, r.harga_sewa, r.keterangan, r.status,
            u.nama AS penghuni, rr.id AS rental_id
     FROM rooms r
     LEFT JOIN rental_records rr ON rr.room_id = r.id AND rr.status = $1
     LEFT JOIN tenants t ON t.id = rr.tenant_id
     LEFT JOIN users u ON u.id = t.user_id
     WHERE ($2::text IS NULL OR r.kode_kamar ILIKE $2 OR u.nama ILIKE $2)
     ORDER BY r.kode_kamar`,
    [RENTAL_STATUS.ACTIVE, likePattern(keyword)]
  );
  return rows;
}

async function listVacant(db = pool) {
  const { rows } = await db.query(
    'SELECT id, kode_kamar, harga_sewa, keterangan FROM rooms WHERE status = $1 ORDER BY kode_kamar',
    [ROOM_STATUS.VACANT]
  );
  return rows;
}

async function findById(id, db = pool) {
  const { rows } = await db.query(
    'SELECT id, kode_kamar, harga_sewa, keterangan, status FROM rooms WHERE id = $1',
    [id]
  );
  return rows[0] || null;
}

// Mengunci baris kamar sampai transaksi selesai agar tidak ada dua sewa bersamaan.
async function findByIdForUpdate(id, db) {
  const { rows } = await db.query(
    'SELECT id, kode_kamar, harga_sewa, status FROM rooms WHERE id = $1 FOR UPDATE',
    [id]
  );
  return rows[0] || null;
}

async function create({ kode, harga, keterangan }) {
  await pool.query(
    'INSERT INTO rooms (kode_kamar, harga_sewa, keterangan, status) VALUES ($1, $2, $3, $4)',
    [kode, harga, keterangan, ROOM_STATUS.VACANT]
  );
}

async function update(id, { kode, harga, keterangan }) {
  const { rowCount } = await pool.query(
    'UPDATE rooms SET kode_kamar = $2, harga_sewa = $3, keterangan = $4 WHERE id = $1',
    [id, kode, harga, keterangan]
  );
  return rowCount > 0;
}

// Perpindahan status dalam satu perintah SQL agar aman dari balapan data.
async function changeStatus(id, from, to, db = pool) {
  const { rowCount } = await db.query(
    'UPDATE rooms SET status = $3 WHERE id = $1 AND status = $2',
    [id, from, to]
  );
  return rowCount > 0;
}

async function countSummary() {
  const { rows } = await pool.query(
    `SELECT COUNT(*) FILTER (WHERE status <> $1)::int AS total,
            COUNT(*) FILTER (WHERE status = $2)::int AS terisi,
            COUNT(*) FILTER (WHERE status = $3)::int AS kosong
     FROM rooms`,
    [ROOM_STATUS.INACTIVE, ROOM_STATUS.OCCUPIED, ROOM_STATUS.VACANT]
  );
  return rows[0];
}

module.exports = {
  listWithOccupant, listVacant, findById, findByIdForUpdate, create, update, changeStatus, countSummary,
};
