const { toWhatsAppUrl } = require('../../src/utils/phone');

describe('toWhatsAppUrl', () => {
  test.each([
    ['0812-3456-7890', 'https://wa.me/6281234567890'],
    ['+62 812 3456 7890', 'https://wa.me/6281234567890'],
    ['6281234567890', 'https://wa.me/6281234567890'],
    ['81234567890', 'https://wa.me/6281234567890'],
  ])('%s', (input, expected) => expect(toWhatsAppUrl(input)).toBe(expected));

  test('kosong menghasilkan null', () => {
    expect(toWhatsAppUrl('')).toBeNull();
    expect(toWhatsAppUrl(null)).toBeNull();
  });
  test('pesan disandikan ke dalam tautan', () => {
    expect(toWhatsAppUrl('0812', 'Halo kamar A-01')).toBe('https://wa.me/62812?text=Halo%20kamar%20A-01');
  });
});
