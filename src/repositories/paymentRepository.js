// Query SQL untuk tabel payments dan income_transactions.
// Pembayaran tidak pernah dihapus, hanya dibatalkan (REQ-SRS-015, 016).
const pool = require('../config/db');
const { PAYMENT_STATUS } = require('../constants');

async function insert(p, db) {
  const { rows } = await db.query(
    `INSERT INTO payments (bill_id, tanggal_pembayaran, nominal, metode, bukti_pembayaran, catatan, status, dicatat_oleh)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING id, bill_id, tanggal_pembayaran, nominal`,
    [p.billId, p.tanggal, p.nominal, p.metode, p.bukti, p.catatan, PAYMENT_STATUS.VALID, p.adminId]
  );
  return rows[0];
}

async function insertIncome(i, db) {
  await db.query(
    `INSERT INTO income_transactions (payment_id, tanggal, nominal, keterangan, status)
     VALUES ($1, $2, $3, $4, $5)`,
    [i.paymentId, i.tanggal, i.nominal, i.keterangan, PAYMENT_STATUS.VALID]
  );
}

async function findBillId(id, db = pool) {
  const { rows } = await db.query('SELECT bill_id FROM payments WHERE id = $1', [id]);
  return rows[0] ? rows[0].bill_id : null;
}

async function findByIdForUpdate(id, db) {
  const { rows } = await db.query(
    'SELECT id, bill_id, status, tanggal_pembayaran, nominal FROM payments WHERE id = $1 FOR UPDATE',
    [id]
  );
  return rows[0] || null;
}

// Hanya mengubah pembayaran yang MASIH Valid (aman jika tombol diklik dua kali).
async function markCancelled(id, { reason, adminId }, db) {
  const { rowCount } = await db.query(
    `UPDATE payments
     SET status = $2, alasan_pembatalan = $3, dibatalkan_oleh = $4, dibatalkan_pada = NOW()
     WHERE id = $1 AND status = $5`,
    [id, PAYMENT_STATUS.CANCELLED, reason, adminId, PAYMENT_STATUS.VALID]
  );
  return rowCount > 0;
}

async function cancelIncome(paymentId, db) {
  await db.query('UPDATE income_transactions SET status = $2 WHERE payment_id = $1', [paymentId, PAYMENT_STATUS.CANCELLED]);
}

const SELECT_PAYMENT = `
  SELECT p.id, p.bill_id, p.tanggal_pembayaran, p.nominal, p.metode, p.bukti_pembayaran, p.catatan,
         p.status, p.alasan_pembatalan, p.dibatalkan_pada,
         b.periode_bulan, b.periode_tahun, rr.tenant_id, r.kode_kamar, u.nama AS penghuni
  FROM payments p
  JOIN bills b ON b.id = p.bill_id
  JOIN rental_records rr ON rr.id = b.rental_id
  JOIN rooms r ON r.id = rr.room_id
  JOIN tenants t ON t.id = rr.tenant_id
  JOIN users u ON u.id = t.user_id`;

async function list(status) {
  const { rows } = await pool.query(
    `${SELECT_PAYMENT} ${status ? 'WHERE p.status = $1' : ''}
     ORDER BY p.tanggal_pembayaran DESC, p.id DESC`,
    status ? [status] : []
  );
  return rows;
}

async function findById(id) {
  const { rows } = await pool.query(`${SELECT_PAYMENT} WHERE p.id = $1`, [id]);
  return rows[0] || null;
}

async function listByTenant(tenantId) {
  const { rows } = await pool.query(
    `${SELECT_PAYMENT} WHERE rr.tenant_id = $1 ORDER BY p.tanggal_pembayaran DESC, p.id DESC`,
    [tenantId]
  );
  return rows;
}

// Laporan keuangan hanya menghitung pemasukan berstatus Valid (REQ-SRS-024).
async function listValidIncomeByRange(fromDate, toDate, db = pool) {
  const { rows } = await db.query(
    `SELECT it.id, it.payment_id, it.tanggal, it.kategori, it.nominal, it.keterangan, it.status,
            p.metode, p.bill_id
     FROM income_transactions it
     JOIN payments p ON p.id = it.payment_id
     WHERE it.status = $1 AND it.tanggal BETWEEN $2 AND $3
     ORDER BY it.tanggal DESC, it.id DESC`,
    [PAYMENT_STATUS.VALID, fromDate, toDate]
  );
  return rows;
}

async function sumValidIncomeByRange(fromDate, toDate, db = pool) {
  const { rows } = await db.query(
    `SELECT COALESCE(SUM(nominal), 0)::numeric(12,2) AS total
     FROM income_transactions
     WHERE status = $1 AND tanggal BETWEEN $2 AND $3`,
    [PAYMENT_STATUS.VALID, fromDate, toDate]
  );
  return rows[0].total;
}

module.exports = {
  insert, insertIncome, findBillId, findByIdForUpdate, markCancelled, cancelIncome, list, findById, listByTenant,
  listValidIncomeByRange, sumValidIncomeByRange,
};