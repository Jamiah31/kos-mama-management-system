const router = require('express').Router();
const authController = require('../controllers/authController');
const { requireLogin, redirectIfLoggedIn } = require('../middleware/auth');
const { registerRules, loginRules } = require('../validators/authValidators');

router.get('/login', redirectIfLoggedIn, authController.showLogin);
router.post('/login', redirectIfLoggedIn, loginRules, authController.login);

router.get('/register', redirectIfLoggedIn, authController.showRegister);
router.post('/register', redirectIfLoggedIn, registerRules, authController.register);

router.post('/logout', requireLogin, authController.logout);

module.exports = router;
