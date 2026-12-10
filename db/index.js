'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL.replace('sslmode=require', 'sslmode=verify-full'),
  max: Number(process.env.PG_MAX) || 5,
  idleTimeoutMillis: 30000,
});
// Neon تغلق الاتصال الخامل: دون هذا المعالج يسقط الخادم
pool.on('error', (err) => console.error('DB idle connection error:', err.message));

const query = (text, params) => pool.query(text, params);
const initSchema = () => pool.query(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
module.exports = { pool, query, initSchema };
