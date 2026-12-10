'use strict';
const PERMISSIONS = Object.freeze({
  super_admin: ['*'],
  editor: ['content'],
  wilaya_coordinator: ['requests', 'registrations'],
  blood_coordinator: ['blood'],
  member: [],
});
function can(user, area) {
  const list = (user && Object.hasOwn(PERMISSIONS, user.role) && PERMISSIONS[user.role]) || [];
  return list.includes('*') || list.includes(area);
}
// null: بلا تقييد. رقم: ولاية المنسق فقط. 0: لا يرى شيئا
function wilayaScope(user) {
  if (user?.role !== 'wilaya_coordinator') return null;
  return user.managed_wilaya || 0;
}
module.exports = { PERMISSIONS, can, wilayaScope };
