function adminDashboard(req, res) {
  res.render('admin/dashboard', { title: 'Dashboard Admin' });
}

function tenantDashboard(req, res) {
  res.render('tenant/dashboard', { title: 'Dashboard Penghuni' });
}

module.exports = { adminDashboard, tenantDashboard };