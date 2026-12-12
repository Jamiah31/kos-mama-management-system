const inventoryService = require('../../services/inventoryService');
const roomRepository = require('../../repositories/roomRepository');
const asyncHandler = require('../../utils/asyncHandler');
const { AppError, NotFoundError } = require('../../utils/errors');
const { errorsOf } = require('../../validators/common');
const { ITEM_CONDITIONS } = require('../../constants');

const INVENTORY_PATH = '/admin/inventory';

async function renderIndex(res, extra = {}) {
  const keyword = extra.q !== undefined ? extra.q : '';
  const kondisi = extra.kondisi || '';
  const [items, rooms] = await Promise.all([
    inventoryService.list({ keyword, kondisi }),
    roomRepository.listWithOccupant(),
  ]);

  res.status(extra.status || 200).render('admin/inventory', {
    title: 'Inventaris',
    items,
    rooms,
    conditions: ITEM_CONDITIONS,
    editing: null,
    historyTarget: null,
    errors: [],
    old: {},
    q: keyword,
    kondisi,
    ...extra,
  });
}

const index = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  const kondisi = ITEM_CONDITIONS.includes(req.query.kondisi) ? req.query.kondisi : '';
  const editId = Number(req.query.edit);
  const historyId = Number(req.query.riwayat);

  let editing = null;
  if (Number.isInteger(editId) && editId > 0) {
    try { editing = (await inventoryService.getDetail(editId)).item; } catch (err) { if (!(err instanceof NotFoundError)) throw err; }
  }

  let historyTarget = null;
  if (Number.isInteger(historyId) && historyId > 0) {
    try { historyTarget = await inventoryService.getDetail(historyId); } catch (err) { if (!(err instanceof NotFoundError)) throw err; }
  }

  await renderIndex(res, { q, kondisi, editing, historyTarget });
});

const save = (action, successMessage, editingOf = () => null) =>
  asyncHandler(async (req, res) => {
    const editing = await editingOf(req);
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
    res.redirect(INVENTORY_PATH);
  });

const create = save((req) => inventoryService.create(req.body), 'Item inventaris berhasil ditambahkan.');
const update = save(
  (req) => inventoryService.update(Number(req.params.id), req.body),
  'Data inventaris berhasil diperbarui.',
  (req) => ({ id: Number(req.params.id) })
);

module.exports = { index, create, update };
