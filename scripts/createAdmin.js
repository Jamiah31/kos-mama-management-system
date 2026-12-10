// Membuat satu-satunya akun Admin. Jalankan sekali:
//   node scripts/createAdmin.js "Nama" email@contoh.com KataSandi123
const bcrypt = require('bcrypt');
const pool = require('../src/config/db');
const { ROLE, ACCOUNT_STATUS } = require('../src/constants');
const { isUniqueViolation } = require('../src/utils/dbErrors');

async function main() {
  const [nama, email, password] = process.argv.slice(2);

  if (!nama || !email || !password) {
    console.log('Cara pakai: node scripts/createAdmin.js "Nama" email kataSandi');
    process.exit(1);
  }
  if (password.length < 8) {
    console.log('Kata sandi minimal 8 karakter.');
    process.exit(1);
  }

  try {
    await pool.query(
      `INSERT INTO users (nama, email, password_hash, role, status_akun)
       VALUES ($1, $2, $3, $4, $5)`,
      [nama, email.toLowerCase(), await bcrypt.hash(password, 10), ROLE.ADMIN, ACCOUNT_STATUS.ACTIVE]
    );
    console.log('Akun Admin berhasil dibuat.');
  } catch (err) {
    console.log(isUniqueViolation(err)
      ? 'Gagal: email sudah dipakai atau akun Admin sudah ada (hanya boleh satu).'
      : err.message);
  } finally {
    await pool.end();
  }
}

main();
