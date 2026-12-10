// Menjalankan file SQL di folder migrations/ secara berurutan. Aman dijalankan berulang:
// file yang sudah pernah dijalankan dicatat di tabel schema_migrations dan dilewati.
//   npm run migrate
const fs = require('fs');
const path = require('path');
const pool = require('../src/config/db');

const MIGRATIONS_DIR = path.join(__dirname, '..', 'migrations');

async function migrate(db = pool) {
  await db.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    filename TEXT PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);

  // Di Supabase, tabel tanpa RLS dapat dibaca lewat API publik, jadi RLS diaktifkan juga di sini.
  await db.query('ALTER TABLE schema_migrations ENABLE ROW LEVEL SECURITY');

  const files = fs.readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort();
  const applied = new Set((await db.query('SELECT filename FROM schema_migrations')).rows.map((r) => r.filename));
  const ran = [];

  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [file]);
      await client.query('COMMIT');
      ran.push(file);
    } catch (err) {
      await client.query('ROLLBACK');
      throw new Error(`Migrasi ${file} gagal: ${err.message}`);
    } finally {
      client.release();
    }
  }
  return ran;
}

module.exports = { migrate };

if (require.main === module) {
  migrate()
    .then((ran) => console.log(ran.length ? `Migrasi dijalankan: ${ran.join(', ')}` : 'Database sudah terbaru.'))
    .catch((err) => { console.error(err.message); process.exitCode = 1; })
    .finally(() => pool.end());
}
