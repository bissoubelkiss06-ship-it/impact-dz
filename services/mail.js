'use strict';
const API = 'https://api.brevo.com/v3';

function createMailer({ env = process.env, query, fetchImpl = fetch }) {
  const call = (url, options) => fetchImpl(API + url, {
    ...options,
    headers: { 'api-key': env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
    signal: AbortSignal.timeout(15000),
  });

  async function send({ to, subject, html, text }) {
    const res = await call('/smtp/email', {
      method: 'POST',
      body: JSON.stringify({
        sender: { email: env.MAIL_FROM, name: env.MAIL_FROM_NAME || 'Impact DZ' },
        to: [{ email: to }], subject, htmlContent: html, textContent: text,
      }),
    });
    if (!res.ok) {
      const detail = `Brevo ${res.status}: ${(await res.text()).slice(0, 300)}`;
      console.error('MAIL FAILED', detail);
      throw new Error(detail);
    }
    await query('INSERT INTO mail_usage (day, sent) VALUES (CURRENT_DATE, 1) ON CONFLICT (day) DO UPDATE SET sent = mail_usage.sent + 1');
    console.log('MAIL SENT');
  }

  // فحص المفتاح عند الإقلاع دون إرسال أي رسالة
  async function check() {
    if (!env.BREVO_API_KEY || !env.MAIL_FROM) return console.warn('MAIL: BREVO_API_KEY or MAIL_FROM is missing');
    try {
      const res = await call('/account', { method: 'GET' });
      if (res.ok) console.log('MAIL: Brevo key OK');
      else console.error(`MAIL: Brevo rejected the key (${res.status}): ${(await res.text()).slice(0, 300)}`);
    } catch (err) {
      console.error('MAIL: cannot reach Brevo:', err.message);
    }
  }
  return { send, check };
}
module.exports = { createMailer };
