const { body } = require('express-validator');
const { idParam } = require('./common');
const { ITEM_CONDITIONS } = require('../constants');

const inventoryRules = [
  body('nama_item').trim().notEmpty().withMessage('Nama item inventaris wajib diisi.')
    .isLength({ max: 100 }).withMessage('Nama item maksimal 100 karakter.'),
  body('kategori').optional({ checkFalsy: true }).trim()
    .isLength({ max: 50 }).withMessage('Kategori maksimal 50 karakter.'),
  body('jumlah').isInt({ min: 0, max: 100000 }).withMessage('Jumlah harus berupa angka bulat tidak negatif.'),
  body('room_id').optional({ checkFalsy: true }).isInt({ min: 1 }).withMessage('Kamar tidak valid.'),
  body('lokasi').optional({ checkFalsy: true }).trim()
    .isLength({ max: 100 }).withMessage('Lokasi maksimal 100 karakter.'),
  body('kondisi').isIn(ITEM_CONDITIONS).withMessage('Pilih kondisi barang yang valid.'),
  body('tanggal_beli').optional({ checkFalsy: true })
    .isISO8601({ strict: true, strictSeparator: true }).withMessage('Tanggal beli tidak valid.')
    .bail()
    .matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('Tanggal beli tidak valid.'),
  body('harga').optional({ checkFalsy: true })
    .isInt({ min: 0, max: 1000000000 }).withMessage('Harga harus berupa angka rupiah tanpa titik.'),
  body('catatan').optional({ checkFalsy: true }).trim()
    .isLength({ max: 1000 }).withMessage('Catatan maksimal 1000 karakter.'),
];

module.exports = { idParam, inventoryRules };
