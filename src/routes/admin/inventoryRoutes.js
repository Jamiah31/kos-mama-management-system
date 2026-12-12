const router = require('express').Router();
const controller = require('../../controllers/admin/inventoryController');
const { idParam, inventoryRules } = require('../../validators/inventoryValidators');

router.get('/', controller.index);
router.post('/', inventoryRules, controller.create);
router.post('/:id', idParam, inventoryRules, controller.update);

module.exports = router;
