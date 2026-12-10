const rentalService = require('../../services/rentalService');
const asyncHandler = require('../../utils/asyncHandler');
const { AppError } = require('../../utils/errors');
const { errorsOf } = require('../../validators/common');
const { todayISO } = require('../../utils/dates');

async function renderNew(res, extra = {}) {
  const options = await rentalService.getFormOptions();
  res.status(extra.status || 200).render('admin/rental-new', {
    title: 'Buat Sewa Baru', ...options, errors: [], old: {}, ...extra,
  });
}

const showNew = asyncHandler(async (req, res) => {
  const room = Number(req.query.room);
  await renderNew(res, { old: Number.isInteger(room) && room > 0 ? { room_id: String(room) } : {} });
});

const create = asyncHandler(async (req, res) => {
  const errors = errorsOf(req);
  if (errors.length) return renderNew(res, { status: 400, errors, old: req.body });

  try {
    await rentalService.createRental({
      tenantId: Number(req.body.tenant_id),
      roomId: Number(req.body.room_id),
      tanggalMasuk: req.body.tanggal_masuk,
      nominalSewa: req.body.nominal_sewa,
      hariJatuhTempo: Number(req.body.hari_jatuh_tempo),
    });
  } catch (err) {
    if (err instanceof AppError) return renderNew(res, { status: err.status, errors: [{ msg: err.message }], old: req.body });
    throw err;
  }
  req.flash('success', 'Sewa berhasil dibuat. Tagihan pertama sudah dibuat otomatis.');
  res.redirect('/admin/rooms');
});

const show = asyncHandler(async (req, res) => {
  if (errorsOf(req).length) return res.redirect('/admin/rooms');
  const rental = await rentalService.getDetail(Number(req.params.id));
  res.render('admin/rental-detail', { title: 'Detail Sewa', rental, today: todayISO() });
});

const end = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (errorsOf(req).length) {
    req.flash('danger', 'Tanggal berakhir tidak valid.');
    return res.redirect(`/admin/rentals/${id}`);
  }
  try {
    await rentalService.endRental(id, req.body.tanggal_akhir);
    req.flash('success', 'Sewa berhasil diakhiri. Kamar kembali kosong.');
    res.redirect('/admin/rooms');
  } catch (err) {
    if (!(err instanceof AppError)) throw err;
    req.flash('danger', err.message);
    res.redirect(`/admin/rentals/${id}`);
  }
});

module.exports = { showNew, create, show, end };
