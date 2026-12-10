const router = require('express').Router();
const controller = require('../../controllers/admin/accountController');
const { approveRules, rejectRules, createAccountRules } = require('../../validators/accountValidators');

router.get('/pending', controller.listPending);
router.post('/:id/approve', approveRules, controller.approve);
router.post('/:id/reject', rejectRules, controller.reject);

router.get('/new', controller.showCreate);
router.post('/', createAccountRules, controller.create);

module.exports = router;
