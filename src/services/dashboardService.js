// Menggabungkan data ringkasan untuk dashboard.
const userRepository = require('../repositories/userRepository');
const roomRepository = require('../repositories/roomRepository');
const { ACCOUNT_STATUS } = require('../constants');

async function getAdminSummary() {
  const [pending, tenants, rooms] = await Promise.all([
    userRepository.countTenantsByStatus(ACCOUNT_STATUS.PENDING),
    userRepository.countActiveTenants(),
    roomRepository.countSummary(),
  ]);
  return { pending, tenants, rooms };
}

module.exports = { getAdminSummary };
