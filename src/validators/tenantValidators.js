const { body } = require('express-validator');
const { PHONE_PATTERN, PHONE_MESSAGE, idParam } = require('./common');

const updateTenantRules = [
  idParam,
  body('nama').trim().notEmpty().withMessage('Nama wajib diisi.')
    .isLength({ max: 100 }).withMessage('Nama maksimal 100 karakter.'),
  body('email').trim().isEmail().withMessage('Format email tidak valid.')
    .isLength({ max: 150 }).withMessage('Email maksimal 150 karakter.'),
  body('kontak').trim().matches(PHONE_PATTERN).withMessage(PHONE_MESSAGE),
  body('alamat_asal').optional({ checkFalsy: true }).trim().isLength({ max: 500 }).withMessage('Alamat maksimal 500 karakter.'),
  body('nama_wali').optional({ checkFalsy: true }).trim().isLength({ max: 100 }).withMessage('Nama wali maksimal 100 karakter.'),
  body('kontak_wali').optional({ checkFalsy: true }).trim().matches(PHONE_PATTERN)
    .withMessage('Nomor HP wali tidak valid (8 sampai 20 digit).'),
  body('hubungan_wali').optional({ checkFalsy: true }).trim().isLength({ max: 50 }).withMessage('Hubungan wali maksimal 50 karakter.'),
];

module.exports = { idParam, updateTenantRules };
