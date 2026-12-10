const tenantService = require('../../services/tenantService');
const asyncHandler = require('../../utils/asyncHandler');
const { AppError } = require('../../utils/errors');
const { errorsOf } = require('../../validators/common');

const index = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  const tenants = await tenantService.search(q);
  res.render('admin/tenants', { title: 'Penghuni', tenants, q });
});

async function renderDetail(res, id, extra = {}) {
  const { tenant, rentals } = await tenantService.getDetail(id);
  res.status(extra.status || 200).render('admin/tenant-detail', {
    title: tenant.nama, tenant, rentals, errors: [], old: {}, ...extra,
  });
}

const show = asyncHandler(async (req, res) => {
  if (errorsOf(req).length) return res.redirect('/admin/tenants');
  await renderDetail(res, Number(req.params.id));
});

const update = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const errors = errorsOf(req);
  if (errors.length) return renderDetail(res, id, { status: 400, errors, old: req.body });

  try {
    await tenantService.updateProfile(id, req.body);
  } catch (err) {
    if (err instanceof AppError && err.status !== 404) {
      return renderDetail(res, id, { status: err.status, errors: [{ msg: err.message }], old: req.body });
    }
    throw err;
  }
  req.flash('success', 'Data penghuni berhasil diperbarui.');
  res.redirect(`/admin/tenants/${id}`);
});

const toggle = (action, successMessage) =>
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (errorsOf(req).length) return res.redirect('/admin/tenants');
    try {
      await action(id);
      req.flash('success', successMessage);
    } catch (err) {
      if (!(err instanceof AppError)) throw err;
      req.flash('danger', err.message);
    }
    res.redirect(`/admin/tenants/${id}`);
  });

const deactivate = toggle((id) => tenantService.deactivate(id), 'Penghuni berhasil dinonaktifkan.');
const activate = toggle((id) => tenantService.activate(id), 'Penghuni berhasil diaktifkan kembali.');

module.exports = { index, show, update, deactivate, activate };
