const healthService = require('../services/healthService');
const asyncHandler = require('../utils/asyncHandler');

const home = (req, res) => res.render('public/home', { title: 'Beranda' });

const health = asyncHandler(async (req, res) => {
  try {
    res.json(await healthService.check());
  } catch (err) {
    console.error('[health]', err.message);
    res.status(500).json({ server: 'ok', database: 'gagal' });
  }
});

module.exports = { home, health };
