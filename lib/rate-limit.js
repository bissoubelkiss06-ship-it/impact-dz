'use strict';
const LIMITS = Object.freeze({
  login: { max: 8, windowMs: 15 * 60e3 },
  register: { max: 5, windowMs: 60 * 60e3 },
  code: { max: 10, windowMs: 15 * 60e3 },
  publicForm: { max: 5, windowMs: 10 * 60e3 },
});

function createLimiter({ max, windowMs, now = Date.now }) {
  const hits = new Map();
  return {
    hit(key) {
      const t = now();
      if (hits.size > 5000) for (const [k, v] of hits) if (v.reset <= t) hits.delete(k);
      let entry = hits.get(key);
      if (!entry || entry.reset <= t) hits.set(key, (entry = { count: 0, reset: t + windowMs }));
      entry.count += 1;
      return { allowed: entry.count <= max, retryAfter: Math.ceil((entry.reset - t) / 1000) };
    },
  };
}
module.exports = { LIMITS, createLimiter };
