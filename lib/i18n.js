'use strict';
const locales = { ar: require('../locales/ar.json'), en: require('../locales/en.json') };
const pickLang = (query, cookieHeader = '') => {
  if (query === 'ar' || query === 'en') return query;
  return /(?:^|;\s*)lang=en(?:;|$)/.test(cookieHeader) ? 'en' : 'ar';
};
const translator = (lang) => (key) => locales[lang][key] ?? key;
module.exports = { locales, pickLang, translator };
