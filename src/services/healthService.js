const roomRepository = require('../repositories/roomRepository');

// Memastikan aplikasi bisa membaca database.
async function check() {
  const summary = await roomRepository.countSummary();
  return { server: 'ok', database: 'ok', jumlah_kamar: summary.total };
}

module.exports = { check };
