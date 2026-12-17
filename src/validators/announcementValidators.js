const { body } = require('express-validator');
const { idParam } = require('./common');
const { ANNOUNCEMENT_STATUS } = require('../constants');

const announcementRules = [
  body('judul').trim().notEmpty().withMessage('Judul pengumuman wajib diisi.')
    .isLength({ max: 150 }).withMessage('Judul maksimal 150 karakter.'),
  body('isi').trim().notEmpty().withMessage('Isi pengumuman wajib diisi.')
    .isLength({ max: 5000 }).withMessage('Isi pengumuman maksimal 5000 karakter.'),
  body('status').isIn(Object.values(ANNOUNCEMENT_STATUS)).withMessage('Status pengumuman tidak valid.'),
  body('tanggal_publikasi').optional({ checkFalsy: true })
    .isISO8601({ strict: true, strictSeparator: true }).withMessage('Tanggal publikasi tidak valid.')
    .bail()
    .matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('Tanggal publikasi tidak valid.'),
];

module.exports = { idParam, announcementRules };
