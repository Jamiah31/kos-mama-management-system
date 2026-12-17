// Aturan bisnis tagihan: tagihan pertama, tagihan bulanan otomatis, daftar, dan pengingat WhatsApp.
const billRepository = require('../repositories/billRepository');
const kosProfileService = require('./kosProfileService');
const { BILL_STATUS } = require('../constants');
const { NotFoundError } = require('../utils/errors');
const { withTransaction } = require('../utils/transaction');
const { toWhatsAppUrl } = require('../utils/phone');
const { formatRupiah } = require('../utils/money');
const {
  periodOf, firstBillDueDate, dueDateFor, currentPeriod, todayISO, isOverdue, periodLabel, formatDate,
} = require('../utils/dates');

// Tagihan pertama dibuat saat sewa dibuat (saat kesepakatan), pada periode bulan tanggal masuk,
// walaupun penghuni belum menempati kamar (REQ-SRS-041).
// "db" adalah client transaksi sewa, sehingga sewa dan tagihan pertama tersimpan bersama.
async function createFirstBill(rental, db) {
  const { tahun, bulan } = periodOf(rental.tanggal_masuk);
  return billRepository.insertIfAbsent(
    {
      rentalId: rental.id,
      bulan,
      tahun,
      nominal: rental.nominal_sewa,
      tanggalJatuhTempo: firstBillDueDate(rental.tanggal_masuk, rental.hari_jatuh_tempo),
    },
    db
  );
}

// Membuat tagihan periode berjalan untuk semua sewa aktif yang belum punya tagihan (REQ-SRS-010, 037).
// Aman dijalankan berulang: tagihan yang sudah ada tidak dibuat dua kali.
function generateMonthlyBills(now = new Date()) {
  const { tahun, bulan } = currentPeriod(now);
  return withTransaction(async (client) => {
    const rentals = await billRepository.listRentalsNeedingBill(tahun, bulan, client);
    let created = 0;
    for (const rental of rentals) {
      const inserted = await billRepository.insertIfAbsent(
        {
          rentalId: rental.id,
          bulan,
          tahun,
          nominal: rental.nominal_sewa,
          tanggalJatuhTempo: dueDateFor(tahun, bulan, rental.hari_jatuh_tempo),
        },
        client
      );
      if (inserted) created += 1;
    }
    return { tahun, bulan, created };
  });
}

// "Terlambat" tidak disimpan: dihitung dari status dan tanggal jatuh tempo (REQ-SRS-012).
const decorate = (bill, now = new Date()) => ({
  ...bill,
  periode: periodLabel(bill.periode_bulan, bill.periode_tahun),
  terlambat: bill.status === BILL_STATUS.UNPAID && isOverdue(bill.tanggal_jatuh_tempo, now),
});

const STATUS_FILTERS = Object.freeze({
  semua: null,
  belum: BILL_STATUS.UNPAID,
  sudah: BILL_STATUS.PAID,
});

// filter: { status: 'semua'|'belum'|'sudah'|'terlambat', periode: { tahun, bulan } }
async function list({ status = 'semua', periode }, now = new Date()) {
  const filter = {};
  if (status === 'terlambat') filter.overdueBefore = todayISO(now);
  else {
    filter.status = STATUS_FILTERS[status] || null;
    filter.tahun = periode.tahun;
    filter.bulan = periode.bulan;
  }
  const rows = await billRepository.list(filter);
  return rows.map((bill) => decorate(bill, now));
}

async function getDetail(id, now = new Date()) {
  const bill = await billRepository.findById(id);
  if (!bill) throw new NotFoundError('Tagihan tidak ditemukan.');
  return decorate(bill, now);
}

// Pesan pengingat. Admin yang menekan kirim di WhatsApp, sistem tidak mengirim otomatis (REQ-SRS-038).
function reminderMessage(bill, profile) {
  const bank = kosProfileService.bankInfo(profile);
  const lines = [
    `Halo ${bill.penghuni}, ini pengingat dari ${profile.nama_kos}.`,
    `Tagihan kos periode ${periodLabel(bill.periode_bulan, bill.periode_tahun)} sebesar ${formatRupiah(bill.nominal)} `
      + `jatuh tempo pada ${formatDate(bill.tanggal_jatuh_tempo)}.`,
  ];
  if (bank.lengkap) lines.push(`Pembayaran ke ${bank.namaBank} ${bank.noRekening} a.n. ${bank.atasNama}.`);
  lines.push('Terima kasih.');
  return lines.join(' ');
}

const reminderLink = (bill, profile) => toWhatsAppUrl(bill.kontak, reminderMessage(bill, profile));

const countUnpaid = () => billRepository.countUnpaid();
const countOverdue = (now = new Date()) => billRepository.countOverdue(todayISO(now));

async function listOverdue(limit = 5, now = new Date()) {
  const rows = await billRepository.list({ overdueBefore: todayISO(now), limit });
  return rows.map((bill) => decorate(bill, now));
}

async function listByTenant(tenantId, now = new Date()) {
  const rows = await billRepository.listByTenant(tenantId);
  return rows.map((bill) => decorate(bill, now));
}

// Rekap tagihan per periode (REQ-SRS-042). Terlambat dihitung dari status Belum Dibayar & lewat jatuh tempo.
function summarizeRecap(decoratedBills) {
  const recap = {
    totalJumlah: decoratedBills.length,
    totalNominal: 0,
    sudahDibayarJumlah: 0,
    sudahDibayarNominal: 0,
    belumDibayarJumlah: 0,
    belumDibayarNominal: 0,
    terlambatJumlah: 0,
    terlambatNominal: 0,
  };
  for (const bill of decoratedBills) {
    const nominal = Number(bill.nominal || 0);
    recap.totalNominal += nominal;
    if (bill.status === BILL_STATUS.PAID) {
      recap.sudahDibayarJumlah += 1;
      recap.sudahDibayarNominal += nominal;
    } else {
      recap.belumDibayarJumlah += 1;
      recap.belumDibayarNominal += nominal;
      if (bill.terlambat) {
        recap.terlambatJumlah += 1;
        recap.terlambatNominal += nominal;
      }
    }
  }
  return recap;
}

async function getPeriodRecap(periode, now = new Date()) {
  const rows = await billRepository.list({ tahun: periode.tahun, bulan: periode.bulan });
  const decorated = rows.map((bill) => decorate(bill, now));
  return {
    periode,
    periodeLabel: periodLabel(periode.bulan, periode.tahun),
    ...summarizeRecap(decorated),
  };
}

module.exports = {
  createFirstBill, generateMonthlyBills, list, getDetail, decorate, reminderMessage, reminderLink,
  countUnpaid, countOverdue, listOverdue, listByTenant, summarizeRecap, getPeriodRecap,
};