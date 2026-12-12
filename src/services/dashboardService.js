// Menggabungkan data ringkasan untuk dashboard Admin dan Penghuni.
const userRepository = require('../repositories/userRepository');
const roomRepository = require('../repositories/roomRepository');
const tenantRepository = require('../repositories/tenantRepository');
const rentalRepository = require('../repositories/rentalRepository');
const billService = require('./billService');
const paymentService = require('./paymentService');
const kosProfileService = require('./kosProfileService');
const { ACCOUNT_STATUS, BILL_STATUS, PAYMENT_STATUS, RENTAL_STATUS } = require('../constants');
const { NotFoundError } = require('../utils/errors');

async function getAdminSummary(now = new Date()) {
  const [pending, tenants, rooms, unpaidBills, overdueCount, overdueBills, validPayments] = await Promise.all([
    userRepository.countTenantsByStatus(ACCOUNT_STATUS.PENDING),
    userRepository.countActiveTenants(),
    roomRepository.countSummary(),
    billService.countUnpaid(),
    billService.countOverdue(now),
    billService.listOverdue(5, now),
    paymentService.list(PAYMENT_STATUS.VALID),
  ]);
  return {
    pending,
    tenants,
    rooms,
    unpaidBills,
    overdueCount,
    overdueBills,
    recentPayments: validPayments.slice(0, 5),
  };
}

async function getTenantSummary(userId, now = new Date()) {
  const tenant = await tenantRepository.findByUserId(userId);
  if (!tenant) throw new NotFoundError('Data penghuni tidak ditemukan.');

  const [rentals, bills, payments, profile] = await Promise.all([
    rentalRepository.listByTenant(tenant.id),
    billService.listByTenant(tenant.id, now),
    paymentService.listByTenant(tenant.id),
    kosProfileService.get(),
  ]);

  const activeRental = rentals.find((r) => r.status === RENTAL_STATUS.ACTIVE) || null;
  const unpaidBills = bills.filter((b) => b.status === BILL_STATUS.UNPAID);
  const unpaidTotal = unpaidBills.reduce((sum, b) => sum + Number(b.nominal), 0);

  return {
    tenant,
    activeRental,
    bills,
    unpaidBills,
    unpaidTotal,
    recentPayments: payments.slice(0, 5),
    bank: kosProfileService.bankInfo(profile),
  };
}

module.exports = { getAdminSummary, getTenantSummary };
