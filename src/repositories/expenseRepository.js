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

module.exports = { insertFromMaintenance };
