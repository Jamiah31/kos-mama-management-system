const router = require('express').Router();
const controller = require('../../controllers/admin/paymentController');
const { idParam, cancelPaymentRules } = require('../../validators/paymentValidators');

router.get('/', controller.index);
router.get('/:id/proof', idParam, controller.proof);
router.post('/:id/cancel', cancelPaymentRules, controller.cancel);

module.exports = router;