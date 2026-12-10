const pool = require('../../src/config/db');
const { migrate } = require('../../scripts/migrate');
const userRepository = require('../../src/repositories/userRepository');
const roomRepository = require('../../src/repositories/roomRepository');
const { ACCOUNT_STATUS } = require('../../src/constants');

const TABLES = [
  'payments', 'income_transactions', 'bills', 'rental_records', 'maintenance', 'complaints',
  'inventory', 'expenses', 'announcements', 'tenants', 'users', 'rooms', 'kos_profile',
];

// Menyiapkan skema lalu mengosongkan semua tabel agar tiap pengujian mulai dari data bersih.
async function resetDatabase() {
  await migrate(pool);
  await pool.query(`TRUNCATE ${TABLES.join(', ')} RESTART IDENTITY CASCADE`);
}

let counter = 0;
async function createTenant(overrides = {}) {
  counter += 1;
  const data = {
    nama: `Penghuni ${counter}`,
    email: `penghuni${counter}@kos.com`,
    passwordHash: 'hash-uji',
    kontak: '0812345678',
    status: ACCOUNT_STATUS.ACTIVE,
    alamatAsal: null, namaWali: null, kontakWali: null, hubunganWali: null,
    ...overrides,
  };
  await userRepository.createTenantAccount(data);
  const { rows } = await pool.query(
    'SELECT t.id FROM tenants t JOIN users u ON u.id = t.user_id WHERE u.email = $1', [data.email]
  );
  return { id: rows[0].id, email: data.email };
}

async function createRoom(kode = 'A-01', harga = 850000) {
  await roomRepository.create({ kode, harga, keterangan: null });
  const { rows } = await pool.query('SELECT id FROM rooms WHERE kode_kamar = $1', [kode]);
  return rows[0].id;
}

const one = async (sql, params) => (await pool.query(sql, params)).rows[0];

module.exports = { pool, resetDatabase, createTenant, createRoom, one };
