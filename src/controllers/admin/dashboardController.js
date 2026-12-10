const dashboardService = require('../../services/dashboardService');
const asyncHandler = require('../../utils/asyncHandler');

const index = asyncHandler(async (req, res) => {
  const summary = await dashboardService.getAdminSummary();
  res.render('admin/dashboard', { title: 'Dashboard Admin', summary });
});

module.exports = { index };
