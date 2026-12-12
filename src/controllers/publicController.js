const healthService = require('../services/healthService');
const publicService = require('../services/publicService');
const asyncHandler = require('../utils/asyncHandler');

const home = asyncHandler(async (req, res) => {
  const data = await publicService.getHomeData();
  res.render('public/home', { title: 'Beranda', ...data });
});

const health = asyncHandler(async (req, res) => {
  try {
    res.json(await healthService.check());
  } catch (err) {
    console.error('[health]', err.message);
    res.status(500).json({ server: 'ok', database: 'gagal' });
  }
});

module.exports = { home, health };
