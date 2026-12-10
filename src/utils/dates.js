// Fungsi tanggal murni (tanpa database) agar mudah diuji.
// Tanggal disimpan dan dipertukarkan sebagai teks ISO 'YYYY-MM-DD'.
const { TIMEZONE } = require('../constants');

const pad = (n) => String(n).padStart(2, '0');
const ISO_DATE = /^\d{4}-\d{2}-\d{2}/;

// Tanggal hari ini menurut zona waktu bisnis (WIB), bukan zona waktu server.
function todayISO(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE }).format(now);
}

// Jumlah hari dalam bulan. month: 1 sampai 12.
function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

// Aturan SRS: jika tanggal jatuh tempo (29, 30, 31) tidak ada pada bulan itu,
// dipakai hari terakhir bulan tersebut.
function dueDateFor(year, month, dueDay) {
  const day = Math.min(dueDay, daysInMonth(year, month));
  return `${year}-${pad(month)}-${pad(day)}`;
}

// Periode tagihan (bulan dan tahun) dari sebuah tanggal ISO.
function periodOf(isoDate) {
  const [tahun, bulan] = String(isoDate).slice(0, 10).split('-').map(Number);
  return { tahun, bulan };
}

// Jatuh tempo tagihan pertama: tanggal jatuh tempo pada bulan masuk. Jika tanggal itu
// sudah lewat sebelum penghuni masuk, jatuh tempo menjadi tanggal masuk.
function firstBillDueDate(entryDate, dueDay) {
  const { tahun, bulan } = periodOf(entryDate);
  const due = dueDateFor(tahun, bulan, dueDay);
  const entry = String(entryDate).slice(0, 10);
  return due < entry ? entry : due;
}

// Tagihan terlambat: belum dibayar dan jatuh tempo sudah lewat (dihitung saat tampil).
function isOverdue(dueDate, now = new Date()) {
  return String(dueDate).slice(0, 10) < todayISO(now);
}

function parseDate(value) {
  if (value instanceof Date) return value;
  const text = String(value);
  if (ISO_DATE.test(text)) {
    const [y, m, d] = text.slice(0, 10).split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(value);
}

function formatDate(value) {
  if (!value) return '-';
  return parseDate(value).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

module.exports = { todayISO, daysInMonth, dueDateFor, periodOf, firstBillDueDate, isOverdue, formatDate };
