// Merakit aplikasi Express. Urutan middleware di sini penting.
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const env = require('./config/env');
const { buildSession } = require('./config/session');
const { flash } = require('./middleware/flash');
const { locals } = require('./middleware/locals');
const { csrfProtection } = require('./middleware/csrf');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const routes = require('./routes');

function createApp() {
  const app = express();

  if (env.isProd) app.set('trust proxy', 1); // di belakang proxy hosting (HTTPS)
  app.set('view engine', 'ejs');
  app.set('views', path.join(env.rootDir, 'views'));

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          ...helmet.contentSecurityPolicy.getDefaultDirectives(),
          'style-src': ["'self'", 'https://fonts.googleapis.com', "'unsafe-inline'"],
          'font-src': ["'self'", 'https://fonts.gstatic.com'],
          'img-src': ["'self'", 'data:'],
          'upgrade-insecure-requests': null, // agar berjalan di http://localhost
        },
      },
    })
  );
  app.use(express.urlencoded({ extended: true }));
  app.use(express.json());
  app.use(express.static(path.join(env.rootDir, 'public')));
  // Pustaka animasi dilayani dari node_modules (hanya folder dist), tanpa CDN.
  [['gsap', 'gsap/dist'], ['lenis', 'lenis/dist'], ['motion', 'motion/dist']].forEach(([name, dir]) =>
    app.use(`/vendor/${name}`, express.static(path.join(env.rootDir, 'node_modules', dir)))
  );

  app.use(buildSession());
  app.use(flash);
  app.use(locals);
  app.use(csrfProtection);

  app.use(routes);
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = createApp();
