const { daysInMonth, dueDateFor, periodOf, firstBillDueDate, isOverdue, formatDate, todayISO } = require('../../src/utils/dates');

describe('dueDateFor (aturan tanggal 29, 30, 31)', () => {
  test.each([
    [2026, 12, 18, '2026-12-18'],
    [2026, 2, 31, '2026-02-28'],
    [2028, 2, 31, '2028-02-29'],
    [2026, 4, 31, '2026-04-30'],
    [2026, 1, 31, '2026-01-31'],
  ])('%i-%i tanggal %i menjadi %s', (y, m, d, expected) => {
    expect(dueDateFor(y, m, d)).toBe(expected);
  });
});

describe('periode dan tagihan pertama', () => {
  test('periodOf', () => expect(periodOf('2026-12-10')).toEqual({ tahun: 2026, bulan: 12 }));
  test('jatuh tempo masih di depan: dipakai apa adanya', () => {
    expect(firstBillDueDate('2026-12-10', 18)).toBe('2026-12-18');
  });
  test('jatuh tempo sudah lewat: dipakai tanggal masuk', () => {
    expect(firstBillDueDate('2026-12-20', 18)).toBe('2026-12-20');
  });
  test('tanggal 31 pada bulan pendek', () => {
    expect(firstBillDueDate('2027-02-01', 31)).toBe('2027-02-28');
  });
});

describe('daysInMonth', () => {
  test('menghitung jumlah hari', () => {
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2026, 12)).toBe(31);
  });
});

describe('isOverdue (penanda Terlambat dihitung saat tampil)', () => {
  const now = new Date('2026-12-10T03:00:00Z'); // 10 Des 2026 pukul 10.00 WIB
  test('lewat jatuh tempo', () => expect(isOverdue('2026-12-09', now)).toBe(true));
  test('tepat hari jatuh tempo belum terlambat', () => expect(isOverdue('2026-12-10', now)).toBe(false));
  test('belum jatuh tempo', () => expect(isOverdue('2026-12-18', now)).toBe(false));
});

describe('zona waktu WIB', () => {
  test('pukul 00.30 WIB sudah dihitung sebagai hari berikutnya', () => {
    expect(todayISO(new Date('2026-12-09T17:30:00Z'))).toBe('2026-12-10');
  });
});

describe('formatDate', () => {
  test('teks ISO tidak bergeser hari', () => {
    expect(formatDate('2026-12-10')).toContain('10');
  });
  test('kosong menjadi tanda strip', () => expect(formatDate(null)).toBe('-'));
});
