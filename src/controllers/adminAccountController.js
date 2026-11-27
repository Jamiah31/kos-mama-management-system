const { validationResult } = require('express-validator');
const accountService = require('../services/accountService');
const userRepository = require('../repositories/userRepository');

function setFlash(req, type, text) {
  req.session.flash = { type, text };
}

async function listPending(req, res, next) {
  try {
    const accounts = await userRepository.listByStatus('Menunggu Konfirmasi');
    res.render('admin/accounts-pending', { title: 'Konfirmasi Akun', accounts });
  } catch (err) {
    next(err);
  }
}

async function approve(req, res, next) {
  if (!validationResult(req).isEmpty()) return res.redirect('/admin/accounts/pending');
  try {
    await accountService.approve(Number(req.params.id));
    setFlash(req, 'success', 'Akun berhasil disetujui dan sekarang dapat digunakan.');
  } catch (err) {
    if (!err.isUserError) return next(err);
    setFlash(req, 'danger', err.message);
  }
  res.redirect('/admin/accounts/pending');
}

async function reject(req, res, next) {
  if (!validationResult(req).isEmpty()) {
    setFlash(req, 'danger', 'Data penolakan tidak valid.');
    return res.redirect('/admin/accounts/pending');
  }
  try {
    await accountService.reject(Number(req.params.id), req.body.alasan);
    setFlash(req, 'success', 'Akun berhasil ditolak.');
  } catch (err) {
    if (!err.isUserError) return next(err);
    setFlash(req, 'danger', err.message);
  }
  res.redirect('/admin/accounts/pending');
}

function showCreate(req, res) {
  res.render('admin/account-new', { title: 'Buat Akun Penghuni', errors: [], old: {} });
}

async function postCreate(req, res, next) {
  const hasil = validationResult(req);
  const old = { ...req.body };
  delete old.password;

  if (!hasil.isEmpty()) {
    return res.status(400).render('admin/account-new', {
      title: 'Buat Akun Penghuni', errors: hasil.array(), old,
    });
  }

  try {
    await accountService.createTenantAccount(req.body);
    setFlash(req, 'success', 'Akun penghuni berhasil dibuat dan langsung aktif.');
    res.redirect('/admin/dashboard');
  } catch (err) {
    if (err.isUserError) {
      return res.status(400).render('admin/account-new', {
        title: 'Buat Akun Penghuni', errors: [{ msg: err.message }], old,
      });
    }
    next(err);
  }
}

module.exports = { listPending, approve, reject, showCreate, postCreate };