// Aturan bisnis registrasi dan login.
const bcrypt = require('bcrypt');
const userRepository = require('../repositories/userRepository');
const { ACCOUNT_STATUS } = require('../constants');
const { AppError } = require('../utils/errors');
const { isUniqueViolation } = require('../utils/dbErrors');

const SALT_ROUNDS = 10;

const BLOCKED_MESSAGES = {
  [ACCOUNT_STATUS.PENDING]: 'Akun Anda masih menunggu konfirmasi Admin.',
  [ACCOUNT_STATUS.REJECTED]: 'Pendaftaran akun Anda ditolak oleh Admin.',
  [ACCOUNT_STATUS.INACTIVE]: 'Akun Anda tidak aktif. Hubungi pengelola kos.',
};

async function register({ nama, email, kontak, password }) {
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  try {
    await userRepository.createTenantAccount({
      nama,
      email: email.toLowerCase(),
      passwordHash,
      kontak,
      status: ACCOUNT_STATUS.PENDING,
      alamatAsal: null,
      namaWali: null,
      kontakWali: null,
      hubunganWali: null,
    });
  } catch (err) {
    if (isUniqueViolation(err)) throw new AppError('Email sudah terdaftar.', 409);
    throw err;
  }
}

async function login(email, password) {
  const user = await userRepository.findByEmail(email.toLowerCase());
  const passwordMatches = user && (await bcrypt.compare(password, user.password_hash));

  // Pesan yang sama untuk email salah dan kata sandi salah (tidak membocorkan informasi).
  if (!passwordMatches) throw new AppError('Email atau kata sandi salah.', 401);

  const blocked = BLOCKED_MESSAGES[user.status_akun];
  if (blocked) throw new AppError(blocked, 403);

  return { id: user.id, nama: user.nama, role: user.role };
}

module.exports = { register, login };
