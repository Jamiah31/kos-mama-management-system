const paymentService = require('../../services/paymentService');
const asyncHandler = require('../../utils/asyncHandler');
const { AppError, NotFoundError } = require('../../utils/errors');
const { errorsOf } = require('../../validators/common');
const { removeFile, sendUploadedFile } = require('../../middleware/upload');
const { PAYMENT_STATUS } = require('../../constants');

const FOLDER = 'payments';

// Mencatat pembayaran. Jika gagal, berkas yang sudah terunggah dihapus agar tidak jadi sampah.
const create = asyncHandler(async (req, res) => {
  const billId = Number(req.params.id);
  const back = (message) => {
    removeFile(FOLDER, req.file && req.file.filename);
    req.flash('danger', message);
    return res.redirect(`/admin/bills?pilih=${Number.isInteger(billId) ? billId : ''}`);
  };

  const errors = errorsOf(req);
  if (errors.length) return back(errors[0].msg);
  if (req.uploadError) return back(req.uploadError);

  try {
    await paymentService.record({
      billId,
      tanggal: req.body.tanggal_pembayaran,
      metode: req.body.metode,
      catatan: req.body.catatan,
      bukti: req.file ? req.file.filename : null,
      adminId: req.session.user.id,
    });
  } catch (err) {
    if (err instanceof AppError) return back(err.message);
    removeFile(FOLDER, req.file && req.file.filename);
    throw err;
  }
  req.flash('success', 'Pembayaran berhasil dicatat. Pemasukan sewa tercatat otomatis.');
  res.redirect('/admin/bills');
});

const STATUS_FILTERS = { valid: PAYMENT_STATUS.VALID, dibatalkan: PAYMENT_STATUS.CANCELLED };

const index = asyncHandler(async (req, res) => {
  const filter = STATUS_FILTERS[req.query.status] ? req.query.status : 'semua';
  const payments = await paymentService.list(STATUS_FILTERS[filter]);
  const pickedId = Number(req.query.pilih);
  const selected = payments.find((p) => Number(p.id) === pickedId && p.status === PAYMENT_STATUS.VALID) || null;
  res.render('admin/payments', { title: 'Pembayaran', payments, filter, selected });
});

const cancel = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const errors = errorsOf(req);
  const fail = (message) => { req.flash('danger', message); return res.redirect(`/admin/payments?pilih=${id}`); };
  if (errors.length) return fail(errors[0].msg);

  try {
    await paymentService.cancel({ paymentId: id, reason: req.body.alasan, adminId: req.session.user.id });
  } catch (err) {
    if (err instanceof AppError) return fail(err.message);
    throw err;
  }
  req.flash('success', 'Pembayaran dibatalkan. Pemasukan dibatalkan dan tagihan kembali Belum Dibayar.');
  res.redirect('/admin/payments');
});

const proof = asyncHandler(async (req, res, next) => {
  if (errorsOf(req).length) throw new NotFoundError('Bukti pembayaran tidak ditemukan.');
  const filename = await paymentService.getProofFile(Number(req.params.id));
  sendUploadedFile(res, FOLDER, filename, next);
});

module.exports = { create, index, cancel, proof };