const userRepository = require('../repositories/userRepository');

async function adminDashboard(req, res, next) {
  try {
    const pending = await userRepository.countByStatus('Menunggu Konfirmasi');
    res.render('admin/dashboard', { title: 'Dashboard Admin', pending });
  } catch (err) {
    next(err);
  }
}

function tenantDashboard(req, res) {
  res.render('tenant/dashboard', { title: 'Dashboard Penghuni' });
}

module.exports = { adminDashboard, tenantDashboard };