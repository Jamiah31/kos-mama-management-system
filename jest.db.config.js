// Pengujian dengan database PostgreSQL sungguhan (npm run test:db).
// WAJIB memakai database khusus uji, isinya dihapus setiap pengujian.
module.exports = {
  testEnvironment: 'node',
  setupFiles: ['<rootDir>/tests/setup.db.js'],
  testMatch: ['<rootDir>/tests/db/**/*.test.js'],
  testTimeout: 20000,
};
