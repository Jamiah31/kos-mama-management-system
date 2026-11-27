function requireLogin(req, res, next) {
  if (!req.session.user) {
    req.session.flash = { type: 'warning', text: 'Silakan masuk terlebih dahulu.' };
    return res.redirect('/login');
  }
  next();
}

function requireRole(role) {
  return (req, res, next) => {
    if (req.session.user.role !== role) {
      return res.status(403).render('error', {
        title: 'Akses ditolak',
        message: 'Anda tidak memiliki hak akses ke halaman ini.',
      });
    }
    next();
  };
}

function redirectIfLoggedIn(req, res, next) {
  const user = req.session.user;
  if (user) {
    return res.redirect(user.role === 'admin' ? '/admin/dashboard' : '/tenant/dashboard');
  }
  next();
}

module.exports = { requireLogin, requireRole, redirectIfLoggedIn };