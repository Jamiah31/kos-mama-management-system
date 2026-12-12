const tenantRepository = require('../../repositories/tenantRepository');
const rentalRepository = require('../../repositories/rentalRepository');
const complaintService = require('../../services/complaintService');
const asyncHandler = require('../../utils/asyncHandler');
const { AppError, NotFoundError } = require('../../utils/errors');
const { errorsOf } = require('../../validators/common');
const { removeFile, sendUploadedFile } = require('../../middleware/upload');
const { COMPLAINT_CATEGORIES, RENTAL_STATUS } = require('../../constants');

const FOLDER = 'complaints';

async function getTenantOrThrow(userId) {
  const tenant = await tenantRepository.findByUserId(userId);
  if (!tenant) throw new NotFoundError('Data penghuni tidak ditemukan.');
  return tenant;
}

async function renderIndex(res, tenant, extra = {}) {
  const [complaints, rentals] = await Promise.all([
    complaintService.listByTenant(tenant.id),
    rentalRepository.listByTenant(tenant.id),
  ]);
  const activeRental = rentals.find((r) => r.status === RENTAL_STATUS.ACTIVE) || null;
  res.status(extra.status || 200).render('tenant/complaints', {
    title: 'Keluhan Saya',
    complaints,
    activeRental,
    categories: COMPLAINT_CATEGORIES,
    errors: [],
    old: {},
    ...extra,
  });
}

const index = asyncHandler(async (req, res) => {
  const tenant = await getTenantOrThrow(req.session.user.id);
  await renderIndex(res, tenant);
});

const create = asyncHandler(async (req, res) => {
  const tenant = await getTenantOrThrow(req.session.user.id);
  const fail = (status, errors) => {
    removeFile(FOLDER, req.file && req.file.filename);
    return renderIndex(res, tenant, { status, errors, old: req.body });
  };

  const errors = errorsOf(req);
  if (req.uploadError) errors.push({ msg: req.uploadError });
  if (errors.length) return fail(400, errors);

  try {
    await complaintService.submit({
      tenantId: tenant.id,
      judul: req.body.judul,
      kategori: req.body.kategori,
      lokasiTipe: req.body.lokasi_tipe,
      lokasiDetail: req.body.lokasi_detail,
      deskripsi: req.body.deskripsi,
      foto: req.file ? req.file.filename : null,
    });
  } catch (err) {
    if (err instanceof AppError) return fail(err.status, [{ msg: err.message }]);
    removeFile(FOLDER, req.file && req.file.filename);
    throw err;
  }

  req.flash('success', 'Keluhan berhasil dikirim dan berstatus Baru.');
  res.redirect('/tenant/complaints');
});

const photo = asyncHandler(async (req, res, next) => {
  if (errorsOf(req).length) throw new NotFoundError('Foto keluhan tidak ditemukan.');
  const tenant = await getTenantOrThrow(req.session.user.id);
  const filename = await complaintService.getPhotoFile(Number(req.params.id), { tenantId: tenant.id });
  sendUploadedFile(res, FOLDER, filename, next);
});

module.exports = { index, create, photo };
