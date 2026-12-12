const router = require('express').Router();
const controller = require('../../controllers/admin/maintenanceController');
const { idParam, maintenanceRules } = require('../../validators/maintenanceValidators');

router.get('/', controller.index);
router.post('/', maintenanceRules, controller.create);
router.post('/:id', idParam, maintenanceRules, controller.update);

module.exports = router;
