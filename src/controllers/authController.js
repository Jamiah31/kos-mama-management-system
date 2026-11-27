const { validationResult } = require('express-validator');
const authService = require('../services/authService');

function showLogin(req, res) {
  res.render('auth/login', { title: 'Masuk', errors: [], old: {} });
}

function showRegister(req, res) {
  res.render('auth/register', { title: 'Daftar Akun', errors: [], old: {} });
}

async function postRegister(req, res, next) {
  const hasil = validationResult(req);
  const old = { nama: req.body.nama, email: req.body.email, kontak: req.body.kontak };

  if (!hasil.isEmpty()) {
    return res.status(400).render('auth/register', {
      title: 'Daftar Akun', errors: hasil.array(), old,
    });
  }

  try {
    await authService.register(req.body);
    req.session.flash = {
      type: 'success',
      text: 'Pendaftaran berhasil. Akun Anda menunggu persetujuan Admin sebelum bisa digunakan.',
    };
    res.redirect('/login');
  } catch (err) {
    if (err.isUserError) {
      return res.status(400).render('auth/register', {
        title: 'Daftar Akun', errors: [{ msg: err.message }], old,
      });
    }
    next(err);
  }
}

async function postLogin(req, res, next) {
  const hasil = validationResult(req);
  const old = { email: req.body.email };

  if (!hasil.isEmpty()) {
    return res.status(400).render('auth/login', {
      title: 'Masuk', errors: hasil.array(), old,
    });
  }

  try {
    const user = await authService.login(req.body.email, req.body.password);

    // regenerate: buat ID sesi baru agar aman dari session fixation
    req.session.regenerate((err) => {
      if (err) return next(err);
      req.session.user = user;
      req.session.save((err2) => {
        if (err2) return next(err2);
        res.redirect(user.role === 'admin' ? '/admin/dashboard' : '/tenant/dashboard');
      });
    });
  } catch (err) {
    if (err.isUserError) {
      return res.status(401).render('auth/login', {
        title: 'Masuk', errors: [{ msg: err.message }], old,
      });
    }
    next(err);
  }
}

function postLogout(req, res, next) {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('connect.sid');
    res.redirect('/login');
  });
}

module.exports = { showLogin, showRegister, postRegister, postLogin, postLogout };