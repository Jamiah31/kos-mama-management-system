const { body } = require('express-validator');
const { PHONE_PATTERN, PHONE_MESSAGE, idParam } = require('./common');

const approveRules = [idParam];

const rejectRules = [
  idParam,
  body('alasan').optional({ checkFalsy: true }).trim()
    .isLength({ max: 255 }).withMessage('Alasan maksimal 255 karakter.'),
];

const createAccountRules = [
  body('nama').trim().notEmpty().withMessage('Nama wajib diisi.')
    .isLength({ max: 100 }).withMessage('Nama maksimal 100 karakter.'),
  body('email').trim().isEmail().withMessage('Format email tidak valid.'),
  body('kontak').trim().matches(PHONE_PATTERN).withMessage(PHONE_MESSAGE),
  body('password').isLength({ min: 8 }).withMessage('Kata sandi minimal 8 karakter.'),
  body('alamat_asal').optional({ checkFalsy: true }).trim().isLength({ max: 500 }),
  body('nama_wali').optional({ checkFalsy: true }).trim().isLength({ max: 100 }),
  body('kontak_wali').optional({ checkFalsy: true }).trim().matches(PHONE_PATTERN)
    .withMessage('Nomor HP wali tidak valid (8 sampai 20 digit).'),
  body('hubungan_wali').optional({ checkFalsy: true }).trim().isLength({ max: 50 }),
];

module.exports = { approveRules, rejectRules, createAccountRules };
