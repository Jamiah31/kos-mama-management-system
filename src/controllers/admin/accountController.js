const accountService = require('../../services/accountService');
const asyncHandler = require('../../utils/asyncHandler');
const { AppError } = require('../../utils/errors');
const { errorsOf } = require('../../validators/common');

const PENDING_PATH = '/admin/accounts/pending';

const listPending = asyncHandler(async (req, res) => {
  const accounts = await accountService.listPending();
  res.render('admin/accounts-pending', { title: 'Konfirmasi Akun', accounts });
});

// Menjalankan tindakan lalu kembali ke daftar dengan pesan sukses atau gagal.
const decide = (action, successMessage) =>
  asyncHandler(async (req, res) => {
    if (errorsOf(req).length) {
      req.flash('danger', 'Data tidak valid.');
      return res.redirect(PENDING_PATH);
    }
    try {
      await action(Number(req.params.id), req.body.alasan);
      req.flash('success', successMessage);
    } catch (err) {
      if (!(err instanceof AppError)) throw err;
      req.flash('danger', err.message);
    }
    res.redirect(PENDING_PATH);
  });

const approve = decide((id) => accountService.approve(id), 'Akun berhasil disetujui dan sekarang dapat digunakan.');
const reject = decide((id, reason) => accountService.reject(id, reason), 'Akun berhasil ditolak.');

const showCreate = (req, res) =>
  res.render('admin/account-new', { title: 'Buat Akun Penghuni', errors: [], old: {} });

const create = asyncHandler(async (req, res) => {
  const old = { ...req.body };
  delete old.password;
  const view = (status, errors) =>
    res.status(status).render('admin/account-new', { title: 'Buat Akun Penghuni', errors, old });

  const errors = errorsOf(req);
  if (errors.length) return view(400, errors);

  try {
    await accountService.createTenantAccount(req.body);
  } catch (err) {
    if (err instanceof AppError) return view(err.status, [{ msg: err.message }]);
    throw err;
  }
  req.flash('success', 'Akun penghuni berhasil dibuat dan langsung aktif.');
  res.redirect('/admin/dashboard');
});

module.exports = { listPending, approve, reject, showCreate, create };
