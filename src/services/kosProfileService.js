// Profil kos dan rekening pemilik. Menjadi sumber halaman publik dan info transfer di tagihan.
const kosProfileRepository = require('../repositories/kosProfileRepository');

const DEFAULTS = Object.freeze({
  nama_kos: 'Kos Mama', alamat: null, deskripsi: null, fasilitas_umum: null, kontak_wa: null,
  nama_bank: null, no_rekening: null, atas_nama_rekening: null,
});

async function get() {
  const profile = await kosProfileRepository.get();
  return { ...DEFAULTS, ...(profile || {}) };
}

// Fasilitas ditulis dipisah koma; dirapikan (spasi, kosong, dobel) sebelum disimpan.
function normalizeFacilities(text) {
  const seen = new Set();
  const items = [];
  for (const part of String(text || '').split(',')) {
    const item = part.trim();
    const key = item.toLowerCase();
    if (item && !seen.has(key)) { seen.add(key); items.push(item); }
  }
  return items.join(', ');
}

const facilitiesOf = (profile) => String(profile.fasilitas_umum || '').split(',').map((s) => s.trim()).filter(Boolean);

// Info transfer untuk ditampilkan ke penghuni. "lengkap" false bila rekening belum diisi.
function bankInfo(profile) {
  return {
    namaBank: profile.nama_bank,
    noRekening: profile.no_rekening,
    atasNama: profile.atas_nama_rekening,
    lengkap: Boolean(profile.nama_bank && profile.no_rekening && profile.atas_nama_rekening),
  };
}

const emptyToNull = (value) => {
  const text = String(value || '').trim();
  return text === '' ? null : text;
};

function save(data) {
  return kosProfileRepository.save({
    namaKos: String(data.nama_kos).trim(),
    alamat: emptyToNull(data.alamat),
    deskripsi: emptyToNull(data.deskripsi),
    fasilitasUmum: emptyToNull(normalizeFacilities(data.fasilitas_umum)),
    kontakWa: emptyToNull(data.kontak_wa),
    namaBank: emptyToNull(data.nama_bank),
    noRekening: emptyToNull(data.no_rekening),
    atasNamaRekening: emptyToNull(data.atas_nama_rekening),
  });
}

module.exports = { get, save, normalizeFacilities, facilitiesOf, bankInfo };