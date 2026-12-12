const tenantRepository = require('../../repositories/tenantRepository');
const paymentService = require('../../services/paymentService');
const asyncHandler = require('../../utils/asyncHandler');
const { NotFoundError } = require('../../utils/errors');
const { errorsOf } = require('../../validators/common');
const { sendUploadedFile } = require('../../middleware/upload');

const FOLDER = 'payments';

const index = asyncHandler(async (req, res) => {
  const tenant = await tenantRepository.findByUserId(req.session.user.id);
  if (!tenant) throw new NotFoundError('Data penghuni tidak ditemukan.');

  const payments = await paymentService.listByTenant(tenant.id);
  res.render('tenant/payments', { title: 'Riwayat Pembayaran', payments });
});

const proof = asyncHandler(async (req, res, next) => {
  if (errorsOf(req).length) throw new NotFoundError('Bukti pembayaran tidak ditemukan.');

  const tenant = await tenantRepository.findByUserId(req.session.user.id);
  if (!tenant) throw new NotFoundError('Data penghuni tidak ditemukan.');

  const filename = await paymentService.getProofFile(Number(req.params.id), { tenantId: tenant.id });
  sendUploadedFile(res, FOLDER, filename, next);
});

module.exports = { index, proof };
