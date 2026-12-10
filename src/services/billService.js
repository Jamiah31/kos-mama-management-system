// Aturan bisnis tagihan. (Tagihan bulanan otomatis ditambahkan di langkah berikutnya.)
const billRepository = require('../repositories/billRepository');
const { periodOf, firstBillDueDate } = require('../utils/dates');

// Tagihan pertama dibuat saat sewa dibuat, pada periode bulan tanggal masuk (REQ-SRS-041).
// "db" adalah client transaksi sewa, sehingga sewa dan tagihan pertama tersimpan bersama.
async function createFirstBill(rental, db) {
  const { tahun, bulan } = periodOf(rental.tanggal_masuk);
  return billRepository.insertIfAbsent(
    {
      rentalId: rental.id,
      bulan,
      tahun,
      nominal: rental.nominal_sewa,
      tanggalJatuhTempo: firstBillDueDate(rental.tanggal_masuk, rental.hari_jatuh_tempo),
    },
    db
  );
}

module.exports = { createFirstBill };
