// Seluruh route di bawah /tenant hanya untuk Penghuni yang sudah login.
const router = require('express').Router();
const { requireLogin, requireRole } = require('../../middleware/auth');
const { createUploader } = require('../../middleware/upload');
const { ROLE } = require('../../constants');
const { idParam } = require('../../validators/common');
const { createComplaintRules } = require('../../validators/complaintValidators');
const dashboardController = require('../../controllers/tenant/dashboardController');
const rentalController = require('../../controllers/tenant/rentalController');
const billController = require('../../controllers/tenant/billController');
const paymentController = require('../../controllers/tenant/paymentController');
const complaintController = require('../../controllers/tenant/complaintController');
const announcementController = require('../../controllers/tenant/announcementController');

const uploadComplaintPhoto = createUploader({
  folder: 'complaints',
  field: 'foto',
  label: 'Foto keluhan',
  allowedTypes: ['image/jpeg', 'image/png'],
});

router.use(requireLogin, requireRole(ROLE.TENANT));

router.get('/dashboard', dashboardController.index);
router.get('/rental', rentalController.index);
router.get('/bills', billController.index);
router.get('/payments', paymentController.index);
router.get('/payments/:id/proof', idParam, paymentController.proof);
router.get('/complaints', complaintController.index);
router.post('/complaints', uploadComplaintPhoto, createComplaintRules, complaintController.create);
router.get('/complaints/:id/photo', idParam, complaintController.photo);
router.get('/announcements', announcementController.index);

module.exports = router;
