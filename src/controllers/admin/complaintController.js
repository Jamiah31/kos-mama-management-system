const complaintService = require('../../services/complaintService');
const asyncHandler = require('../../utils/asyncHandler');
const { AppError, NotFoundError } = require('../../utils/errors');
const { errorsOf } = require('../../validators/common');
const { sendUploadedFile } = require('../../middleware/upload');
const { COMPLAINT_STATUS } = require('../../constants');

const FOLDER = 'complaints';
const FILTERS = ['semua', 'baru', 'diproses', 'selesai'];

const index = asyncHandler(async (req, res) => {
  const filter = FILTERS.includes(req.query.status) ? req.query.status : 'semua';
  const complaints = await complaintService.list(filter);

  const pickedId = Number(req.query.pilih);
  let selected = null;
  if (Number.isInteger(pickedId) && pickedId > 0) {
    selected = complaints.find((c) => Number(c.id) === pickedId) || null;
    if (!selected) {
      try { selected = await complaintService.getDetail(pickedId); } catch (err) { if (!(err instanceof NotFoundError)) throw err; }
    }
  }

  res.render('admin/complaints', {
    title: 'Keluhan',
    complaints,
    selected,
    filter,
    statuses: Object.values(COMPLAINT_STATUS),
  });
});

const update = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const errors = errorsOf(req);
  if (errors.length) {
    req.flash('danger', errors[0].msg);
    return res.redirect(`/admin/complaints?pilih=${Number.isInteger(id) ? id : ''}`);
  }

  try {
    await complaintService.updateStatus(id, {
      status: req.body.status,
      catatan: req.body.catatan_tindak_lanjut,
    });
    req.flash('success', 'Status keluhan berhasil diperbarui.');
  } catch (err) {
    if (!(err instanceof AppError)) throw err;
    req.flash('danger', err.message);
  }
  res.redirect(`/admin/complaints?pilih=${id}`);
});

const photo = asyncHandler(async (req, res, next) => {
  if (errorsOf(req).length) throw new NotFoundError('Foto keluhan tidak ditemukan.');
  const filename = await complaintService.getPhotoFile(Number(req.params.id));
  sendUploadedFile(res, FOLDER, filename, next);
});

module.exports = { index, update, photo };
