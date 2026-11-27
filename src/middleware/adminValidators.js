const { body, param } = require('express-validator');

const idParam = param('id').isInt({ min: 1 });

const rejectRules = [
  idParam,
  body('alasan').optional({ checkFalsy: true }).trim()
    .isLength({ max: 255 }).withMessage('Alasan maksimal 255 karakter.'),
];

const approveRules = [idParam];

const createAccountRules = [
  body('nama').trim().notEmpty().withMessage('Nama wajib diisi.')
    .isLength({ max: 100 }).withMessage('Nama maksimal 100 karakter.'),
  body('email').trim().isEmail().withMessage('Format email tidak valid.'),
  body('kontak').trim()
    .matches(/^[0-9+\-\s]{8,20}$/).withMessage('Nomor HP tidak valid (8-20 digit).'),
  body('password').isLength({ min: 8 }).withMessage('Kata sandi minimal 8 karakter.'),
  body('alamat_asal').optional({ checkFalsy: true }).trim().isLength({ max: 500 }),
  body('nama_wali').optional({ checkFalsy: true }).trim().isLength({ max: 100 }),
  body('kontak_wali').optional({ checkFalsy: true }).trim()
    .matches(/^[0-9+\-\s]{8,20}$/).withMessage('Nomor HP wali tidak valid (8-20 digit).'),
  body('hubungan_wali').optional({ checkFalsy: true }).trim().isLength({ max: 50 }),
];

module.exports = { approveRules, rejectRules, createAccountRules };