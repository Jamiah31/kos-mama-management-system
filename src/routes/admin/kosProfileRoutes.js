const router = require('express').Router();
const controller = require('../../controllers/admin/kosProfileController');
const { kosProfileRules } = require('../../validators/kosProfileValidators');

router.get('/', controller.show);
router.post('/', kosProfileRules, controller.update);

module.exports = router;