const announcementService = require('../../services/announcementService');
const asyncHandler = require('../../utils/asyncHandler');
const { AppError, NotFoundError } = require('../../utils/errors');
const { errorsOf } = require('../../validators/common');
const { ANNOUNCEMENT_STATUS } = require('../../constants');
const { todayISO } = require('../../utils/dates');

const ANNOUNCEMENTS_PATH = '/admin/announcements';
const FILTERS = ['semua', 'dipublikasikan', 'draf'];

async function renderIndex(res, extra = {}) {
  const filter = FILTERS.includes(extra.filter) ? extra.filter : 'semua';
  const items = await announcementService.listAll(filter);

  res.status(extra.status || 200).render('admin/announcements', {
    title: 'Pengumuman',
    items,
    statuses: Object.values(ANNOUNCEMENT_STATUS),
    filter,
    editing: null,
    errors: [],
    old: {},
    todayInput: todayISO(),
    ...extra,
  });
}

const index = asyncHandler(async (req, res) => {
  const filter = FILTERS.includes(req.query.status) ? req.query.status : 'semua';
  const editId = Number(req.query.edit);

  let editing = null;
  if (Number.isInteger(editId) && editId > 0) {
    try { editing = await announcementService.getDetail(editId); } catch (err) { if (!(err instanceof NotFoundError)) throw err; }
  }

  await renderIndex(res, { filter, editing });
});

const save = (action, successMessage, editingOf = () => null) =>
  asyncHandler(async (req, res) => {
    const editing = editingOf(req);
    const errors = errorsOf(req);
    if (errors.length) return renderIndex(res, { status: 400, errors, old: req.body, editing });

    try {
      await action(req);
    } catch (err) {
      if (err instanceof AppError) {
        return renderIndex(res, { status: err.status, errors: [{ msg: err.message }], old: req.body, editing });
      }
      throw err;
    }

    req.flash('success', successMessage);
    res.redirect(ANNOUNCEMENTS_PATH);
  });

const create = save(
  (req) => announcementService.create(req.body, req.session.user.id),
  'Pengumuman berhasil disimpan.'
);

const update = save(
  (req) => announcementService.update(Number(req.params.id), req.body),
  'Pengumuman berhasil diperbarui.',
  (req) => ({ id: Number(req.params.id) })
);

const remove = asyncHandler(async (req, res) => {
  if (errorsOf(req).length) {
    req.flash('danger', 'Pengumuman tidak ditemukan.');
    return res.redirect(ANNOUNCEMENTS_PATH);
  }
  try {
    await announcementService.remove(Number(req.params.id));
    req.flash('success', 'Pengumuman berhasil dihapus.');
  } catch (err) {
    if (!(err instanceof AppError)) throw err;
    req.flash('danger', err.message);
  }
  res.redirect(ANNOUNCEMENTS_PATH);
});

module.exports = { index, create, update, remove };
