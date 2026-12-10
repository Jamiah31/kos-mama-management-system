const router = require('express').Router();
const controller = require('../../controllers/admin/roomController');
const { idParam, roomRules } = require('../../validators/roomValidators');

router.get('/', controller.index);
router.post('/', roomRules, controller.create);
router.post('/:id', idParam, roomRules, controller.update);
router.post('/:id/deactivate', idParam, controller.deactivate);
router.post('/:id/activate', idParam, controller.activate);

module.exports = router;
