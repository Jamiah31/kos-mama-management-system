// Query SQL untuk tabel kos_profile (selalu satu baris, id = 1).
const pool = require('../config/db');

async function get(db = pool) {
  const { rows } = await db.query(
    `SELECT nama_kos, alamat, deskripsi, fasilitas_umum, kontak_wa,
            nama_bank, no_rekening, atas_nama_rekening
     FROM kos_profile WHERE id = 1`
  );
  return rows[0] || null;
}

// Upsert: tetap berhasil walau barisnya belum ada.
async function save(data, db = pool) {
  await db.query(
    `INSERT INTO kos_profile (id, nama_kos, alamat, deskripsi, fasilitas_umum, kontak_wa,
                              nama_bank, no_rekening, atas_nama_rekening)
     VALUES (1, $1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (id) DO UPDATE SET
       nama_kos = EXCLUDED.nama_kos, alamat = EXCLUDED.alamat, deskripsi = EXCLUDED.deskripsi,
       fasilitas_umum = EXCLUDED.fasilitas_umum, kontak_wa = EXCLUDED.kontak_wa,
       nama_bank = EXCLUDED.nama_bank, no_rekening = EXCLUDED.no_rekening,
       atas_nama_rekening = EXCLUDED.atas_nama_rekening`,
    [data.namaKos, data.alamat, data.deskripsi, data.fasilitasUmum, data.kontakWa,
      data.namaBank, data.noRekening, data.atasNamaRekening]
  );
}

module.exports = { get, save };