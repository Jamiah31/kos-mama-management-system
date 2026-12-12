const { body } = require('express-validator');
const { idParam } = require('./common');
const { MAINTENANCE_STATUS } = require('../constants');

const optionalIsoDate = (field, label) =>
  body(field).optional({ checkFalsy: true })
    .isISO8601({ strict: true, strictSeparator: true }).withMessage(`${label} tidak valid.`)
    .bail()
    .matches(/^\d{4}-\d{2}-\d{2}$/).withMessage(`${label} tidak valid.`);

const maintenanceRules = [
  body('judul').trim().notEmpty().withMessage('Judul / uraian pekerjaan wajib diisi.')
    .isLength({ max: 150 }).withMessage('Judul maksimal 150 karakter.'),
  body('deskripsi').optional({ checkFalsy: true }).trim()
    .isLength({ max: 2000 }).withMessage('Deskripsi maksimal 2000 karakter.'),
  body('complaint_id').optional({ checkFalsy: true }).isInt({ min: 1 }).withMessage('Keluhan terkait tidak valid.'),
  body('inventory_id').optional({ checkFalsy: true }).isInt({ min: 1 }).withMessage('Inventaris terkait tidak valid.'),
  body('room_id').optional({ checkFalsy: true }).isInt({ min: 1 }).withMessage('Kamar terkait tidak valid.'),
  body('tanggal_lapor').isISO8601({ strict: true, strictSeparator: true }).withMessage('Tanggal lapor tidak valid.')
    .bail()
    .matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('Tanggal lapor tidak valid.'),
  optionalIsoDate('tanggal_selesai', 'Tanggal selesai'),
  body('penanggung_jawab').optional({ checkFalsy: true }).trim()
    .isLength({ max: 100 }).withMessage('Penanggung jawab maksimal 100 karakter.'),
  body('biaya').optional({ checkFalsy: true })
    .isInt({ min: 0, max: 1000000000 }).withMessage('Biaya harus berupa angka rupiah tanpa titik.'),
  body('status').isIn(Object.values(MAINTENANCE_STATUS)).withMessage('Status maintenance tidak valid.'),
];

module.exports = { idParam, maintenanceRules };
