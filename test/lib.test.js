'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { WILAYAS, wilayaName } = require('../lib/wilayas');
const { can, wilayaScope } = require('../lib/roles');
const { validate, isBot } = require('../lib/validate');
const { createLimiter, LIMITS } = require('../lib/rate-limit');
const t = require('../lib/tokens');
const m = require('../lib/messages');

test('69 wilayas with matching numbers', () => {
  assert.equal(WILAYAS.length, 69);
  assert.equal(wilayaName(19, 'en'), 'Sétif');
  assert.equal(wilayaName(69), 'الأبيض سيدي الشيخ');
  assert.ok(WILAYAS.every((w) => w.ar && w.en));
});
test('roles and scope', () => {
  assert.ok(can({ role: 'super_admin' }, 'blood'));
  assert.ok(!can({ role: 'editor' }, 'blood'));
  assert.ok(!can({ role: 'toString' }, 'content'));
  assert.ok(!can(null, 'content'));
  assert.equal(wilayaScope({ role: 'wilaya_coordinator' }), 0);
});
test('validation', () => {
  const rules = { email: { type: 'email', required: true }, phone: { type: 'phone' }, wilaya: { type: 'wilaya' }, ok: { type: 'consent', required: true }, day: { type: 'date' } };
  const good = validate({ email: ' A@B.dz ', phone: '0550 12 34 56', wilaya: '19', ok: 'on' }, rules);
  assert.ok(good.valid);
  assert.deepEqual([good.values.email, good.values.phone, good.values.wilaya], ['a@b.dz', '0550123456', 19]);
  const bad = validate({ email: 'x', phone: '123', wilaya: '70', day: '2026-02-30' }, rules);
  assert.deepEqual(Object.keys(bad.errors).sort(), ['day', 'email', 'ok', 'phone', 'wilaya']);
  assert.ok(isBot({ website: 'spam' }));
});
test('login limit: 8 per 15 minutes', () => {
  let time = 0;
  const l = createLimiter({ ...LIMITS.login, now: () => time });
  for (let i = 0; i < 8; i++) assert.ok(l.hit('ip').allowed);
  assert.ok(!l.hit('ip').allowed);
  time = 15 * 60e3;
  assert.ok(l.hit('ip').allowed);
});
test('email codes', () => {
  const salt = t.newSalt();
  const rec = { salt, code_hash: t.hashCode('012345', salt), expires_at: new Date(1000), attempts: 0, sends: 1, last_sent_at: new Date(0) };
  assert.match(t.sixDigitCode(), /^\d{6}$/);
  assert.equal(t.checkCode(rec, '012345', 0), 'ok');
  assert.equal(t.checkCode(rec, '999999', 0), 'wrong');
  assert.equal(t.checkCode(rec, '012345', 1000), 'expired');
  assert.equal(t.checkCode({ ...rec, attempts: 5 }, '012345', 0), 'locked');
  assert.ok(!t.canResend(rec, 30e3));
  assert.ok(t.canResend(rec, 61e3));
  assert.match(t.memberNo(19), /^IDZ-19-[2-9A-Z]{4}-[2-9A-Z]{4}$/);
});
test('emails escape input and keep quota', () => {
  const mail = m.alertEmail({ title: 'a\r\nBcc: x', message: '<script>', place: 'سطيف' });
  assert.ok(!mail.subject.includes('\n'));
  assert.ok(mail.html.includes('&lt;script&gt;'));
  assert.ok(m.codeEmail({ lang: 'en', name: 'A', code: '123456', purpose: 'reset' }).text.includes('123456'));
  assert.equal(m.alertBatchSize(300, 10), 230);
  assert.equal(m.alertBatchSize(300, 290), 0);
});
