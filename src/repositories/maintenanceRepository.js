// Query SQL untuk tabel maintenance (pemeliharaan / perbaikan).
const pool = require('../config/db');

const SELECT_MAINTENANCE = `
  SELECT m.id, m.complaint_id, m.inventory_id, m.room_id, m.judul, m.deskripsi,
         m.tanggal_lapor, m.tanggal_selesai, m.penanggung_jawab, m.biaya, m.status,
         m.created_at, m.updated_at,
         r.kode_kamar, c.judul AS keluhan_judul, i.nama_item AS inventaris_nama,
         e.id AS expense_id
  FROM maintenance m
  LEFT JOIN rooms r ON r.id = m.room_id
  LEFT JOIN complaints c ON c.id = m.complaint_id
  LEFT JOIN inventory i ON i.id = m.inventory_id
  LEFT JOIN expenses e ON e.maintenance_id = m.id`;

async function list(status = null) {
  const { rows } = await pool.query(
    `${SELECT_MAINTENANCE} ${status ? 'WHERE m.status = $1' : ''}
     ORDER BY CASE m.status WHEN 'Dikerjakan' THEN 1 WHEN 'Direncanakan' THEN 2 ELSE 3 END, m.tanggal_lapor DESC, m.id DESC`,
    status ? [status] : []
  );
  return rows;
}

async function listByInventory(inventoryId) {
  const { rows } = await pool.query(
    `${SELECT_MAINTENANCE} WHERE m.inventory_id = $1 ORDER BY m.tanggal_lapor DESC, m.id DESC`,
    [inventoryId]
  );
  return rows;
}

// Daftar maintenance yang belum memiliki catatan pengeluaran (untuk mencegah duplikasi biaya).
async function listWithoutExpense(db = pool) {
  const { rows } = await db.query(
    `SELECT m.id, m.judul, m.tanggal_lapor, m.status, m.biaya, r.kode_kamar
     FROM maintenance m
     LEFT JOIN rooms r ON r.id = m.room_id
     LEFT JOIN expenses e ON e.maintenance_id = m.id
     WHERE e.id IS NULL
     ORDER BY m.tanggal_lapor DESC, m.id DESC`
  );
  return rows;
}

async function countSummary(db = pool) {
  const { rows } = await db.query(
    `SELECT
       COUNT(*)::int AS total,
       COUNT(*) FILTER (WHERE status = 'Direncanakan')::int AS direncanakan,
       COUNT(*) FILTER (WHERE status = 'Dikerjakan')::int AS dikerjakan,
       COUNT(*) FILTER (WHERE status = 'Selesai')::int AS selesai
     FROM maintenance`
  );
  return rows[0];
}

async function findById(id, db = pool) {
  const { rows } = await db.query(`${SELECT_MAINTENANCE} WHERE m.id = $1`, [id]);
  return rows[0] || null;
}

async function findByIdForUpdate(id, db) {
  const { rows } = await db.query(
    `SELECT id, complaint_id, inventory_id, room_id, judul, deskripsi,
            tanggal_lapor, tanggal_selesai, penanggung_jawab, biaya, status
     FROM maintenance WHERE id = $1 FOR UPDATE`,
    [id]
  );
  return rows[0] || null;
}

async function create(data, db = pool) {
  const { rows } = await db.query(
    `INSERT INTO maintenance (complaint_id, inventory_id, room_id, judul, deskripsi,
                              tanggal_lapor, tanggal_selesai, penanggung_jawab, biaya, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING id, judul, tanggal_lapor, tanggal_selesai, biaya, status`,
    [
      data.complaintId, data.inventoryId, data.roomId, data.judul, data.deskripsi,
      data.tanggalLapor, data.tanggalSelesai, data.penanggungJawab, data.biaya, data.status,
    ]
  );
  return rows[0];
}

async function update(id, data, db = pool) {
  const { rows } = await db.query(
    `UPDATE maintenance
     SET complaint_id = $2, inventory_id = $3, room_id = $4, judul = $5, deskripsi = $6,
         tanggal_lapor = $7, tanggal_selesai = $8, penanggung_jawab = $9, biaya = $10, status = $11
     WHERE id = $1
     RETURNING id, judul, tanggal_lapor, tanggal_selesai, biaya, status`,
    [
      id, data.complaintId, data.inventoryId, data.roomId, data.judul, data.deskripsi,
      data.tanggalLapor, data.tanggalSelesai, data.penanggungJawab, data.biaya, data.status,
    ]
  );
  return rows[0] || null;
}

module.exports = { list, listByInventory, listWithoutExpense, countSummary, findById, findByIdForUpdate, create, update };
