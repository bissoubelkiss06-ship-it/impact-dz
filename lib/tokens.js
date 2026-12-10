'use strict';
const crypto = require('node:crypto');

const CODE_TTL_MS = 10 * 60e3;
const MAX_ATTEMPTS = 5;
const MAX_SENDS = 5;
const RESEND_GAP_MS = 60e3;
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; // بلا 0 O 1 I L

const sixDigitCode = () => String(crypto.randomInt(0, 1e6)).padStart(6, '0');
const newSalt = () => crypto.randomBytes(16).toString('hex');
const hashCode = (code, salt) => crypto.createHash('sha256').update(`${salt}:${code}`).digest('hex');

// record: صف من جدول email_codes
function checkCode(record, input, now = Date.now()) {
  if (!record || new Date(record.expires_at).getTime() <= now) return 'expired';
  if (record.attempts >= MAX_ATTEMPTS) return 'locked';
  const a = Buffer.from(hashCode(String(input).trim(), record.salt), 'hex');
  const b = Buffer.from(record.code_hash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b) ? 'ok' : 'wrong';
}

// يُصفَّر العداد بعد 24 ساعة من آخر إرسال
function canResend(record, now = Date.now()) {
  if (!record) return true;
  const since = now - new Date(record.last_sent_at).getTime();
  if (since >= 24 * 3600e3) return true;
  return since >= RESEND_GAP_MS && record.sends < MAX_SENDS;
}

const block = (n) => Array.from({ length: n }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join('');
const memberNo = (wilaya) => `IDZ-${String(wilaya || 0).padStart(2, '0')}-${block(4)}-${block(4)}`;
const publicToken = () => crypto.randomBytes(24).toString('base64url');

module.exports = { CODE_TTL_MS, MAX_ATTEMPTS, MAX_SENDS, sixDigitCode, newSalt, hashCode, checkCode, canResend, memberNo, publicToken };
