const router = require('express').Router();
const controller = require('../../controllers/admin/rentalController');
const { idParam, createRentalRules, endRentalRules } = require('../../validators/rentalValidators');

router.get('/new', controller.showNew);
router.post('/', createRentalRules, controller.create);
router.get('/:id', idParam, controller.show);
router.post('/:id/end', endRentalRules, controller.end);

module.exports = router;
