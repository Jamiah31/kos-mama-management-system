const { body } = require('express-validator');
const { idParam } = require('./common');

const isoDate = (field, label) =>
  body(field).isISO8601({ strict: true, strictSeparator: true })
    .withMessage(`${label} tidak valid.`)
    .bail()
    .matches(/^\d{4}-\d{2}-\d{2}$/).withMessage(`${label} tidak valid.`);

const createRentalRules = [
  body('tenant_id').isInt({ min: 1 }).withMessage('Pilih penghuni.'),
  body('room_id').isInt({ min: 1 }).withMessage('Pilih kamar.'),
  isoDate('tanggal_masuk', 'Tanggal masuk'),
  body('nominal_sewa').isInt({ min: 0, max: 100000000 }).withMessage('Nominal sewa harus berupa angka rupiah tanpa titik.'),
  body('hari_jatuh_tempo').isInt({ min: 1, max: 31 }).withMessage('Tanggal jatuh tempo harus 1 sampai 31.'),
];

const endRentalRules = [
  idParam,
  body('tanggal_akhir').optional({ checkFalsy: true })
    .isISO8601({ strict: true, strictSeparator: true }).withMessage('Tanggal berakhir tidak valid.'),
];

module.exports = { idParam, createRentalRules, endRentalRules };
