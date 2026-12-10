// Nilai uang dari PostgreSQL (NUMERIC) datang sebagai string, jadi diubah dulu.
function formatRupiah(value) {
  return 'Rp' + Number(value || 0).toLocaleString('id-ID');
}

module.exports = { formatRupiah };
