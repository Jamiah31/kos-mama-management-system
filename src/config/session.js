// Sesi login disimpan di tabel "session" pada database (kecuali saat pengujian).
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const pool = require('./db');
const env = require('./env');

const EIGHT_HOURS = 1000 * 60 * 60 * 8;

function buildSession() {
  return session({
    store: env.isTest ? undefined : new pgSession({ pool, tableName: 'session' }),
    name: 'kosmama.sid',
    secret: env.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.isProd,
      maxAge: EIGHT_HOURS,
    },
  });
}

module.exports = { buildSession, SESSION_COOKIE: 'kosmama.sid' };
