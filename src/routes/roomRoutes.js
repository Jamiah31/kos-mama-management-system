const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/roomController');
const { requireLogin, requireRole } = require('../middleware/auth');
const { idParam, roomRules } = require('../middleware/roomValidators');

// Semua route kamar hanya untuk Admin
router.use('/admin/rooms', requireLogin, requireRole('admin'));

router.get('/admin/rooms', ctrl.index);
router.post('/admin/rooms', roomRules, ctrl.create);
router.post('/admin/rooms/:id', idParam, roomRules, ctrl.update);
router.post('/admin/rooms/:id/deactivate', idParam, ctrl.deactivate);
router.post('/admin/rooms/:id/activate', idParam, ctrl.activate);

module.exports = router;