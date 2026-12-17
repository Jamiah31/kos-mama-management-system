const router = require('express').Router();
const announcementController = require('../../controllers/admin/announcementController');
const { idParam, announcementRules } = require('../../validators/announcementValidators');

router.get('/', announcementController.index);
router.post('/', announcementRules, announcementController.create);
router.post('/:id', idParam, announcementRules, announcementController.update);
router.post('/:id/delete', idParam, announcementController.remove);

module.exports = router;
