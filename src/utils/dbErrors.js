// Kode error PostgreSQL yang sering dipakai.
const UNIQUE_VIOLATION = '23505';
const FOREIGN_KEY_VIOLATION = '23503';

module.exports = {
  isUniqueViolation: (err) => err && err.code === UNIQUE_VIOLATION,
  isForeignKeyViolation: (err) => err && err.code === FOREIGN_KEY_VIOLATION,
};
