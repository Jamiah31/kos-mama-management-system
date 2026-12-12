// Query SQL untuk tabel bills (tagihan).
const pool = require('../config/db');
const { BILL_STATUS, RENTAL_STATUS } = require('../constants');

// Satu sewa hanya boleh punya satu tagihan per periode (UNIQUE di database).
// ON CONFLICT DO NOTHING membuat proses ini aman diulang. Mengembalikan true jika tagihan baru dibuat.
async function insertIfAbsent(bill, db = pool) {
  const { rowCount } = await db.query(
    `INSERT INTO bills (rental_id, periode_bulan, periode_tahun, nominal, tanggal_jatuh_tempo, status)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (rental_id, periode_bulan, periode_tahun) DO NOTHING`,
    [bill.rentalId, bill.bulan, bill.tahun, bill.nominal, bill.tanggalJatuhTempo, BILL_STATUS.UNPAID]
  );
  return rowCount > 0;
}

// Sewa aktif yang belum punya tagihan pada periode itu dan sudah masuk pada/ sebelum bulan tersebut.
async function listRentalsNeedingBill(tahun, bulan, db = pool) {
  const { rows } = await db.query(
    `SELECT rr.id, rr.nominal_sewa, rr.hari_jatuh_tempo
     FROM rental_records rr
     WHERE rr.status = $1
       AND rr.tanggal_masuk < (make_date($2::int, $3::int, 1) + INTERVAL '1 month')::date
       AND NOT EXISTS (
         SELECT 1 FROM bills b
         WHERE b.rental_id = rr.id AND b.periode_tahun = $2 AND b.periode_bulan = $3)
     ORDER BY rr.id`,
    [RENTAL_STATUS.ACTIVE, tahun, bulan]
  );
  return rows;
}

const SELECT_BILL = `
  SELECT b.id, b.rental_id, b.periode_bulan, b.periode_tahun, b.nominal, b.tanggal_jatuh_tempo, b.status,
         rr.tenant_id, r.kode_kamar, u.nama AS penghuni, t.kontak,
         p.id AS payment_id, p.tanggal_pembayaran
  FROM bills b
  JOIN rental_records rr ON rr.id = b.rental_id
  JOIN rooms r ON r.id = rr.room_id
  JOIN tenants t ON t.id = rr.tenant_id
  JOIN users u ON u.id = t.user_id
  LEFT JOIN payments p ON p.bill_id = b.id AND p.status = 'Valid'`;

// filter: { status, tahun, bulan, overdueBefore, limit }. Semua opsional.
async function list(filter = {}) {
  const where = [];
  const params = [];
  const add = (clause, value) => { params.push(value); where.push(clause.replace('?', `$${params.length}`)); };

  if (filter.status) add('b.status = ?', filter.status);
  if (filter.overdueBefore) {
    add('b.status = ?', BILL_STATUS.UNPAID);
    add('b.tanggal_jatuh_tempo < ?', filter.overdueBefore);
  } else if (filter.tahun && filter.bulan) {
    add('b.periode_tahun = ?', filter.tahun);
    add('b.periode_bulan = ?', filter.bulan);
  }
  let limit = '';
  if (filter.limit) { params.push(filter.limit); limit = `LIMIT $${params.length}`; }
  const { rows } = await pool.query(
    `${SELECT_BILL} ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY b.tanggal_jatuh_tempo ASC, r.kode_kamar ASC, b.id ASC ${limit}`,
    params
  );
  return rows;
}

// Jumlah tagihan belum dibayar yang jatuh temponya sebelum tanggal tertentu (terlambat).
async function countOverdue(beforeDate) {
  const { rows } = await pool.query(
    'SELECT COUNT(*)::int AS jumlah FROM bills WHERE status = $1 AND tanggal_jatuh_tempo < $2',
    [BILL_STATUS.UNPAID, beforeDate]
  );
  return rows[0].jumlah;
}

async function findById(id, db = pool) {
  const { rows } = await db.query(`${SELECT_BILL} WHERE b.id = $1`, [id]);
  return rows[0] || null;
}

// Mengunci baris tagihan agar dua pencatatan bersamaan tidak saling menimpa.
async function findByIdForUpdate(id, db) {
  const { rows } = await db.query(
    `SELECT id, rental_id, periode_bulan, periode_tahun, nominal, tanggal_jatuh_tempo, status
     FROM bills WHERE id = $1 FOR UPDATE`,
    [id]
  );
  return rows[0] || null;
}

async function setStatus(id, status, db) {
  await db.query('UPDATE bills SET status = $2 WHERE id = $1', [id, status]);
}

async function listByRental(rentalId) {
  const { rows } = await pool.query(
    `SELECT id, periode_bulan, periode_tahun, nominal, tanggal_jatuh_tempo, status
     FROM bills WHERE rental_id = $1 ORDER BY periode_tahun DESC, periode_bulan DESC`,
    [rentalId]
  );
  return rows;
}

async function listByTenant(tenantId) {
  const { rows } = await pool.query(
    `${SELECT_BILL} WHERE rr.tenant_id = $1 ORDER BY b.periode_tahun DESC, b.periode_bulan DESC`,
    [tenantId]
  );
  return rows;
}

async function countUnpaid() {
  const { rows } = await pool.query('SELECT COUNT(*)::int AS jumlah FROM bills WHERE status = $1', [BILL_STATUS.UNPAID]);
  return rows[0].jumlah;
}

module.exports = {
  insertIfAbsent, listRentalsNeedingBill, list, findById, findByIdForUpdate, setStatus,
  listByRental, listByTenant, countUnpaid, countOverdue,
};