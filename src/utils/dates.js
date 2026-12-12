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

const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus',
  'September', 'Oktober', 'November', 'Desember'];

// Contoh: periodLabel(12, 2026) => 'Desember 2026'
function periodLabel(bulan, tahun) {
  return `${MONTHS[Number(bulan) - 1] || '?'} ${tahun}`;
}

// Periode berjalan menurut WIB.
function currentPeriod(now = new Date()) {
  return periodOf(todayISO(now));
}

// Membaca 'YYYY-MM' (isi input type=month). Mengembalikan null jika tidak valid.
function parsePeriodInput(text) {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(String(text || ''));
  if (!match) return null;
  const tahun = Number(match[1]);
  if (tahun < 2000 || tahun > 2100) return null;
  return { tahun, bulan: Number(match[2]) };
}

const periodInput = ({ tahun, bulan }) => `${tahun}-${pad(bulan)}`;

// Tanggal awal dan akhir sebuah bulan (ISO), termasuk kedua ujungnya.
function monthRange(tahun, bulan) {
  return { from: `${tahun}-${pad(bulan)}-01`, to: `${tahun}-${pad(bulan)}-${pad(daysInMonth(tahun, bulan))}` };
}

// Sapaan menurut jam di WIB: pagi, siang, sore, atau malam.
function greeting(now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: TIMEZONE, hour: '2-digit', hour12: false }).format(now)) % 24;
  if (hour < 11) return 'pagi';
  if (hour < 15) return 'siang';
  if (hour < 18) return 'sore';
  return 'malam';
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

module.exports = {
  todayISO, daysInMonth, dueDateFor, periodOf, firstBillDueDate, isOverdue, formatDate,
  periodLabel, currentPeriod, parsePeriodInput, periodInput, monthRange, greeting,
};