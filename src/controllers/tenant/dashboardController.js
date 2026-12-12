const dashboardService = require('../../services/dashboardService');
const asyncHandler = require('../../utils/asyncHandler');

const index = asyncHandler(async (req, res) => {
  const summary = await dashboardService.getTenantSummary(req.session.user.id);
  res.render('tenant/dashboard', { title: 'Dashboard Penghuni', ...summary });
});

module.exports = { index };
