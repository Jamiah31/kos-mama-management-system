// Membaca dan memvalidasi variabel lingkungan sekali saja di satu tempat.
const path = require('path');
require('dotenv').config({ quiet: true });

const nodeEnv = process.env.NODE_ENV || 'development';
const required = ['DATABASE_URL', 'SESSION_SECRET'];
const missing = required.filter((key) => !process.env[key]);

if (missing.length > 0) {
  throw new Error(`Isi dulu variabel berikut di file .env: ${missing.join(', ')}`);
}

module.exports = Object.freeze({
  nodeEnv,
  isProd: nodeEnv === 'production',
  isTest: nodeEnv === 'test',
  port: Number(process.env.PORT) || 3000,
  databaseUrl: process.env.DATABASE_URL,
  sessionSecret: process.env.SESSION_SECRET,
  rootDir: path.join(__dirname, '..', '..'),
});
