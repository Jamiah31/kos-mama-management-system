require('dotenv').config();
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const pool = require('./config/db');

const app = express();

// Pengaturan template engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '..', 'views'));

// Middleware global
app.use(helmet());
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Route uji coba
app.get('/', (req, res) => {
  res.send('Kos Mama: server berjalan');
});

app.get('/health', async (req, res) => {
  try {
    const hasil = await pool.query('SELECT COUNT(*) AS jumlah_kamar FROM rooms');
    res.json({
      server: 'ok',
      database: 'ok',
      jumlah_kamar: hasil.rows[0].jumlah_kamar,
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ server: 'ok', database: 'gagal' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});