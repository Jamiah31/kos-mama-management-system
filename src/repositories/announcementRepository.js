// Query SQL untuk tabel announcements (pengumuman).
const pool = require('../config/db');
const { ANNOUNCEMENT_STATUS } = require('../constants');

const SELECT_ANNOUNCEMENT = `
  SELECT a.id, a.judul, a.isi, a.tanggal_publikasi, a.status, a.dibuat_oleh, a.created_at, a.updated_at,
         u.nama AS pembuat
  FROM announcements a
  JOIN users u ON u.id = a.dibuat_oleh`;

async function list(status = null) {
  const { rows } = await pool.query(
    `${SELECT_ANNOUNCEMENT} ${status ? 'WHERE a.status = $1' : ''}
     ORDER BY COALESCE(a.tanggal_publikasi, a.created_at::date) DESC, a.id DESC`,
    status ? [status] : []
  );
  return rows;
}

async function listPublished(limit = null) {
  const params = [ANNOUNCEMENT_STATUS.PUBLISHED];
  let limitClause = '';
  if (limit) {
    params.push(limit);
    limitClause = `LIMIT $${params.length}`;
  }
  const { rows } = await pool.query(
    `${SELECT_ANNOUNCEMENT} WHERE a.status = $1
     ORDER BY COALESCE(a.tanggal_publikasi, a.created_at::date) DESC, a.id DESC ${limitClause}`,
    params
  );
  return rows;
}

async function findById(id, db = pool) {
  const { rows } = await db.query(`${SELECT_ANNOUNCEMENT} WHERE a.id = $1`, [id]);
  return rows[0] || null;
}

async function create({ judul, isi, tanggalPublikasi, status, dibuatOleh }, db = pool) {
  const { rows } = await db.query(
    `INSERT INTO announcements (judul, isi, tanggal_publikasi, status, dibuat_oleh)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, judul, isi, tanggal_publikasi, status`,
    [judul, isi, tanggalPublikasi, status, dibuatOleh]
  );
  return rows[0];
}

async function update(id, { judul, isi, tanggalPublikasi, status }, db = pool) {
  const { rowCount } = await db.query(
    `UPDATE announcements
     SET judul = $2, isi = $3, tanggal_publikasi = $4, status = $5
     WHERE id = $1`,
    [id, judul, isi, tanggalPublikasi, status]
  );
  return rowCount > 0;
}

async function remove(id, db = pool) {
  const { rowCount } = await db.query('DELETE FROM announcements WHERE id = $1', [id]);
  return rowCount > 0;
}

module.exports = { list, listPublished, findById, create, update, remove };
