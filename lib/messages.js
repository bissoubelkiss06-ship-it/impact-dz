'use strict';
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
const oneLine = (s) => String(s ?? '').replace(/[\r\n]+/g, ' ').trim();

function layout(lang, subject, paragraphs, code) {
  const dir = lang === 'en' ? 'ltr' : 'rtl';
  const body = paragraphs.map((p) => `<p style="white-space:pre-line">${escapeHtml(p)}</p>`).join('');
  const box = code ? `<p dir="ltr" style="font-size:32px;letter-spacing:8px;font-weight:700;color:#0B2E36">${code}</p>` : '';
  return {
    subject: oneLine(subject),
    html: `<!doctype html><html lang="${lang}" dir="${dir}"><body style="font-family:Tahoma,Arial,sans-serif;line-height:1.8">${body}${box}<p style="color:#555">Impact DZ</p></body></html>`,
    text: [...paragraphs, code, 'Impact DZ'].filter(Boolean).join('\n\n'),
  };
}

function codeEmail({ lang = 'ar', name, code, purpose }) {
  const reset = purpose === 'reset';
  if (lang === 'en') {
    return layout('en', reset ? 'Reset your password' : 'Confirm your email', [
      `Hello ${name},`,
      reset ? 'Enter this code to set a new password.' : 'Enter this code to finish creating your account.',
      'It works for 10 minutes. If you did not ask for it, ignore this message.',
    ], code);
  }
  return layout('ar', reset ? 'رمز تغيير كلمة المرور' : 'رمز تأكيد بريدك', [
    `مرحبا ${name}،`,
    reset ? 'أدخل هذا الرمز لتعيين كلمة مرور جديدة.' : 'أدخل هذا الرمز لإتمام إنشاء حسابك.',
    'صلاحيته 10 دقائق. إن لم تطلبه فتجاهل الرسالة.',
  ], code);
}

const alertEmail = ({ title, message, place }) => layout('ar', `تنبيه استجابة: ${title}`, [
  `المكان: ${place}`,
  message,
  'وصلتك هذه الرسالة لأنك أتممت التكوين ووافقت على التنبيهات. لا تتنقل دون تنسيق، وفي الخطر اتصل بمصالح الطوارئ الرسمية.',
]);

const replyEmail = ({ name, subject, reply }) => layout('ar', `رد على استشارتك: ${subject}`, [`مرحبا ${name}،`, reply]);

// يُترك احتياط يومي لرموز التأكيد حتى لا يستهلك التنبيه الحصة كلها
const alertBatchSize = (dailyLimit, sentToday, reserve = 60) => Math.max(0, dailyLimit - sentToday - reserve);

module.exports = { escapeHtml, codeEmail, alertEmail, replyEmail, alertBatchSize };
