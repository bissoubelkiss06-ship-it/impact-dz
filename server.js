'use strict';
const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const session = require('express-session');
const PgStore = require('connect-pg-simple')(session);
const { csrfSync } = require('csrf-sync');
const { rateLimit } = require('express-rate-limit');

for (const name of ['DATABASE_URL', 'SESSION_SECRET']) {
  if (!process.env[name]) { console.error(`Missing environment variable: ${name}`); process.exit(1); }
}
const { pool, query, initSchema } = require('./db');
const { pickLang, translator } = require('./lib/i18n');
const { createMailer } = require('./services/mail');

const prod = process.env.NODE_ENV === 'production';
const app = express();
app.set('trust proxy', 1);
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.locals.mailer = createMailer({ query });
app.locals.baseUrl = (process.env.BASE_URL?.startsWith('http') ? process.env.BASE_URL : process.env.RENDER_EXTERNAL_URL) || 'http://localhost:3000';

app.use(helmet({
  contentSecurityPolicy: { directives: {
    imgSrc: ["'self'", 'data:', 'https://res.cloudinary.com', 'https://tile.openstreetmap.org'],
    upgradeInsecureRequests: prod ? [] : null,
  } },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' }, // بلاطات OSM تشترط Referer
}));
app.use('/static', express.static(path.join(__dirname, 'public'), { maxAge: prod ? '1d' : 0 }));
app.use('/fonts', express.static(path.join(__dirname, 'node_modules/@fontsource/cairo'), { maxAge: '30d' }));
app.get('/favicon.ico', (req, res) => res.redirect(301, '/static/img/logo.svg'));

app.use((req, res, next) => {
  const lang = pickLang(req.query.lang, req.headers.cookie);
  if (req.query.lang === lang) res.cookie('lang', lang, { maxAge: 31536e6, sameSite: 'lax', secure: prod });
  Object.assign(res.locals, { lang, dir: lang === 'ar' ? 'rtl' : 'ltr', t: translator(lang), user: null });
  next();
});
app.use(rateLimit({ windowMs: 15 * 60e3, limit: 400, standardHeaders: 'draft-8', legacyHeaders: false, skip: (req) => req.path === '/healthz' }));
app.use(express.urlencoded({ extended: false, limit: '50kb' }));
app.use(session({
  store: new PgStore({ pool, createTableIfMissing: false }),
  name: 'idz.sid',
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: prod, maxAge: 7 * 24 * 3600e3 },
}));
const { generateToken, csrfSynchronisedProtection } = csrfSync({
  getTokenFromRequest: (req) => req.body?._csrf || req.headers['x-csrf-token'],
});
app.use(csrfSynchronisedProtection);
app.use((req, res, next) => { res.locals.csrfToken = () => generateToken(req); next(); });

app.use(require('./routes'));

app.use((req, res) => res.status(404).render('error', { status: 404 }));
app.use((err, req, res, next) => {
  const status = err.status === 403 || err.code === 'EBADCSRFTOKEN' ? 403 : 500;
  if (status === 500) console.error('SERVER ERROR', req.method, req.path, err);
  if (res.headersSent) return next(err);
  res.status(status).render('error', { status });
});

const port = Number(process.env.PORT) || 3000;
initSchema()
  .then(() => {
    console.log('DB: schema ready');
    app.listen(port, '0.0.0.0', () => console.log(`Impact DZ listening on ${port}`));
    app.locals.mailer.check();
  })
  .catch((err) => { console.error('DB: startup failed:', err.message); process.exit(1); });
