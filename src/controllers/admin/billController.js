const billService = require('../../services/billService');
const kosProfileService = require('../../services/kosProfileService');
const asyncHandler = require('../../utils/asyncHandler');
const { NotFoundError } = require('../../utils/errors');
const { currentPeriod, parsePeriodInput, periodInput, periodLabel } = require('../../utils/dates');

const STATUSES = ['semua', 'belum', 'sudah', 'terlambat'];

const index = asyncHandler(async (req, res) => {
  const status = STATUSES.includes(req.query.status) ? req.query.status : 'semua';
  const periode = parsePeriodInput(req.query.periode) || currentPeriod();

  const [bills, profile, billRecap] = await Promise.all([
    billService.list({ status, periode }),
    kosProfileService.get(),
    billService.getPeriodRecap(periode),
  ]);
  const rows = bills.map((bill) => ({
    ...bill,
    waLink: bill.status === 'Belum Dibayar' ? billService.reminderLink(bill, profile) : null,
  }));

  // Tagihan yang dipilih untuk dicatat pembayarannya (panel kanan).
  const pickedId = Number(req.query.pilih);
  let selected = null;
  if (Number.isInteger(pickedId) && pickedId > 0) {
    selected = rows.find((b) => Number(b.id) === pickedId) || null;
    if (!selected) {
      try { selected = await billService.getDetail(pickedId); } catch (err) { if (!(err instanceof NotFoundError)) throw err; }
    }
  }

  res.render('admin/bills', {
    title: 'Tagihan',
    bills: rows,
    billRecap,
    selected,
    status,
    periodeValue: periodInput(periode),
    periodeLabel: status === 'terlambat' ? 'Semua periode' : periodLabel(periode.bulan, periode.tahun),
    todayInput: new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' }),
  });
});

// Tombol manual untuk membuat tagihan periode berjalan (aman diulang, tidak membuat tagihan ganda).
const generate = asyncHandler(async (req, res) => {
  const { tahun, bulan, created } = await billService.generateMonthlyBills();
  req.flash(
    'success',
    created > 0
      ? `${created} tagihan baru dibuat untuk ${periodLabel(bulan, tahun)}.`
      : `Semua tagihan ${periodLabel(bulan, tahun)} sudah ada.`
  );
  res.redirect('/admin/bills');
});

module.exports = { index, generate };