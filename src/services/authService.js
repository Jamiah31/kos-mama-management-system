const bcrypt = require('bcrypt');
const userRepository = require('../repositories/userRepository');

const SALT_ROUNDS = 10;

// Error yang pesannya aman ditampilkan ke pengguna
function userError(message) {
  const err = new Error(message);
  err.isUserError = true;
  return err;
}

async function register({ nama, email, kontak, password }) {
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  try {
    await userRepository.createUserWithTenant({
      nama,
      email: email.toLowerCase(),
      passwordHash,
      kontak,
    });
  } catch (err) {
    if (err.code === '23505') {
      // kode PostgreSQL untuk pelanggaran UNIQUE (email sudah ada)
      throw userError('Email sudah terdaftar.');
    }
    throw err;
  }
}

async function login(email, password) {
  const user = await userRepository.findByEmail(email.toLowerCase());
  const passwordCocok = user && (await bcrypt.compare(password, user.password_hash));

  // Pesan sama untuk email salah dan password salah (tidak membocorkan info)
  if (!passwordCocok) {
    throw userError('Email atau kata sandi salah.');
  }

  if (user.status_akun === 'Menunggu Konfirmasi') {
    throw userError('Akun Anda masih menunggu konfirmasi Admin.');
  }
  if (user.status_akun === 'Ditolak') {
    throw userError('Pendaftaran akun Anda ditolak oleh Admin.');
  }
  if (user.status_akun === 'Nonaktif') {
    throw userError('Akun Anda tidak aktif. Hubungi pengelola kos.');
  }

  return { id: user.id, nama: user.nama, role: user.role };
}

module.exports = { register, login };