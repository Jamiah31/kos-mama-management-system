const request = require('supertest');
const app = require('../../src/app');

describe('Halaman dasar dan keamanan', () => {
  test('beranda dapat dibuka', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Kos Mama');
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
