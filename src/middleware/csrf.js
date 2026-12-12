// Perlindungan CSRF: setiap form POST wajib membawa token rahasia milik sesi.
const crypto = require('crypto');
const { AppError } = require('../utils/errors');

function csrfProtection(req, res, next) {
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  }
  res.locals.csrfToken = req.session.csrfToken;

  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();

  const isMultipart = typeof req.is === 'function' && req.is('multipart/form-data');
  const sent = Buffer.from(
    String(
      (req.body && req.body._csrf) ||
        req.get('x-csrf-token') ||
        (isMultipart && req.query && req.query._csrf) ||
        ''
    )
  );
  const expected = Buffer.from(req.session.csrfToken);

  if (sent.length !== expected.length || !crypto.timingSafeEqual(sent, expected)) {
    return next(new AppError('Token keamanan tidak valid. Muat ulang halaman lalu coba lagi.', 403));
  }
  next();
}

module.exports = { csrfProtection };
