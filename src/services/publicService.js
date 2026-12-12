// Data halaman publik (REQ-SRS-036). Hanya informasi umum kos, tanpa data penghuni atau pembayaran.
const kosProfileRepository = require('../repositories/kosProfileRepository');
const roomRepository = require('../repositories/roomRepository');
const { toWhatsAppUrl } = require('../utils/phone');

const DEFAULT_PROFILE = {
  nama_kos: 'Kos Mama',
  alamat: 'Jalan Batang Kapur Nomor 14, Alai Parak Kopi, Padang Utara, Kota Padang',
  deskripsi: 'Hunian tenang di Padang Utara, dikelola langsung oleh pemilik, dengan pembayaran dan keluhan yang tercatat rapi.',
  fasilitas_umum: '',
  kontak_wa: null,
};
const DEFAULT_FACILITIES = ['Air PAM', 'Listrik', 'Wi-Fi'];
const PLACEHOLDER = /^isi\s/i; // teks bawaan dari data awal migrasi

function parseFacilities(text) {
  const items = String(text || '').split(/[,\n]/).map((s) => s.trim()).filter((s) => s && !PLACEHOLDER.test(s));
  return items.length ? items : DEFAULT_FACILITIES;
}

async function getHomeData() {
  const [stored, vacantRooms, summary] = await Promise.all([
    kosProfileRepository.get(),
    roomRepository.listVacant(),
    roomRepository.countSummary(),
  ]);

  const profile = {
    ...DEFAULT_PROFILE,
    ...Object.fromEntries(Object.entries(stored || {}).filter(([, v]) => v !== null && v !== '')),
  };
  const prices = vacantRooms.map((r) => Number(r.harga_sewa));

  return {
    profile,
    summary,
    vacantRooms,
    facilities: parseFacilities(profile.fasilitas_umum),
    minPrice: prices.length ? Math.min(...prices) : null,
    maxPrice: prices.length ? Math.max(...prices) : null,
    whatsappUrl: toWhatsAppUrl(profile.kontak_wa, `Halo, saya ingin menanyakan kamar di ${profile.nama_kos}.`),
    roomWhatsappUrl: (code) => toWhatsAppUrl(profile.kontak_wa, `Halo, saya ingin menanyakan kamar ${code} di ${profile.nama_kos}.`),
    mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(profile.alamat)}`,
  };
}

module.exports = { getHomeData, parseFacilities };
