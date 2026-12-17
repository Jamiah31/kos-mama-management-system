// Aturan bisnis pengeluaran operasional & laporan keuangan (REQ-SRS-023, 024, 042).
const expenseRepository = require('../repositories/expenseRepository');
const paymentRepository = require('../repositories/paymentRepository');
const maintenanceRepository = require('../repositories/maintenanceRepository');
const billService = require('./billService');
const { EXPENSE_CATEGORIES } = require('../constants');
const { AppError, NotFoundError } = require('../utils/errors');
const { isUniqueViolation } = require('../utils/dbErrors');
const { withTransaction } = require('../utils/transaction');
const { currentPeriod, monthRange, parsePeriodInput, periodInput } = require('../utils/dates');

function isValidIsoDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(text || ''))) return false;
  const [y, m, d] = String(text).split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

const toIdOrNull = (val) => {
  const n = Number(val);
  return Number.isInteger(n) && n > 0 ? n : null;
};

function resolveDateRange(dari, sampai, now = new Date()) {
  const period = currentPeriod(now);
  const defaults = monthRange(period.tahun, period.bulan);

  const hasFrom = dari !== undefined && String(dari).trim() !== '';
  const hasTo = sampai !== undefined && String(sampai).trim() !== '';

  if (hasFrom && !isValidIsoDate(dari)) {
    throw new AppError('Tanggal mulai tidak valid.', 400);
  }
  if (hasTo && !isValidIsoDate(sampai)) {
    throw new AppError('Tanggal akhir tidak valid.', 400);
  }

  const from = hasFrom ? String(dari).slice(0, 10) : defaults.from;
  const to = hasTo ? String(sampai).slice(0, 10) : defaults.to;

  if (from > to) {
    throw new AppError('Tanggal mulai tidak boleh melebihi tanggal akhir.', 400);
  }
  return { from, to };
}

function groupExpensesByCategory(expenses) {
  const totals = new Map();
  for (const exp of expenses) {
    totals.set(exp.kategori, (totals.get(exp.kategori) || 0) + Number(exp.nominal || 0));
  }
  return EXPENSE_CATEGORIES
    .map((kategori) => ({ kategori, total: totals.get(kategori) || 0 }))
    .filter((item) => item.total > 0);
}

async function getReport({ dari, sampai, periode } = {}, now = new Date()) {
  const range = resolveDateRange(dari, sampai, now);
  const billPeriod = parsePeriodInput(periode) || currentPeriod(now);

  const [incomes, expenses, maintenanceOptions, billRecap] = await Promise.all([
    paymentRepository.listValidIncomeByRange(range.from, range.to),
    expenseRepository.listByRange(range.from, range.to),
    maintenanceRepository.listWithoutExpense(),
    billService.getPeriodRecap(billPeriod, now),
  ]);

  const totalPemasukan = incomes.reduce((sum, item) => sum + Number(item.nominal || 0), 0);
  const totalPengeluaran = expenses.reduce((sum, item) => sum + Number(item.nominal || 0), 0);

  return {
    range,
    periodeValue: periodInput(billPeriod),
    incomes,
    expenses,
    expenseByCategory: groupExpensesByCategory(expenses),
    totalPemasukan,
    totalPengeluaran,
    saldoBersih: totalPemasukan - totalPengeluaran,
    maintenanceOptions,
    billRecap,
  };
}

// Ringkasan keuangan singkat untuk Dashboard Admin (bulan berjalan).
async function getCurrentMonthSummary(now = new Date()) {
  const period = currentPeriod(now);
  const { from, to } = monthRange(period.tahun, period.bulan);
  const [rawIncome, rawExpense] = await Promise.all([
    paymentRepository.sumValidIncomeByRange(from, to),
    expenseRepository.sumByRange(from, to),
  ]);
  const pemasukan = Number(rawIncome || 0);
  const pengeluaran = Number(rawExpense || 0);
  return {
    from,
    to,
    pemasukan,
    pengeluaran,
    saldoBersih: pemasukan - pengeluaran,
  };
}

async function createExpense(data, adminId) {
  if (!EXPENSE_CATEGORIES.includes(data.kategori)) {
    throw new AppError('Kategori pengeluaran tidak valid.', 400);
  }
  if (!isValidIsoDate(data.tanggal)) {
    throw new AppError('Tanggal pengeluaran tidak valid.', 400);
  }
  const nominal = Number(data.nominal);
  if (Number.isNaN(nominal) || nominal < 0) {
    throw new AppError('Nominal pengeluaran tidak boleh negatif.', 400);
  }

  const payload = {
    tanggal: String(data.tanggal).slice(0, 10),
    kategori: data.kategori,
    nominal,
    keterangan: String(data.keterangan || '').trim() || null,
    maintenanceId: toIdOrNull(data.maintenance_id),
    adminId,
  };

  if (!payload.maintenanceId) {
    return expenseRepository.create(payload);
  }

  return withTransaction(async (client) => {
    const maint = await maintenanceRepository.findById(payload.maintenanceId, client);
    if (!maint) throw new NotFoundError('Data maintenance tidak ditemukan.');
    if (await expenseRepository.existsForMaintenance(payload.maintenanceId, client)) {
      throw new AppError('Maintenance ini sudah memiliki catatan pengeluaran.', 409);
    }
    try {
      return await expenseRepository.create(payload, client);
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new AppError('Maintenance ini sudah memiliki catatan pengeluaran.', 409);
      }
      throw err;
    }
  });
}

module.exports = { resolveDateRange, getReport, getCurrentMonthSummary, createExpense };
