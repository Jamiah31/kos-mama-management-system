const router = require('express').Router();
const publicController = require('../controllers/publicController');

router.get('/', publicController.home);
router.get('/health', publicController.health);

module.exports = router;
