// Alur lengkap lewat HTTP dengan database sungguhan: Admin menyetujui akun, membuat sewa, mengakhirinya.
const request = require('supertest');
const bcrypt = require('bcrypt');
const { pool, resetDatabase, one } = require('../helpers/db');
const app = require('../../src/app');

const tokenFrom = (html) => /name="_csrf" value="([0-9a-f]+)"/.exec(html)[1];

beforeEach(resetDatabase);
afterAll(() => pool.end());

async function loginAdmin() {
  await pool.query(
    "INSERT INTO users (nama, email, password_hash, role, status_akun) VALUES ('Arina','admin@kos.com',$1,'admin','Aktif')",
    [await bcrypt.hash('PasswordAdmin1', 4)]
  );
  const agent = request.agent(app);
  const page = await agent.get('/login');
  const res = await agent.post('/login').type('form').send({ _csrf: tokenFrom(page.text), email: 'admin@kos.com', password: 'PasswordAdmin1' });
  expect(res.headers.location).toBe('/admin/dashboard');
  return agent;
}

test('alur Admin dari pendaftaran sampai sewa berakhir', async () => {
  // 1. Calon penghuni mendaftar
  const guest = request.agent(app);
  const reg = await guest.get('/register');
  const registered = await guest.post('/register').type('form').send({
    _csrf: tokenFrom(reg.text), nama: 'Nadya Putri', email: 'nadya@kos.com', kontak: '0812345678',
    password: 'PasswordUji1', konfirmasi_password: 'PasswordUji1',
  });
  expect(registered.status).toBe(302);

  // 2. Admin menyetujui
  const admin = await loginAdmin();
  const pending = await admin.get('/admin/accounts/pending');
  expect(pending.text).toContain('Nadya Putri');
  const userId = (await one("SELECT id FROM users WHERE email='nadya@kos.com'")).id;
  await admin.post(`/admin/accounts/${userId}/approve`).type('form').send({ _csrf: tokenFrom(pending.text) });

  // 3. Admin membuat kamar
  let page = await admin.get('/admin/rooms');
  await admin.post('/admin/rooms').type('form').send({ _csrf: tokenFrom(page.text), kode_kamar: 'a-03', harga_sewa: '850000' });
  page = await admin.get('/admin/rooms');
  expect(page.text).toContain('A-03');
  const roomId = (await one("SELECT id FROM rooms WHERE kode_kamar='A-03'")).id;
  const tenantId = (await one('SELECT id FROM tenants LIMIT 1')).id;

  // 4. Admin membuat sewa
  const form = await admin.get(`/admin/rentals/new?room=${roomId}`);
  expect(form.status).toBe(200);
  expect(form.text).toContain('Nadya Putri');
  const created = await admin.post('/admin/rentals').type('form').send({
    _csrf: tokenFrom(form.text), tenant_id: tenantId, room_id: roomId,
    tanggal_masuk: '2026-12-10', nominal_sewa: '850000', hari_jatuh_tempo: '18',
  });
  expect(created.status).toBe(302);
  expect((await one('SELECT status FROM rooms WHERE id=$1', [roomId])).status).toBe('Terisi');
  expect((await one('SELECT COUNT(*)::int n FROM bills')).n).toBe(1);

  // 5. Halaman daftar dan detail menampilkan data
  const list = await admin.get('/admin/tenants?q=nadya');
  expect(list.text).toContain('A-03');
  const detail = await admin.get(`/admin/tenants/${tenantId}`);
  expect(detail.status).toBe(200);
  expect(detail.text).toContain('Rp850.000');
  const dash = await admin.get('/admin/dashboard');
  expect(dash.text).toContain('Kamar terisi');

  // 6. Dua sewa untuk kamar yang sama ditolak dengan pesan
  const again = await admin.post('/admin/rentals').type('form').send({
    _csrf: tokenFrom(form.text), tenant_id: tenantId, room_id: roomId,
    tanggal_masuk: '2026-12-10', nominal_sewa: '850000', hari_jatuh_tempo: '18',
  });
  expect(again.status).toBe(409);

  // 7. Mengakhiri sewa
  const rentalId = (await one('SELECT id FROM rental_records LIMIT 1')).id;
  const rentalPage = await admin.get(`/admin/rentals/${rentalId}`);
  expect(rentalPage.text).toContain('Akhiri sewa');
  await admin.post(`/admin/rentals/${rentalId}/end`).type('form').send({ _csrf: tokenFrom(rentalPage.text), tanggal_akhir: '2026-12-31' });
  expect((await one('SELECT status FROM rooms WHERE id=$1', [roomId])).status).toBe('Kosong');
});

test('input tidak valid pada formulir sewa menampilkan pesan, bukan error server', async () => {
  const admin = await loginAdmin();
  const form = await admin.get('/admin/rentals/new');
  const res = await admin.post('/admin/rentals').type('form').send({
    _csrf: tokenFrom(form.text), tenant_id: '', room_id: '', tanggal_masuk: '31-12-2026', nominal_sewa: '-5', hari_jatuh_tempo: '40',
  });
  expect(res.status).toBe(400);
  expect(res.text).toContain('Pilih penghuni');
  expect(res.text).toContain('Tanggal masuk tidak valid');
  expect(res.text).toContain('1 sampai 31');
});

test('halaman publik menampilkan data kamar tetapi tidak membocorkan data penghuni', async () => {
  const { createTenant, createRoom } = require('../helpers/db');
  const rentalService = require('../../src/services/rentalService');
  await pool.query("INSERT INTO kos_profile (id, nama_kos, alamat, kontak_wa) VALUES (1, 'Kos Mama', 'Jalan Batang Kapur 14', '08123456789')");
  const tenant = await createTenant({ nama: 'Rahasia Penghuni', email: 'rahasia@kos.com', kontak: '0877000111' });
  const occupied = await createRoom('A-01');
  await createRoom('A-02', 900000);
  await rentalService.createRental({ tenantId: tenant.id, roomId: occupied, tanggalMasuk: '2026-12-10', nominalSewa: '850000', hariJatuhTempo: 18 });

  const res = await request(app).get('/');
  expect(res.status).toBe(200);
  expect(res.text).toContain('A-02');
  expect(res.text).toContain('Rp900.000');
  expect(res.text).not.toContain('A-01');
  expect(res.text).not.toContain('Rahasia Penghuni');
  expect(res.text).not.toContain('rahasia@kos.com');
  expect(res.text).not.toContain('0877000111');
  expect(res.text).not.toContain('850.000');
});
