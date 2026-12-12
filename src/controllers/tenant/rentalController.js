const tenantRepository = require('../../repositories/tenantRepository');
const rentalRepository = require('../../repositories/rentalRepository');
const asyncHandler = require('../../utils/asyncHandler');
const { NotFoundError } = require('../../utils/errors');
const { RENTAL_STATUS } = require('../../constants');

const index = asyncHandler(async (req, res) => {
  const tenant = await tenantRepository.findByUserId(req.session.user.id);
  if (!tenant) throw new NotFoundError('Data penghuni tidak ditemukan.');

  const rentals = await rentalRepository.listByTenant(tenant.id);
  const activeRental = rentals.find((r) => r.status === RENTAL_STATUS.ACTIVE) || null;
  res.render('tenant/rental', { title: 'Informasi Sewa', tenant, activeRental, rentals });
});

module.exports = { index };
