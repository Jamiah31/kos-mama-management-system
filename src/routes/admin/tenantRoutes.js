const router = require('express').Router();
const controller = require('../../controllers/admin/tenantController');
const { idParam, updateTenantRules } = require('../../validators/tenantValidators');

router.get('/', controller.index);
router.get('/:id', idParam, controller.show);
router.post('/:id', updateTenantRules, controller.update);
router.post('/:id/deactivate', idParam, controller.deactivate);
router.post('/:id/activate', idParam, controller.activate);

module.exports = router;
