const tenantRepository = require('../../repositories/tenantRepository');
const billService = require('../../services/billService');
const kosProfileService = require('../../services/kosProfileService');
const asyncHandler = require('../../utils/asyncHandler');
const { NotFoundError } = require('../../utils/errors');

const index = asyncHandler(async (req, res) => {
  const tenant = await tenantRepository.findByUserId(req.session.user.id);
  if (!tenant) throw new NotFoundError('Data penghuni tidak ditemukan.');

  const [bills, profile] = await Promise.all([
    billService.listByTenant(tenant.id),
    kosProfileService.get(),
  ]);

  res.render('tenant/bills', {
    title: 'Tagihan Saya',
    bills,
    bank: kosProfileService.bankInfo(profile),
    kontakWa: profile.kontak_wa,
  });
});

module.exports = { index };
