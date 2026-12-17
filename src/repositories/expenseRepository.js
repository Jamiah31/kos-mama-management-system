// Query SQL untuk tabel expenses (pengeluaran).
const pool = require('../config/db');
const { EXPENSE_CATEGORIES } = require('../constants');

const REPAIR_CATEGORY = EXPENSE_CATEGORIES.find((c) => c === 'Perbaikan') || 'Perbaikan';

// Mencatat pengeluaran otomatis dari maintenance yang selesai berbiaya (REQ-SRS-023).
// Indeks unik parsial pada maintenance_id mencegah pencatatan ganda.
async function insertFromMaintenance({ tanggal, nominal, keterangan, maintenanceId, adminId }, db = pool) {
  const { rowCount } = await db.query(
    `INSERT INTO expenses (tanggal, kategori, nominal, keterangan, maintenance_id, dicatat_oleh)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (maintenance_id) WHERE maintenance_id IS NOT NULL DO NOTHING`,
    [tanggal, REPAIR_CATEGORY, nominal, keterangan, maintenanceId, adminId]
  );
  return rowCount > 0;
}

async function create({ tanggal, kategori, nominal, keterangan, maintenanceId, adminId }, db = pool) {
  const { rows } = await db.query(
    `INSERT INTO expenses (tanggal, kategori, nominal, keterangan, maintenance_id, dicatat_oleh)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, tanggal, kategori, nominal, keterangan, maintenance_id`,
    [tanggal, kategori, nominal, keterangan, maintenanceId || null, adminId]
  );
  return rows[0];
}

async function existsForMaintenance(maintenanceId, db = pool) {
  const { rowCount } = await db.query(
    'SELECT 1 FROM expenses WHERE maintenance_id = $1',
    [maintenanceId]
  );
  return rowCount > 0;
}

async function listByRange(fromDate, toDate, db = pool) {
  const { rows } = await db.query(
    `SELECT e.id, e.tanggal, e.kategori, e.nominal, e.keterangan, e.maintenance_id, e.created_at,
            m.judul AS maintenance_judul, u.nama AS dicatat_oleh_nama
     FROM expenses e
     LEFT JOIN maintenance m ON m.id = e.maintenance_id
     JOIN users u ON u.id = e.dicatat_oleh
     WHERE e.tanggal BETWEEN $1 AND $2
     ORDER BY e.tanggal DESC, e.id DESC`,
    [fromDate, toDate]
  );
  return rows;
}

async function sumByRange(fromDate, toDate, db = pool) {
  const { rows } = await db.query(
    'SELECT COALESCE(SUM(nominal), 0)::numeric(12,2) AS total FROM expenses WHERE tanggal BETWEEN $1 AND $2',
    [fromDate, toDate]
  );
  return rows[0].total;
}

module.exports = { insertFromMaintenance, create, existsForMaintenance, listByRange, sumByRange };
