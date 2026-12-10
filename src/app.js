require('dotenv').config();
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const pool = require('./config/db');

const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { csrfProtection } = require('./middleware/csrf');
const dashboardRoutes = require('./routes/dashboardRoutes');
const roomRoutes = require('./routes/roomRoutes');

const app = express();

app.locals.rupiah = (n) => 'Rp' + Number(n).toLocaleString('id-ID');

// Template engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '..', 'views'));

// Keamanan header. CDN Bootstrap diizinkan secara eksplisit.
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        'style-src': ["'self'", 'https://fonts.googleapis.com', "'unsafe-inline'"],
        'font-src': ["'self'", 'https://fonts.gstatic.com'],
        'img-src': ["'self'", 'data:'],
        'upgrade-insecure-requests': null,
      },
    },
  })
);

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Sesi login, disimpan di tabel "session" pada database
app.use(
  session({
    store: new pgSession({ pool, tableName: 'session' }),
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 1000 * 60 * 60 * 8, // 8 jam
    },
  })
);

// Data yang tersedia di semua tampilan (nama user login, pesan notifikasi)
app.use((req, res, next) => {
  res.locals.currentUser = req.session.user || null;
  res.locals.flash = req.session.flash || null;
  delete req.session.flash;
  next();
});

app.use(csrfProtection);

// Routes
app.get('/', (req, res) => {
  res.render('public/home', { title: 'Beranda' });
});

app.get('/health', async (req, res) => {
  try {
    const hasil = await pool.query('SELECT COUNT(*) AS jumlah_kamar FROM rooms');
    res.json({ server: 'ok', database: 'ok', jumlah_kamar: hasil.rows[0].jumlah_kamar });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ server: 'ok', database: 'gagal' });
  }
});

app.use(authRoutes);
app.use(dashboardRoutes);
app.use(adminRoutes);
app.use(roomRoutes);

// 404 dan penanganan error (tidak membocorkan detail teknis)
app.use((req, res) => {
  res.status(404).render('error', { title: 'Tidak ditemukan', message: 'Halaman tidak ditemukan.' });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('error', { title: 'Kesalahan', message: 'Terjadi kesalahan pada server.' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});