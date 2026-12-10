'use strict';
const BLOOD = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const EMAIL = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/;
const PHONE = /^(?:\+213|00213|0)(?:[5-7]\d{8}|[2-4]\d{7})$/;

const bad = (code) => ({ error: code });
const ok = (value) => ({ value });

const TYPES = {
  text: (s, r) => (s.length > (r.max || 200) || s.length < (r.min || 0) ? bad('length') : ok(s)),
  email: (s) => (s.length <= 254 && EMAIL.test(s) ? ok(s.toLowerCase()) : bad('email')),
  phone: (s) => { const p = s.replace(/[\s.-]/g, ''); return PHONE.test(p) ? ok(p) : bad('phone'); },
  int: (s, r) => { const n = Number(s); return /^\d+$/.test(s) && n >= r.min && n <= r.max ? ok(n) : bad('number'); },
  wilaya: (s) => TYPES.int(s, { min: 1, max: 69 }),
  blood: (s) => (BLOOD.includes(s) ? ok(s) : bad('choice')),
  enum: (s, r) => (r.values.includes(s) ? ok(s) : bad('choice')),
  date: (s) => {
    const d = new Date(`${s}T00:00:00Z`);
    return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s) ? ok(s) : bad('date');
  },
  url: (s) => { try { return new URL(s).protocol === 'https:' ? ok(s) : bad('url'); } catch { return bad('url'); } },
};

function validate(body, rules) {
  const values = {};
  const errors = {};
  for (const [name, rule] of Object.entries(rules)) {
    const raw = body?.[name];
    if (rule.type === 'consent') {
      values[name] = raw === 'on' || raw === '1';
      if (rule.required && !values[name]) errors[name] = 'consent';
      continue;
    }
    if (rule.type === 'password') {
      const p = typeof raw === 'string' ? raw : '';
      // bcrypt يتجاهل ما بعد 72 بايت
      if (p.length < 8 || Buffer.byteLength(p) > 72) errors[name] = 'password';
      else values[name] = p;
      continue;
    }
    const s = typeof raw === 'string' ? raw.trim() : '';
    if (!s) {
      if (rule.required) errors[name] = 'required';
      else values[name] = null;
      continue;
    }
    const result = TYPES[rule.type](s, rule);
    if (result.error) errors[name] = result.error;
    else values[name] = result.value;
  }
  return { values, errors, valid: Object.keys(errors).length === 0 };
}

// حقل مخفي اسمه website: البشر يتركونه فارغا
const isBot = (body) => Boolean(body?.website);

module.exports = { validate, isBot, BLOOD };
