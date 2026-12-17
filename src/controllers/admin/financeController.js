const financeService = require('../../services/financeService');
const asyncHandler = require('../../utils/asyncHandler');
const { AppError } = require('../../utils/errors');
const { errorsOf } = require('../../validators/common');
const { EXPENSE_CATEGORIES } = require('../../constants');
const { todayISO } = require('../../utils/dates');

async function renderFinance(res, query = {}, extra = {}) {
  let report;
  let rangeError = null;
  try {
    report = await financeService.getReport({
      dari: query.dari,
      sampai: query.sampai,
      periode: query.periode,
    });
  } catch (err) {
    if (!(err instanceof AppError)) throw err;
    rangeError = err.message;
    report = await financeService.getReport({ periode: query.periode });
  }

  const errors = extra.errors || (rangeError ? [{ msg: rangeError }] : []);
  res.status(extra.status || (rangeError ? 400 : 200)).render('admin/finance', {
    title: 'Keuangan',
    ...report,
    categories: EXPENSE_CATEGORIES,
    todayInput: todayISO(),
    errors,
    old: extra.old || {},
  });
}

const index = asyncHandler(async (req, res) => {
  await renderFinance(res, req.query);
});

const createExpense = asyncHandler(async (req, res) => {
  const errors = errorsOf(req);
  if (errors.length) {
    return renderFinance(res, req.query, { status: 400, errors, old: req.body });
  }

  try {
    await financeService.createExpense(req.body, req.session.user.id);
  } catch (err) {
    if (err instanceof AppError) {
      return renderFinance(res, req.query, { status: err.status, errors: [{ msg: err.message }], old: req.body });
    }
    throw err;
  }

  req.flash('success', 'Pengeluaran operasional berhasil dicatat.');
  res.redirect('/admin/finance');
});

module.exports = { index, createExpense };
