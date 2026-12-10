// Seluruh route di bawah /tenant hanya untuk Penghuni yang sudah login.
const router = require('express').Router();
const { requireLogin, requireRole } = require('../../middleware/auth');
const { ROLE } = require('../../constants');
const dashboardController = require('../../controllers/tenant/dashboardController');

router.use(requireLogin, requireRole(ROLE.TENANT));

router.get('/dashboard', dashboardController.index);

module.exports = router;
