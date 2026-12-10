const { body, param } = require('express-validator');

const idParam = param('id').isInt({ min: 1 });

const roomRules = [
  body('kode_kamar').trim().notEmpty().withMessage('Kode kamar wajib diisi.')
    .isLength({ max: 20 }).withMessage('Kode kamar maksimal 20 karakter.'),
  body('harga_sewa').isInt({ min: 0, max: 100000000 })
    .withMessage('Harga sewa harus berupa angka rupiah tanpa titik.'),
  body('keterangan').optional({ checkFalsy: true }).trim()
    .isLength({ max: 500 }).withMessage('Keterangan maksimal 500 karakter.'),
];

module.exports = { idParam, roomRules };