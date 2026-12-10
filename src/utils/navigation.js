const { ROLE } = require('../constants');

// Halaman awal setelah login sesuai peran.
function homePathFor(role) {
  return role === ROLE.ADMIN ? '/admin/dashboard' : '/tenant/dashboard';
}

module.exports = { homePathFor };
