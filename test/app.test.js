'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { locales, pickLang } = require('../lib/i18n');
const { createMailer } = require('../services/mail');

test('both languages have the same keys', () => {
  assert.deepEqual(Object.keys(locales.ar).sort(), Object.keys(locales.en).sort());
  assert.equal(pickLang(undefined, 'a=1; lang=en'), 'en');
  assert.equal(pickLang('fr', ''), 'ar');
});
test('mailer counts successful sends only', async () => {
  const queries = [];
  const make = (ok) => createMailer({
    env: { BREVO_API_KEY: 'k', MAIL_FROM: 'a@b.dz' },
    query: async (q) => queries.push(q),
    fetchImpl: async () => ({ ok, status: ok ? 201 : 401, text: async () => 'unauthorized' }),
  });
  const msg = { to: 'x@y.dz', subject: 's', html: 'h', text: 't' };
  await make(true).send(msg);
  await assert.rejects(make(false).send(msg), /Brevo 401/);
  assert.equal(queries.length, 1);
});
