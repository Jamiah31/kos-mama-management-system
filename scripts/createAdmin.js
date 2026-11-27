require('dotenv').config();
const bcrypt = require('bcrypt');
const pool = require('../src/config/db');

async function main() {
  const [nama, email, password] = process.argv.slice(2);

  if (!nama || !email || !password) {
    console.log('Cara pakai: node scripts/createAdmin.js "Nama" email password');
    process.exit(1);
  }
  if (password.length < 8) {
    console.log('Kata sandi minimal 8 karakter.');
    process.exit(1);
  }

  const hash = await bcrypt.hash(password, 10);

  try {
    await pool.query(
      `INSERT INTO users (nama, email, password_hash, role, status_akun)
       VALUES ($1, $2, $3, 'admin', 'Aktif')`,
      [nama, email.toLowerCase(), hash]
    );
    console.log('Akun Admin berhasil dibuat.');
  } catch (err) {
    if (err.code === '23505') {
      console.log('Gagal: email sudah dipakai atau akun Admin sudah ada (hanya boleh satu).');
    } else {
      console.error(err.message);
    }
  } finally {
    await pool.end();
  }
}

main();