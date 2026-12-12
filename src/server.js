// Titik awal aplikasi: menyalakan server. Jalankan dengan "npm run dev".
const app = require('./app');
const env = require('./config/env');
const pool = require('./config/db');
const billScheduler = require('./jobs/billScheduler');

const server = app.listen(env.port, () => {
  console.log(`Server berjalan di http://localhost:${env.port} (${env.nodeEnv})`);
});

const billJob = billScheduler.start();

async function shutdown(signal) {
  console.log(`${signal} diterima, menutup server...`);
  billJob.stop();
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => console.error('[unhandledRejection]', reason));