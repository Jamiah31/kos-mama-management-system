// Query SQL untuk tabel complaints (keluhan).
const pool = require('../config/db');
const { COMPLAINT_STATUS } = require('../constants');

const SELECT_COMPLAINT = `
  SELECT c.id, c.tenant_id, c.room_id, c.lokasi_detail, c.judul, c.kategori, c.deskripsi,
         c.foto, c.tanggal, c.status, c.catatan_tindak_lanjut, c.created_at, c.updated_at,
         r.kode_kamar, u.nama AS penghuni, t.kontak
  FROM complaints c
  JOIN tenants t ON t.id = c.tenant_id
  JOIN users u ON u.id = t.user_id
  LEFT JOIN rooms r ON r.id = c.room_id`;

async function create({ tenantId, roomId, lokasiDetail, judul, kategori, deskripsi, foto, tanggal }, db = pool) {
  const { rows } = await db.query(
    `INSERT INTO complaints (tenant_id, room_id, lokasi_detail, judul, kategori, deskripsi, foto, tanggal, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING id, tenant_id, room_id, lokasi_detail, judul, kategori, deskripsi, foto, tanggal, status`,
    [tenantId, roomId, lokasiDetail, judul, kategori, deskripsi, foto, tanggal, COMPLAINT_STATUS.NEW]
  );
  return rows[0];
}

async function list(status = null) {
  const { rows } = await pool.query(
    `${SELECT_COMPLAINT} ${status ? 'WHERE c.status = $1' : ''}
     ORDER BY CASE c.status WHEN 'Baru' THEN 1 WHEN 'Diproses' THEN 2 ELSE 3 END, c.tanggal DESC, c.id DESC`,
    status ? [status] : []
  );
  return rows;
}

async function listByTenant(tenantId) {
  const { rows } = await pool.query(
    `${SELECT_COMPLAINT} WHERE c.tenant_id = $1 ORDER BY c.tanggal DESC, c.id DESC`,
    [tenantId]
  );
  return rows;
}

async function listRecent(limit = 5) {
  const { rows } = await pool.query(
    `${SELECT_COMPLAINT} ORDER BY c.created_at DESC, c.id DESC LIMIT $1`,
    [limit]
  );
  return rows;
}

async function findById(id, db = pool) {
  const { rows } = await db.query(`${SELECT_COMPLAINT} WHERE c.id = $1`, [id]);
  return rows[0] || null;
}

async function updateStatus(id, { status, catatan }, db = pool) {
  const { rowCount } = await db.query(
    `UPDATE complaints SET status = $2, catatan_tindak_lanjut = $3 WHERE id = $1`,
    [id, status, catatan]
  );
  return rowCount > 0;
}

async function countByStatus(status) {
  const { rows } = await pool.query(
    'SELECT COUNT(*)::int AS jumlah FROM complaints WHERE status = $1',
    [status]
  );
  return rows[0].jumlah;
}

async function countSummary() {
  const { rows } = await pool.query(
    `SELECT
       COUNT(*)::int AS total,
       COUNT(*) FILTER (WHERE status = 'Baru')::int AS baru,
       COUNT(*) FILTER (WHERE status = 'Diproses')::int AS diproses,
       COUNT(*) FILTER (WHERE status = 'Selesai')::int AS selesai
     FROM complaints`
  );
  return rows[0];
}

module.exports = { create, list, listByTenant, listRecent, findById, updateStatus, countByStatus, countSummary };
