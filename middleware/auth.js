'use strict';
const { can } = require('../lib/roles');
const requireArea = (area) => (req, res, next) => (can(res.locals.user, area) ? next() : next(Object.assign(new Error('forbidden'), { status: 403 })));
module.exports = { requireArea };
