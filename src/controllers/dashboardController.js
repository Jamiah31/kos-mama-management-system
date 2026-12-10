const userRepository = require('../repositories/userRepository');
const roomRepository = require('../repositories/roomRepository');

async function adminDashboard(req, res, next) {
  try {
    const [pending, tenants, summary] = await Promise.all([
      userRepository.countByStatus('Menunggu Konfirmasi'),
      userRepository.countActiveTenants(),
      roomRepository.countSummary(),
    ]);
    res.render('admin/dashboard', { title: 'Dashboard Admin', pending, tenants, summary });
  } catch (err) {
    next(err);
  }
}

function tenantDashboard(req, res) {
  res.render('tenant/dashboard', { title: 'Dashboard Penghuni' });
}

module.exports = { adminDashboard, tenantDashboard };