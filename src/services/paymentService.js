// Aturan bisnis pembayaran. Setiap perubahan (pembayaran, pemasukan, status tagihan) terjadi
// dalam SATU transaksi: semuanya tersimpan atau tidak sama sekali (REQ-SRS-013, 014, 015, 016).
const paymentRepository = require('../repositories/paymentRepository');
const billRepository = require('../repositories/billRepository');
const { BILL_STATUS, PAYMENT_STATUS, PAYMENT_METHOD } = require('../constants');
const { AppError, NotFoundError } = require('../utils/errors');
const { isUniqueViolation } = require('../utils/dbErrors');
const { withTransaction } = require('../utils/transaction');
const { todayISO, periodLabel } = require('../utils/dates');

const METHODS = Object.values(PAYMENT_METHOD);

// Mencatat pembayaran penuh untuk satu tagihan. Nominal SELALU diambil dari tagihan
// (pembayaran sebagian di luar ruang lingkup), bukan dari input pengguna.
async function record({ billId, tanggal, metode, catatan, bukti, adminId }, now = new Date()) {
  if (!METHODS.includes(metode)) throw new AppError('Metode pembayaran tidak valid.', 400);
  if (tanggal > todayISO(now)) throw new AppError('Tanggal pembayaran tidak boleh di masa depan.', 400);

  return withTransaction(async (client) => {
    const locked = await billRepository.findByIdForUpdate(billId, client);
    if (!locked) throw new NotFoundError('Tagihan tidak ditemukan.');
    if (locked.status !== BILL_STATUS.UNPAID) throw new AppError('Tagihan ini sudah dibayar.', 409);

    let payment;
    try {
      payment = await paymentRepository.insert(
        { billId, tanggal, nominal: locked.nominal, metode, bukti: bukti || null, catatan: catatan || null, adminId },
        client
      );
    } catch (err) {
      if (isUniqueViolation(err)) throw new AppError('Tagihan ini sudah dibayar.', 409);
      throw err;
    }

    const bill = await billRepository.findById(billId, client);
    await paymentRepository.insertIncome(
      {
        paymentId: payment.id,
        tanggal,
        nominal: locked.nominal,
        keterangan: `Sewa ${periodLabel(bill.periode_bulan, bill.periode_tahun)} - ${bill.penghuni} (Kamar ${bill.kode_kamar})`,
      },
      client
    );
    await billRepository.setStatus(billId, BILL_STATUS.PAID, client);
    return payment;
  });
}

// Pembatalan: pembayaran tidak dihapus. Statusnya Dibatalkan, pemasukan ikut dibatalkan,
// dan tagihan kembali Belum Dibayar agar pembayaran baru bisa dicatat.
// Urutan kunci selalu tagihan lalu pembayaran, sama seperti saat mencatat (mencegah deadlock).
async function cancel({ paymentId, reason, adminId }) {
  const text = String(reason || '').trim();
  if (text.length < 3) throw new AppError('Alasan pembatalan wajib diisi (minimal 3 karakter).', 400);

  const billId = await paymentRepository.findBillId(paymentId);
  if (!billId) throw new NotFoundError('Pembayaran tidak ditemukan.');

  return withTransaction(async (client) => {
    await billRepository.findByIdForUpdate(billId, client);
    const payment = await paymentRepository.findByIdForUpdate(paymentId, client);
    if (!payment) throw new NotFoundError('Pembayaran tidak ditemukan.');
    if (payment.status !== PAYMENT_STATUS.VALID) throw new AppError('Pembayaran ini sudah dibatalkan.', 409);

    await paymentRepository.markCancelled(paymentId, { reason: text, adminId }, client);
    await paymentRepository.cancelIncome(paymentId, client);
    await billRepository.setStatus(billId, BILL_STATUS.UNPAID, client);
  });
}

const list = (status) => paymentRepository.list(status || null);
const listByTenant = (tenantId) => paymentRepository.listByTenant(tenantId);

// Berkas bukti. Penghuni hanya boleh membuka bukti miliknya sendiri (REQ-SRS-031).
async function getProofFile(paymentId, { tenantId } = {}) {
  const payment = await paymentRepository.findById(paymentId);
  if (!payment || !payment.bukti_pembayaran) throw new NotFoundError('Bukti pembayaran tidak ditemukan.');
  if (tenantId !== undefined && Number(payment.tenant_id) !== Number(tenantId)) {
    throw new NotFoundError('Bukti pembayaran tidak ditemukan.');
  }
  return payment.bukti_pembayaran;
}

module.exports = { record, cancel, list, listByTenant, getProofFile };