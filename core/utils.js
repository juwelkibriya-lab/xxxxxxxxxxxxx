const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const fullName = (u) => [u?.first_name, u?.last_name].filter(Boolean).join(' ') || u?.username || String(u?.id ?? 'User');
const mention = (u) => `<a href="tg://user?id=${u.id}">${esc(fullName(u))}</a>`;

function ownerIds(app) {
  const ids = [app.config.owner?.id, ...(app.config.admins || []), ...app.db.data.admins].map(String);
  return [...new Set(ids.filter((x) => x && x !== 'undefined' && x !== 'null' && !x.startsWith('YOUR_')))];
}
const isBotAdmin = (app, id) => ownerIds(app).includes(String(id));
const isOwner = (app, id) => String(app.config.owner?.id) === String(id);

/** Group admin lookup with a short cache so busy groups do not hammer the API. */
const adminCache = new Map();
async function memberStatus(tg, chatId, userId) {
  try { return (await tg.getChatMember(chatId, userId)).status; } catch { return null; }
}
async function isGroupAdmin(app, tg, chatId, userId) {
  if (isBotAdmin(app, userId)) return true;
  const key = `${chatId}:${userId}`;
  const hit = adminCache.get(key);
  if (hit && Date.now() - hit.t < 30000) return hit.v;
  const st = await memberStatus(tg, chatId, userId);
  const v = st === 'creator' || st === 'administrator';
  adminCache.set(key, { v, t: Date.now() });
  return v;
}
const clearAdminCache = () => adminCache.clear();

/** "10m" "2h" "1d" "30s" -> seconds (or null). */
function parseDuration(s) {
  const m = /^(\d+)\s*([smhd])$/i.exec(String(s || '').trim());
  if (!m) return null;
  return Number(m[1]) * { s: 1, m: 60, h: 3600, d: 86400 }[m[2].toLowerCase()];
}
function fmtDuration(sec) {
  const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60), s = Math.floor(sec % 60);
  return [d && `${d}d`, h && `${h}h`, m && `${m}m`, (s || !(d || h || m)) && `${s}s`].filter(Boolean).join(' ');
}

/** Human readable message for Telegram API failures. */
function apiError(e) {
  const d = (e?.response?.description || e?.message || '').toLowerCase();
  if (d.includes('not enough rights') || d.includes('administrator rights') || d.includes('chat_admin_required') || d.includes('need to be an administrator'))
    return '❌ I need admin rights with the required permission for this.';
  if (d.includes("can't remove chat owner") || d.includes('owner')) return '❌ I cannot do that to the group owner.';
  if (d.includes('user is an administrator')) return '❌ I cannot do that to an administrator.';
  if (d.includes('user not found') || d.includes('participant_id_invalid')) return '❌ User not found in this group.';
  if (d.includes('message to delete not found') || d.includes("can't be deleted")) return '❌ That message cannot be deleted.';
  return `❌ Failed: ${esc(e?.response?.description || e?.message || 'unknown error')}`;
}

module.exports = { esc, fullName, mention, ownerIds, isBotAdmin, isOwner, isGroupAdmin, memberStatus, clearAdminCache, parseDuration, fmtDuration, apiError };
