const { parseFacilities } = require('../../src/services/publicService');

describe('parseFacilities', () => {
  test('memecah dengan koma dan baris baru', () => {
    expect(parseFacilities('Wi-Fi, Dapur bersama\nParkir motor')).toEqual(['Wi-Fi', 'Dapur bersama', 'Parkir motor']);
  });
  test('teks bawaan migrasi diabaikan dan diganti fasilitas standar', () => {
    expect(parseFacilities('Isi fasilitas umum di sini')).toEqual(['Air PAM', 'Listrik', 'Wi-Fi']);
  });
  test('kosong memakai fasilitas standar', () => {
    expect(parseFacilities(null)).toEqual(['Air PAM', 'Listrik', 'Wi-Fi']);
  });
});
