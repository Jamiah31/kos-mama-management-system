const router = require('express').Router();
const controller = require('../../controllers/admin/complaintController');
const { idParam, updateComplaintRules } = require('../../validators/complaintValidators');

router.get('/', controller.index);
router.get('/:id/photo', idParam, controller.photo);
router.post('/:id', updateComplaintRules, controller.update);

module.exports = router;
