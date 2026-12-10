'use strict';
const router = require('express').Router();
const { query } = require('../db');

router.get('/healthz', (req, res) => res.json({ ok: true })); // دون قاعدة البيانات حتى تنام Neon
router.get('/healthz/db', async (req, res) => {
  await query('SELECT 1');
  res.json({ ok: true, db: true });
});
router.get('/', (req, res) => res.render('home'));
module.exports = router;
