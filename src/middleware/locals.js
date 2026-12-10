// Data yang otomatis tersedia di semua tampilan EJS.
const { ROLE } = require('../constants');
const { formatRupiah } = require('../utils/money');
const { formatDate, isOverdue } = require('../utils/dates');

function locals(req, res, next) {
  res.locals.currentUser = req.session.user || null;
  res.locals.ROLE = ROLE;
  res.locals.rupiah = formatRupiah;
  res.locals.tanggal = formatDate;
  res.locals.isOverdue = isOverdue;
  next();
}

module.exports = { locals };
