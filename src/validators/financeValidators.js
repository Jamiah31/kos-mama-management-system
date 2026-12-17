const { body } = require('express-validator');
const { EXPENSE_CATEGORIES } = require('../constants');

const expenseRules = [
  body('tanggal')
    .isISO8601({ strict: true, strictSeparator: true }).withMessage('Tanggal pengeluaran tidak valid.')
    .bail()
    .matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('Tanggal pengeluaran tidak valid.'),
  body('kategori')
    .isIn(EXPENSE_CATEGORIES).withMessage('Kategori pengeluaran tidak valid.'),
  body('nominal')
    .isInt({ min: 0, max: 1000000000 }).withMessage('Nominal pengeluaran harus berupa angka rupiah tanpa titik.'),
  body('keterangan')
    .optional({ checkFalsy: true }).trim()
    .isLength({ max: 1000 }).withMessage('Keterangan maksimal 1000 karakter.'),
  body('maintenance_id')
    .optional({ checkFalsy: true })
    .isInt({ min: 1 }).withMessage('Data maintenance terkait tidak valid.'),
];

module.exports = { expenseRules };
