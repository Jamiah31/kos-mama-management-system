const { body } = require('express-validator');
const { PHONE_PATTERN } = require('./common');

const optionalText = (field, max, label) =>
  body(field).optional({ checkFalsy: true }).trim().isLength({ max }).withMessage(`${label} maksimal ${max} karakter.`);

const kosProfileRules = [
  body('nama_kos').trim().notEmpty().withMessage('Nama kos wajib diisi.')
    .isLength({ max: 100 }).withMessage('Nama kos maksimal 100 karakter.'),
  optionalText('alamat', 500, 'Alamat'),
  optionalText('deskripsi', 1000, 'Deskripsi'),
  optionalText('fasilitas_umum', 1000, 'Fasilitas umum'),
  body('kontak_wa').optional({ checkFalsy: true }).trim().matches(PHONE_PATTERN)
    .withMessage('Nomor WhatsApp tidak valid (8 sampai 20 digit).'),
  optionalText('nama_bank', 50, 'Nama bank'),
  body('no_rekening').optional({ checkFalsy: true }).trim().matches(/^[0-9\-\s]{5,50}$/)
    .withMessage('Nomor rekening hanya boleh berisi angka (5 sampai 50 karakter).'),
  optionalText('atas_nama_rekening', 100, 'Nama pemilik rekening'),
];

module.exports = { kosProfileRules };