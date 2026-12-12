const { body } = require('express-validator');
const { idParam } = require('./common');
const { COMPLAINT_CATEGORIES, COMPLAINT_STATUS } = require('../constants');

const createComplaintRules = [
  body('judul').trim().notEmpty().withMessage('Judul keluhan wajib diisi.')
    .isLength({ max: 150 }).withMessage('Judul maksimal 150 karakter.'),
  body('kategori').isIn(COMPLAINT_CATEGORIES).withMessage('Pilih kategori keluhan yang tersedia.'),
  body('lokasi_tipe').isIn(['kamar', 'umum']).withMessage('Pilih lokasi keluhan (kamar atau area umum).'),
  body('lokasi_detail').optional({ checkFalsy: true }).trim()
    .isLength({ max: 150 }).withMessage('Detail lokasi maksimal 150 karakter.'),
  body('deskripsi').trim().notEmpty().withMessage('Deskripsi keluhan wajib diisi.')
    .isLength({ max: 2000 }).withMessage('Deskripsi maksimal 2000 karakter.'),
];

const updateComplaintRules = [
  idParam,
  body('status').isIn(Object.values(COMPLAINT_STATUS)).withMessage('Status keluhan tidak valid.'),
  body('catatan_tindak_lanjut').optional({ checkFalsy: true }).trim()
    .isLength({ max: 1000 }).withMessage('Catatan tindak lanjut maksimal 1000 karakter.'),
];

module.exports = { idParam, createComplaintRules, updateComplaintRules };
