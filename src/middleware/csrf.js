const crypto = require('crypto');

function csrfProtection(req, res, next) {
  // Buat token sekali per sesi
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  }
  res.locals.csrfToken = req.session.csrfToken;

  // Permintaan yang hanya membaca tidak perlu dicek
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();

  const dikirim = (req.body && req.body._csrf) || req.get('x-csrf-token') || '';
  const a = Buffer.from(String(dikirim));
  const b = Buffer.from(req.session.csrfToken);

  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(403).render('error', {
      title: 'Permintaan ditolak',
      message: 'Token keamanan tidak valid. Muat ulang halaman lalu coba lagi.',
    });
  }
  next();
}

module.exports = { csrfProtection };