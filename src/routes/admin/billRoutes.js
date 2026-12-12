const router = require('express').Router();
const billController = require('../../controllers/admin/billController');
const paymentController = require('../../controllers/admin/paymentController');
const { createUploader } = require('../../middleware/upload');
const { createPaymentRules } = require('../../validators/paymentValidators');

const uploadProof = createUploader({
  folder: 'payments', field: 'bukti', label: 'Bukti pembayaran',
  allowedTypes: ['image/jpeg', 'image/png', 'application/pdf'],
});

router.get('/', billController.index);
router.post('/generate', billController.generate);
// Urutan: token CSRF (global, dari query) -> unggah berkas -> validasi -> controller.
router.post('/:id/payments', uploadProof, createPaymentRules, paymentController.create);

module.exports = router;