// Pintu masuk semua route aplikasi.
const router = require('express').Router();

router.use(require('./publicRoutes'));
router.use(require('./authRoutes'));
router.use('/admin', require('./admin'));
router.use('/tenant', require('./tenant'));

module.exports = router;
