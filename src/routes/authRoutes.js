const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { requireLogin, redirectIfLoggedIn } = require('../middleware/auth');
const { registerRules, loginRules } = require('../middleware/authValidators');

router.get('/login', redirectIfLoggedIn, authController.showLogin);
router.post('/login', redirectIfLoggedIn, loginRules, authController.postLogin);

router.get('/register', redirectIfLoggedIn, authController.showRegister);
router.post('/register', redirectIfLoggedIn, registerRules, authController.postRegister);

router.post('/logout', requireLogin, authController.postLogout);

module.exports = router;