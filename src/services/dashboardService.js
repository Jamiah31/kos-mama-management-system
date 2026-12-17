// Menggabungkan data ringkasan untuk dashboard Admin dan Penghuni (REQ-SRS-026, 027).
const userRepository = require('../repositories/userRepository');
const roomRepository = require('../repositories/roomRepository');
const tenantRepository = require('../repositories/tenantRepository');
const rentalRepository = require('../repositories/rentalRepository');
const complaintRepository = require('../repositories/complaintRepository');
const maintenanceRepository = require('../repositories/maintenanceRepository');
const inventoryRepository = require('../repositories/inventoryRepository');
const billService = require('./billService');
const paymentService = require('./paymentService');
const financeService = require('./financeService');
const announcementService = require('./announcementService');
const accountService = require('./accountService');
const kosProfileService = require('./kosProfileService');
const { ACCOUNT_STATUS, BILL_STATUS, PAYMENT_STATUS, RENTAL_STATUS, COMPLAINT_STATUS } = require('../constants');
const { NotFoundError } = require('../utils/errors');

async function getAdminSummary(now = new Date()) {
  const [
    pending,
    tenants,
    rooms,
    unpaidBills,
    overdueCount,
    overdueRows,
    validPayments,
    complaints,
    maintenance,
    inventory,
    finance,
    pendingAccounts,
    recentComplaints,
    announcements,
    profile,
  ] = await Promise.all([
    userRepository.countTenantsByStatus(ACCOUNT_STATUS.PENDING),
    userRepository.countActiveTenants(),
    roomRepository.countSummary(),
    billService.countUnpaid(),
    billService.countOverdue(now),
    billService.listOverdue(5, now),
    paymentService.list(PAYMENT_STATUS.VALID),
    complaintRepository.countSummary(),
    maintenanceRepository.countSummary(),
    inventoryRepository.countSummary(),
    financeService.getCurrentMonthSummary(now),
    accountService.listPending(3),
    complaintRepository.listRecent(5),
    announcementService.listPublished(5),
    kosProfileService.get(),
  ]);
  const activities = [
    ...validPayments.slice(0, 5).map((payment) => ({
      type: 'payment', date: payment.tanggal_pembayaran, id: payment.id, data: payment,
    })),
    ...(announcements || []).map((announcement) => ({
      type: 'announcement', date: announcement.tanggal_publikasi || announcement.created_at, id: announcement.id, data: announcement,
    })),
    ...(recentComplaints || []).map((complaint) => ({
      type: 'complaint', date: complaint.created_at || complaint.tanggal, id: complaint.id, data: complaint,
    })),
  ].sort((a, b) => new Date(b.date) - new Date(a.date) || b.id - a.id).slice(0, 5);
  const overdueBills = overdueRows.map((bill) => ({
    ...bill,
    reminderUrl: billService.reminderLink(bill, profile),
  }));
  return {
    pending,
    tenants,
    rooms,
    unpaidBills,
    overdueCount,
    overdueBills,
    recentPayments: validPayments.slice(0, 5),
    complaints,
    maintenance,
    inventory,
    finance,
    pendingAccounts: pendingAccounts || [],
    activities,
    profile,
  };
}

async function getTenantSummary(userId, now = new Date()) {
  const tenant = await tenantRepository.findByUserId(userId);
  if (!tenant) throw new NotFoundError('Data penghuni tidak ditemukan.');

  const [rentals, bills, payments, complaints, announcements, profile] = await Promise.all([
    rentalRepository.listByTenant(tenant.id),
    billService.listByTenant(tenant.id, now),
    paymentService.listByTenant(tenant.id),
    complaintRepository.listByTenant(tenant.id),
    announcementService.listPublished(3),
    kosProfileService.get(),
  ]);

  const activeRental = rentals.find((r) => r.status === RENTAL_STATUS.ACTIVE) || null;
  const unpaidBills = bills.filter((b) => b.status === BILL_STATUS.UNPAID);
  const spotlightBill = unpaidBills
    .slice()
    .sort((a, b) => String(a.tanggal_jatuh_tempo).localeCompare(String(b.tanggal_jatuh_tempo)))[0] || null;
  const unpaidTotal = unpaidBills.reduce((sum, b) => sum + Number(b.nominal), 0);
  const activeComplaints = complaints.filter((complaint) => [
    COMPLAINT_STATUS.NEW,
    COMPLAINT_STATUS.IN_PROGRESS,
  ].includes(complaint.status));

  return {
    tenant,
    activeRental,
    bills,
    unpaidBills,
    unpaidTotal,
    spotlightBill,
    recentPayments: payments.slice(0, 5),
    latestPayment: payments[0] || null,
    recentComplaints: complaints.slice(0, 3),
    activeComplaintCount: activeComplaints.length,
    latestActiveComplaint: activeComplaints[0] || null,
    announcements,
    bank: kosProfileService.bankInfo(profile),
  };
}

module.exports = { getAdminSummary, getTenantSummary };
