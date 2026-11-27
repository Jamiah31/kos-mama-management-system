const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/adminAccountController');
const { requireLogin, requireRole } = require('../middleware/auth');
const { approveRules, rejectRules, createAccountRules } = require('../middleware/adminValidators');

// Semua route di file ini hanya untuk Admin yang sudah login
router.use('/admin', requireLogin, requireRole('admin'));

router.get('/admin/accounts/pending', ctrl.listPending);
router.post('/admin/accounts/:id/approve', approveRules, ctrl.approve);
router.post('/admin/accounts/:id/reject', rejectRules, ctrl.reject);

router.get('/admin/accounts/new', ctrl.showCreate);
router.post('/admin/accounts', createAccountRules, ctrl.postCreate);

module.exports = router;