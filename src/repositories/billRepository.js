// Query SQL untuk tabel bills (tagihan).
const pool = require('../config/db');
const { BILL_STATUS } = require('../constants');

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

async function listByRental(rentalId) {
  const { rows } = await pool.query(
    `SELECT id, periode_bulan, periode_tahun, nominal, tanggal_jatuh_tempo, status
     FROM bills WHERE rental_id = $1 ORDER BY periode_tahun DESC, periode_bulan DESC`,
    [rentalId]
  );
  return rows;
}

module.exports = { insertIfAbsent, listByRental };
