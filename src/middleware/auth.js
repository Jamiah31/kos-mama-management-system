const { ForbiddenError } = require('../utils/errors');
const { homePathFor } = require('../utils/navigation');

// Pemeriksaan hak akses dilakukan di server, bukan hanya dengan menyembunyikan menu.
function requireLogin(req, res, next) {
  if (!req.session.user) {
    req.flash('warning', 'Silakan masuk terlebih dahulu.');
    return res.redirect('/login');
  }
  next();
}

function requireRole(role) {
  return (req, res, next) => {
    if (req.session.user.role !== role) return next(new ForbiddenError());
    next();
  };
}

function redirectIfLoggedIn(req, res, next) {
  const user = req.session.user;
  if (user) return res.redirect(homePathFor(user.role));
  next();
}

module.exports = { requireLogin, requireRole, redirectIfLoggedIn };
