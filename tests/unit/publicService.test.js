const { PUBLIC_FACILITIES } = require('../../src/services/publicService');

describe('PUBLIC_FACILITIES', () => {
  test('menyediakan daftar fasilitas halaman publik sesuai keputusan pemilik', () => {
    expect(PUBLIC_FACILITIES).toEqual(['Air PAM', 'Listrik', 'Wi-Fi', 'Kasur', 'Lemari']);
  });
});
