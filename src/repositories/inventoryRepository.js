// Query SQL untuk tabel inventory (inventaris / fasilitas).
const pool = require('../config/db');
const { likePattern } = require('../utils/sql');

const SELECT_INVENTORY = `
  SELECT i.id, i.room_id, i.nama_item, i.kategori, i.jumlah, i.lokasi, i.kondisi,
         i.tanggal_beli, i.harga, i.catatan, i.created_at, i.updated_at,
         r.kode_kamar
  FROM inventory i
  LEFT JOIN rooms r ON r.id = i.room_id`;

async function list({ keyword, kondisi } = {}) {
  const where = [];
  const params = [];
  const add = (clause, value) => {
    params.push(value);
    where.push(clause.replaceAll('?', `$${params.length}`));
  };

  const pattern = likePattern(keyword);
  if (pattern) add('(i.nama_item ILIKE ? OR i.kategori ILIKE ? OR i.lokasi ILIKE ? OR r.kode_kamar ILIKE ?)', pattern);
  if (kondisi) add('i.kondisi = ?', kondisi);

  const { rows } = await pool.query(
    `${SELECT_INVENTORY} ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY i.nama_item ASC, i.id ASC`,
    params
  );
  return rows;
}

async function findById(id, db = pool) {
  const { rows } = await db.query(`${SELECT_INVENTORY} WHERE i.id = $1`, [id]);
  return rows[0] || null;
}

async function create(data, db = pool) {
  const { rows } = await db.query(
    `INSERT INTO inventory (room_id, nama_item, kategori, jumlah, lokasi, kondisi, tanggal_beli, harga, catatan)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING id`,
    [data.roomId, data.namaItem, data.kategori, data.jumlah, data.lokasi, data.kondisi, data.tanggalBeli, data.harga, data.catatan]
  );
  return rows[0];
}

async function update(id, data, db = pool) {
  const { rowCount } = await db.query(
    `UPDATE inventory
     SET room_id = $2, nama_item = $3, kategori = $4, jumlah = $5, lokasi = $6,
         kondisi = $7, tanggal_beli = $8, harga = $9, catatan = $10
     WHERE id = $1`,
    [id, data.roomId, data.namaItem, data.kategori, data.jumlah, data.lokasi, data.kondisi, data.tanggalBeli, data.harga, data.catatan]
  );
  return rowCount > 0;
}

async function countSummary(db = pool) {
  const { rows } = await db.query(
    `SELECT
       COUNT(*)::int AS total,
       COUNT(*) FILTER (WHERE kondisi <> 'Baik')::int AS perlu_perhatian
     FROM inventory`
  );
  return rows[0];
}

module.exports = { list, findById, create, update, countSummary };
