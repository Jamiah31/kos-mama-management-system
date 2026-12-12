const maintenanceService = require('../../services/maintenanceService');
const complaintService = require('../../services/complaintService');
const asyncHandler = require('../../utils/asyncHandler');
const { AppError, NotFoundError } = require('../../utils/errors');
const { errorsOf } = require('../../validators/common');
const { MAINTENANCE_STATUS } = require('../../constants');
const { todayISO } = require('../../utils/dates');

const MAINTENANCE_PATH = '/admin/maintenance';
const FILTERS = ['semua', 'direncanakan', 'dikerjakan', 'selesai'];

async function renderIndex(res, extra = {}) {
  const filter = FILTERS.includes(extra.filter) ? extra.filter : 'semua';
  const [items, options] = await Promise.all([
    maintenanceService.list(filter),
    maintenanceService.getFormOptions(),
  ]);

  res.status(extra.status || 200).render('admin/maintenance', {
    title: 'Maintenance',
    items,
    ...options,
    statuses: Object.values(MAINTENANCE_STATUS),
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
  const pickedId = Number(req.query.pilih);
  const fromComplaintId = Number(req.query.dari_keluhan);

  let editing = null;
  if (Number.isInteger(pickedId) && pickedId > 0) {
    try { editing = await maintenanceService.getDetail(pickedId); } catch (err) { if (!(err instanceof NotFoundError)) throw err; }
  }

  let old = {};
  if (!editing && Number.isInteger(fromComplaintId) && fromComplaintId > 0) {
    try {
      const complaint = await complaintService.getDetail(fromComplaintId);
      old = {
        complaint_id: String(complaint.id),
        room_id: complaint.room_id ? String(complaint.room_id) : '',
        judul: `Perbaikan: ${complaint.judul}`.slice(0, 150),
        deskripsi: complaint.deskripsi,
        tanggal_lapor: todayISO(),
      };
    } catch (err) {
      if (!(err instanceof NotFoundError)) throw err;
    }
  }

  await renderIndex(res, { filter, editing, old });
});

const save = (action, editingOf = () => null) =>
  asyncHandler(async (req, res) => {
    const editing = editingOf(req);
    const errors = errorsOf(req);
    if (errors.length) return renderIndex(res, { status: 400, errors, old: req.body, editing });

    let saved;
    try {
      saved = await action(req);
    } catch (err) {
      if (err instanceof AppError) {
        return renderIndex(res, { status: err.status, errors: [{ msg: err.message }], old: req.body, editing });
      }
      throw err;
    }

    const extraMsg = saved.status === MAINTENANCE_STATUS.DONE && Number(saved.biaya) > 0
      ? ' Biaya perbaikan dicatat otomatis ke pengeluaran.'
      : '';
    req.flash('success', `Data maintenance berhasil disimpan.${extraMsg}`);
    res.redirect(MAINTENANCE_PATH);
  });

const create = save((req) => maintenanceService.create(req.body, req.session.user.id));
const update = save(
  (req) => maintenanceService.update(Number(req.params.id), req.body, req.session.user.id),
  (req) => ({ id: Number(req.params.id) })
);

module.exports = { index, create, update };
