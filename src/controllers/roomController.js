const { validationResult } = require('express-validator');
const roomService = require('../services/roomService');

function setFlash(req, type, text) {
  req.session.flash = { type, text };
}

// Menampilkan halaman kamar; "extra" menimpa nilai bawaan (editing, errors, old, status)
async function renderIndex(res, extra = {}) {
  const [rooms, summary] = await Promise.all([roomService.list(), roomService.summary()]);
  res.status(extra.status || 200).render('admin/rooms', {
    title: 'Kamar dan Sewa',
    rooms, summary, editing: null, errors: [], old: {},
    ...extra,
  });
}

async function index(req, res, next) {
  try {
    let editing = null;
    const id = Number(req.query.edit);
    if (req.query.edit && Number.isInteger(id) && id > 0) {
      editing = await roomService.get(id);
    }
    await renderIndex(res, { editing });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  const hasil = validationResult(req);
  try {
    if (!hasil.isEmpty()) {
      return await renderIndex(res, { status: 400, errors: hasil.array(), old: req.body });
    }
    await roomService.create(req.body);
    setFlash(req, 'success', 'Kamar berhasil ditambahkan.');
    res.redirect('/admin/rooms');
  } catch (err) {
    if (err.isUserError) {
      return renderIndex(res, { status: 400, errors: [{ msg: err.message }], old: req.body }).catch(next);
    }
    next(err);
  }
}

async function update(req, res, next) {
  const hasil = validationResult(req);
  const editing = { id: Number(req.params.id) };
  try {
    if (!hasil.isEmpty()) {
      return await renderIndex(res, { status: 400, errors: hasil.array(), old: req.body, editing });
    }
    await roomService.update(editing.id, req.body);
    setFlash(req, 'success', 'Data kamar berhasil diperbarui.');
    res.redirect('/admin/rooms');
  } catch (err) {
    if (err.isUserError) {
      return renderIndex(res, { status: 400, errors: [{ msg: err.message }], old: req.body, editing }).catch(next);
    }
    next(err);
  }
}

function toggle(action, pesanSukses) {
  return async (req, res, next) => {
    if (!validationResult(req).isEmpty()) return res.redirect('/admin/rooms');
    try {
      await roomService[action](Number(req.params.id));
      setFlash(req, 'success', pesanSukses);
    } catch (err) {
      if (!err.isUserError) return next(err);
      setFlash(req, 'danger', err.message);
    }
    res.redirect('/admin/rooms');
  };
}

module.exports = {
  index, create, update,
  deactivate: toggle('deactivate', 'Kamar berhasil dinonaktifkan.'),
  activate: toggle('activate', 'Kamar berhasil diaktifkan kembali.'),
};