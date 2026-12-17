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
router.use('/profile', require('./kosProfileRoutes'));
router.use('/bills', require('./billRoutes'));
router.use('/payments', require('./paymentRoutes'));
router.use('/complaints', require('./complaintRoutes'));
router.use('/inventory', require('./inventoryRoutes'));
router.use('/maintenance', require('./maintenanceRoutes'));
router.use('/finance', require('./financeRoutes'));
router.use('/announcements', require('./announcementRoutes'));

module.exports = router;
