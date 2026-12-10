// Seluruh route di bawah /admin hanya untuk Admin yang sudah login.
const router = require('express').Router();
const { requireLogin, requireRole } = require('../../middleware/auth');
const { ROLE } = require('../../constants');
const dashboardController = require('../../controllers/admin/dashboardController');

router.use(requireLogin, requireRole(ROLE.ADMIN));

router.get('/dashboard', dashboardController.index);
router.use('/accounts', require('./accountRoutes'));
router.use('/rooms', require('./roomRoutes'));
router.use('/tenants', require('./tenantRoutes'));
router.use('/rentals', require('./rentalRoutes'));

module.exports = router;
