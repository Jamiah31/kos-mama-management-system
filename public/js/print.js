// Tombol cetak untuk laporan keuangan dan rekap tagihan (patuh CSP tanpa inline handler).
document.querySelectorAll('[data-print]').forEach((btn) => {
  btn.addEventListener('click', () => window.print());
});
