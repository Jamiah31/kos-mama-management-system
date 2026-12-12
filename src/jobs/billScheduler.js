// Penjadwal tagihan bulanan. Berjalan sekali saat server menyala (mengejar bulan yang terlewat
// bila server sempat mati) lalu setiap hari pukul 00.05 WIB. Aman diulang karena tagihan tidak pernah ganda.
const cron = require('node-cron');
const billService = require('../services/billService');
const { TIMEZONE } = require('../constants');

async function run() {
  try {
    const result = await billService.generateMonthlyBills();
    console.log(`[tagihan] periode ${result.bulan}/${result.tahun}: ${result.created} tagihan baru dibuat.`);
    return result;
  } catch (err) {
    console.error('[tagihan] gagal membuat tagihan bulanan:', err);
    return null;
  }
}

function start() {
  run();
  return cron.schedule('5 0 * * *', run, { timezone: TIMEZONE });
}

module.exports = { start, run };