// Nilai palsu agar pengujian tidak butuh database sungguhan.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgresql://uji:uji@localhost:5432/uji';
process.env.SESSION_SECRET = 'rahasia-untuk-pengujian';
