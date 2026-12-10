// Semua nilai tetap (status, peran, kategori) ada di sini, sesuai SRS bagian 3.5.
// Jangan menulis string status langsung di kode lain, pakai konstanta ini.
module.exports = Object.freeze({
  TIMEZONE: 'Asia/Jakarta',

  ROLE: Object.freeze({ ADMIN: 'admin', TENANT: 'penghuni' }),

  ACCOUNT_STATUS: Object.freeze({
    PENDING: 'Menunggu Konfirmasi',
    ACTIVE: 'Aktif',
    REJECTED: 'Ditolak',
    INACTIVE: 'Nonaktif',
  }),

  TENANT_STATUS: Object.freeze({ ACTIVE: 'Aktif', INACTIVE: 'Nonaktif' }),
  ROOM_STATUS: Object.freeze({ OCCUPIED: 'Terisi', VACANT: 'Kosong', INACTIVE: 'Nonaktif' }),
  RENTAL_STATUS: Object.freeze({ ACTIVE: 'Aktif', ENDED: 'Selesai' }),
  BILL_STATUS: Object.freeze({ UNPAID: 'Belum Dibayar', PAID: 'Sudah Dibayar' }),
  PAYMENT_STATUS: Object.freeze({ VALID: 'Valid', CANCELLED: 'Dibatalkan' }),
  PAYMENT_METHOD: Object.freeze({ CASH: 'Tunai', TRANSFER: 'Transfer' }),
  COMPLAINT_STATUS: Object.freeze({ NEW: 'Baru', IN_PROGRESS: 'Diproses', DONE: 'Selesai' }),
  COMPLAINT_CATEGORIES: Object.freeze(['Air', 'Listrik', 'Lampu/Kabel', 'Wi-Fi', 'Lainnya']),
  MAINTENANCE_STATUS: Object.freeze({ PLANNED: 'Direncanakan', IN_PROGRESS: 'Dikerjakan', DONE: 'Selesai' }),
  EXPENSE_CATEGORIES: Object.freeze(['Air PAM', 'Listrik', 'Wi-Fi', 'Perbaikan', 'Lainnya']),
  ITEM_CONDITIONS: Object.freeze(['Baik', 'Rusak Ringan', 'Rusak Berat', 'Perlu Diganti']),
  ANNOUNCEMENT_STATUS: Object.freeze({ DRAFT: 'Draf', PUBLISHED: 'Dipublikasikan' }),
});
