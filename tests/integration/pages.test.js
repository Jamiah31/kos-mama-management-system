jest.mock('../../src/repositories/kosProfileRepository');
jest.mock('../../src/repositories/roomRepository');

const request = require('supertest');
const app = require('../../src/app');
const kosProfileRepository = require('../../src/repositories/kosProfileRepository');
const roomRepository = require('../../src/repositories/roomRepository');

beforeEach(() => {
  kosProfileRepository.get.mockResolvedValue({
    nama_kos: 'Kos Mama', alamat: 'Jalan Batang Kapur 14', deskripsi: null, fasilitas_umum: 'Wi-Fi, Dapur', kontak_wa: '08123456789',
  });
  roomRepository.listVacant.mockResolvedValue([{ id: 1, kode_kamar: 'A-05', harga_sewa: '850000.00', keterangan: 'Dekat jendela' }]);
  roomRepository.countSummary.mockResolvedValue({ total: 14, terisi: 13, kosong: 1 });
});

describe('Halaman dasar dan keamanan', () => {
  test('beranda dapat dibuka', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Kos Mama');
  });

  test('beranda menampilkan informasi publik kos dan daftar fasilitas yang ditetapkan', async () => {
    const res = await request(app).get('/');
    expect(res.text).toContain('A-05');
    expect(res.text).toContain('Rp850.000');
    expect(res.text).toContain('https://wa.me/628123456789');
    expect(res.text).toContain('Air PAM');
    expect(res.text).toContain('Listrik');
    expect(res.text).toContain('Wi-Fi');
    expect(res.text).toContain('Kasur');
    expect(res.text).toContain('Lemari');
    expect(res.text).not.toContain('Dapur');
  });

  test('beranda tidak membuka rute internal dan memuat pustaka animasi lokal', async () => {
    const res = await request(app).get('/');
    expect(res.text).toContain('/vendor/gsap/gsap.min.js');
    expect((await request(app).get('/vendor/gsap/gsap.min.js')).status).toBe(200);
    expect((await request(app).get('/vendor/lenis/lenis.min.js')).status).toBe(200);
    expect((await request(app).get('/vendor/motion/motion.js')).status).toBe(200);
    expect((await request(app).get('/vendor/gsap/package.json')).status).toBe(404);
  });

  test('halaman login dan daftar dapat dibuka', async () => {
    expect((await request(app).get('/login')).status).toBe(200);
    expect((await request(app).get('/register')).status).toBe(200);
  });

  test('halaman Admin tanpa login diarahkan ke /login', async () => {
    const res = await request(app).get('/admin/dashboard');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/login');
  });

  test('halaman Penghuni tanpa login diarahkan ke /login', async () => {
    const res = await request(app).get('/tenant/dashboard');
    expect(res.status).toBe(302);
  });

  test('POST tanpa token CSRF ditolak', async () => {
    const res = await request(app).post('/login').type('form').send({ email: 'a@b.com', password: 'x' });
    expect(res.status).toBe(403);
  });

  test('alamat yang tidak ada menghasilkan 404', async () => {
    expect((await request(app).get('/tidak-ada')).status).toBe(404);
  });
});
