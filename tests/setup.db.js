require('dotenv').config({ quiet: true });
// Pengaman: pengujian database tidak boleh menyentuh database produksi.
const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error('Isi TEST_DATABASE_URL dengan database KHUSUS uji (nama database harus diakhiri _test).');

const dbName = new URL(url).pathname.replace('/', '');
if (!dbName.endsWith('_test')) {
  throw new Error(`Nama database "${dbName}" tidak diakhiri _test. Pengujian dibatalkan agar data aman.`);
}

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = url;
process.env.SESSION_SECRET = 'rahasia-untuk-pengujian';