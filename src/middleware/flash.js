// Pesan sekali tampil (sukses atau gagal) yang bertahan sampai halaman berikutnya.
// Pemakaian di controller: req.flash('success', 'Data disimpan.')
function flash(req, res, next) {
  res.locals.flash = req.session.flash || null;
  delete req.session.flash;
  req.flash = (type, text) => {
    req.session.flash = { type, text };
  };
  next();
}

module.exports = { flash };
