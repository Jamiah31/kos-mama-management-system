const { body } = require('express-validator');
const { idParam } = require('./common');
const { PAYMENT_METHOD } = require('../constants');

const createPaymentRules = [
  idParam,
  body('tanggal_pembayaran').isISO8601({ strict: true, strictSeparator: true })
    .withMessage('Tanggal pembayaran tidak valid.')
    .bail()
    .matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('Tanggal pembayaran tidak valid.'),
  body('metode').isIn(Object.values(PAYMENT_METHOD)).withMessage('Pilih metode pembayaran (Transfer atau Tunai).'),
  body('catatan').optional({ checkFalsy: true }).trim().isLength({ max: 500 }).withMessage('Catatan maksimal 500 karakter.'),
];

const cancelPaymentRules = [
  idParam,
  body('alasan').trim().isLength({ min: 3, max: 500 }).withMessage('Alasan pembatalan wajib diisi (3 sampai 500 karakter).'),
];

module.exports = { idParam, createPaymentRules, cancelPaymentRules };