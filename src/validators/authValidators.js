const { body } = require('express-validator');
const { PHONE_PATTERN, PHONE_MESSAGE } = require('./common');

const registerRules = [
  body('nama').trim().notEmpty().withMessage('Nama wajib diisi.')
    .isLength({ max: 100 }).withMessage('Nama maksimal 100 karakter.'),
  body('email').trim().isEmail().withMessage('Format email tidak valid.'),
  body('kontak').trim().matches(PHONE_PATTERN).withMessage(PHONE_MESSAGE),
  body('password').isLength({ min: 8 }).withMessage('Kata sandi minimal 8 karakter.'),
  body('konfirmasi_password')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Konfirmasi kata sandi tidak sama.'),
];

const loginRules = [
  body('email').trim().isEmail().withMessage('Format email tidak valid.'),
  body('password').notEmpty().withMessage('Kata sandi wajib diisi.'),
];

module.exports = { registerRules, loginRules };
