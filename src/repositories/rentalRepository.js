// Query SQL untuk tabel rental_records (sewa).
const pool = require('../config/db');
const { RENTAL_STATUS } = require('../constants');

async function insert(data, db) {
  const { rows } = await db.query(
    `INSERT INTO rental_records (tenant_id, room_id, tanggal_masuk, nominal_sewa, hari_jatuh_tempo, status)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, tenant_id, room_id, tanggal_masuk, nominal_sewa, hari_jatuh_tempo`,
    [data.tenantId, data.roomId, data.tanggalMasuk, data.nominalSewa, data.hariJatuhTempo, RENTAL_STATUS.ACTIVE]
  );
  return rows[0];
}

const SELECT_DETAIL = `
  SELECT rr.id, rr.tenant_id, rr.room_id, rr.tanggal_masuk, rr.tanggal_akhir, rr.nominal_sewa,
         rr.hari_jatuh_tempo, rr.status, r.kode_kamar, u.nama AS penghuni
  FROM rental_records rr
  JOIN rooms r ON r.id = rr.room_id
  JOIN tenants t ON t.id = rr.tenant_id
  JOIN users u ON u.id = t.user_id`;

async function findDetail(id) {
  const { rows } = await pool.query(`${SELECT_DETAIL} WHERE rr.id = $1`, [id]);
  return rows[0] || null;
}

async function findByIdForUpdate(id, db) {
  const { rows } = await db.query(
    'SELECT id, tenant_id, room_id, tanggal_masuk, status FROM rental_records WHERE id = $1 FOR UPDATE',
    [id]
  );
  return rows[0] || null;
}

async function listByTenant(tenantId) {
  const { rows } = await pool.query(
    `SELECT rr.id, rr.room_id, rr.tanggal_masuk, rr.tanggal_akhir, rr.nominal_sewa, rr.hari_jatuh_tempo, rr.status, r.kode_kamar
     FROM rental_records rr JOIN rooms r ON r.id = rr.room_id
     WHERE rr.tenant_id = $1 ORDER BY rr.tanggal_masuk DESC, rr.id DESC`,
    [tenantId]
  );
  return rows;
}

async function markEnded(id, tanggalAkhir, db) {
  await db.query('UPDATE rental_records SET status = $2, tanggal_akhir = $3 WHERE id = $1', [
    id, RENTAL_STATUS.ENDED, tanggalAkhir,
  ]);
}

module.exports = { insert, findDetail, findByIdForUpdate, listByTenant, markEnded };
