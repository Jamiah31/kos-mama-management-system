const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { requireLogin, requireRole } = require('../middleware/auth');

router.get('/admin/dashboard', requireLogin, requireRole('admin'), dashboardController.adminDashboard);
router.get('/tenant/dashboard', requireLogin, requireRole('penghuni'), dashboardController.tenantDashboard);

module.exports = router;