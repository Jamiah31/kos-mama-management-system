// Satu kumpulan koneksi (pool) PostgreSQL untuk seluruh aplikasi.
const { Pool, types } = require('pg');
const env = require('./env');

// Kolom DATE dibaca sebagai teks 'YYYY-MM-DD' agar tidak bergeser karena zona waktu.
types.setTypeParser(1082, (value) => value);

const isLocal = /localhost|127\.0\.0\.1/.test(env.databaseUrl);

const pool = new Pool({
  connectionString: env.databaseUrl,
  ssl: isLocal ? false : { rejectUnauthorized: false }, // Supabase mewajibkan koneksi terenkripsi
  max: 10,
});

pool.on('error', (err) => console.error('[db] koneksi idle bermasalah:', err.message));

module.exports = pool;
