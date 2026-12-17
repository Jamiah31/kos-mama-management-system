const router = require('express').Router();
const financeController = require('../../controllers/admin/financeController');
const { expenseRules } = require('../../validators/financeValidators');

router.get('/', financeController.index);
router.post('/expenses', expenseRules, financeController.createExpense);

module.exports = router;
