const roomService = require('../../services/roomService');
const asyncHandler = require('../../utils/asyncHandler');
const { AppError } = require('../../utils/errors');
const { errorsOf } = require('../../validators/common');

const ROOMS_PATH = '/admin/rooms';

// Satu halaman untuk daftar kamar sekaligus formulir tambah atau ubah.
async function renderIndex(res, extra = {}) {
  const [rooms, summary] = await Promise.all([roomService.list(extra.q), roomService.summary()]);
  res.status(extra.status || 200).render('admin/rooms', {
    title: 'Kamar dan Sewa',
    rooms,
    summary,
    editing: null,
    errors: [],
    old: {},
    q: '',
    ...extra,
  });
}

const index = asyncHandler(async (req, res) => {
  const id = Number(req.query.edit);
  const editing = Number.isInteger(id) && id > 0 ? await roomService.get(id) : null;
  await renderIndex(res, { editing, q: String(req.query.q || '').trim() });
});

// Pola bersama untuk tambah dan ubah: validasi, simpan, lalu pesan.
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
    res.redirect(ROOMS_PATH);
  });

const create = save((req) => roomService.create(req.body), 'Kamar berhasil ditambahkan.');
const update = save(
  (req) => roomService.update(Number(req.params.id), req.body),
  'Data kamar berhasil diperbarui.',
  (req) => ({ id: Number(req.params.id) })
);

const toggle = (action, successMessage) =>
  asyncHandler(async (req, res) => {
    if (!errorsOf(req).length) {
      try {
        await action(Number(req.params.id));
        req.flash('success', successMessage);
      } catch (err) {
        if (!(err instanceof AppError)) throw err;
        req.flash('danger', err.message);
      }
    }
    res.redirect(ROOMS_PATH);
  });

const deactivate = toggle((id) => roomService.deactivate(id), 'Kamar berhasil dinonaktifkan.');
const activate = toggle((id) => roomService.activate(id), 'Kamar berhasil diaktifkan kembali.');

module.exports = { index, create, update, deactivate, activate };
