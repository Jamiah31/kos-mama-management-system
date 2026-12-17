const dashboardService = require('../../services/dashboardService');
const asyncHandler = require('../../utils/asyncHandler');
const { greeting } = require('../../utils/dates');

const index = asyncHandler(async (req, res) => {
  const summary = await dashboardService.getAdminSummary();
  res.render('admin/dashboard', { title: 'Dashboard Admin', summary, greeting: greeting() });
});

module.exports = { index };
