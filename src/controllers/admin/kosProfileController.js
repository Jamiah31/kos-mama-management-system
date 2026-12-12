const kosProfileService = require('../../services/kosProfileService');
const asyncHandler = require('../../utils/asyncHandler');
const { errorsOf } = require('../../validators/common');

const show = asyncHandler(async (req, res) => {
  const profile = await kosProfileService.get();
  res.render('admin/kos-profile', { title: 'Profil Kos', profile, errors: [], old: {} });
});

const update = asyncHandler(async (req, res) => {
  const errors = errorsOf(req);
  if (errors.length) {
    const profile = await kosProfileService.get();
    return res.status(400).render('admin/kos-profile', { title: 'Profil Kos', profile, errors, old: req.body });
  }
  await kosProfileService.save(req.body);
  req.flash('success', 'Profil kos dan rekening berhasil disimpan.');
  res.redirect('/admin/profile');
});

module.exports = { show, update };