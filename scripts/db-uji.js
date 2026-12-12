// Menyalakan PostgreSQL uji (dipasang lewat npm, tanpa installer) di port 54329.
// Jalankan di terminal terpisah: node scripts/db-uji.js   (biarkan terbuka, hentikan dengan Ctrl+C)
const fs = require('fs');
const path = require('path');

const PORT = 54329;
const DATA_DIR = path.join(__dirname, '..', '.db-uji');

async function main() {
  const { default: EmbeddedPostgres } = await import('embedded-postgres');
  const pg = new EmbeddedPostgres({
    databaseDir: DATA_DIR, user: 'postgres', password: 'postgres', port: PORT, persistent: true,
  });
  if (!fs.existsSync(path.join(DATA_DIR, 'PG_VERSION'))) await pg.initialise();
  await pg.start();
  try { await pg.createDatabase('kosmama_test'); } catch { /* sudah ada */ }
  console.log(`PostgreSQL uji siap di port ${PORT}. Tekan Ctrl+C untuk berhenti.`);

  const stop = async () => { await pg.stop(); process.exit(0); };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

main().catch((err) => { console.error(err); process.exit(1); });