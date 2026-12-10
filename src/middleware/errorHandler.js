const { AppError } = require('../utils/errors');

function notFound(req, res) {
  res.status(404).render('error', { title: 'Tidak ditemukan', message: 'Halaman tidak ditemukan.' });
}

// Detail teknis hanya dicatat di server, tidak pernah ditampilkan ke pengguna.
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof AppError) {
    return res.status(err.status).render('error', { title: 'Permintaan tidak dapat diproses', message: err.message });
  }

  console.error(err);
  res.status(500).render('error', { title: 'Terjadi kesalahan', message: 'Terjadi kesalahan pada server. Coba lagi nanti.' });
}

module.exports = { notFound, errorHandler };
