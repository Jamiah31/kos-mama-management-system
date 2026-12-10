const authService = require('../services/authService');
const asyncHandler = require('../utils/asyncHandler');
const { AppError } = require('../utils/errors');
const { errorsOf } = require('../validators/common');
const { homePathFor } = require('../utils/navigation');
const { SESSION_COOKIE } = require('../config/session');

const callback = (fn) => new Promise((resolve, reject) => fn((err) => (err ? reject(err) : resolve())));

const showLogin = (req, res) => res.render('auth/login', { title: 'Masuk', errors: [], old: {} });
const showRegister = (req, res) => res.render('auth/register', { title: 'Daftar Akun', errors: [], old: {} });

const register = asyncHandler(async (req, res) => {
  const { nama, email, kontak } = req.body;
  const view = (status, errors) =>
    res.status(status).render('auth/register', { title: 'Daftar Akun', errors, old: { nama, email, kontak } });

  const errors = errorsOf(req);
  if (errors.length) return view(400, errors);

  try {
    await authService.register(req.body);
  } catch (err) {
    if (err instanceof AppError) return view(err.status, [{ msg: err.message }]);
    throw err;
  }
  req.flash('success', 'Pendaftaran berhasil. Akun Anda menunggu persetujuan Admin sebelum bisa digunakan.');
  res.redirect('/login');
});

const login = asyncHandler(async (req, res) => {
  const view = (status, errors) =>
    res.status(status).render('auth/login', { title: 'Masuk', errors, old: { email: req.body.email } });

  const errors = errorsOf(req);
  if (errors.length) return view(400, errors);

  let user;
  try {
    user = await authService.login(req.body.email, req.body.password);
  } catch (err) {
    if (err instanceof AppError) return view(err.status, [{ msg: err.message }]);
    throw err;
  }

  // ID sesi baru setelah login mencegah session fixation.
  await callback((done) => req.session.regenerate(done));
  req.session.user = user;
  await callback((done) => req.session.save(done));
  res.redirect(homePathFor(user.role));
});

const logout = asyncHandler(async (req, res) => {
  await callback((done) => req.session.destroy(done));
  res.clearCookie(SESSION_COOKIE);
  res.redirect('/login');
});

module.exports = { showLogin, showRegister, register, login, logout };
