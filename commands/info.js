const { esc, fullName, mention } = require('../core/utils');

module.exports = {
  config: { name: 'info', aliases: ['me', 'profile'], description: 'Profile info and stats', category: 'info', cooldown: 3, guide: '{p}info [reply | id | @username]' },
  async run(c) {
    const t = (await c.target())?.user || c.from;
    const rec = c.db.data.users[String(t.id)] || {};
    const level = Math.floor((rec.exp || 0) / 100) + 1;
    const rank = Object.values(c.db.data.users).filter((u) => (u.msgs || 0) > (rec.msgs || 0)).length + 1;
    let status = '';
    if (c.isGroup) {
      try { status = `\n👥 Group status: ${(await c.api.getChatMember(c.chatId, t.id)).status}`; } catch { /* not a member */ }
    }
    return c.reply(
      `👤 <b>${mention(t)}</b>\n` +
      `🆔 ID: <code>${t.id}</code>\n` +
      `🔗 Username: ${t.username ? '@' + esc(t.username) : 'none'}\n` +
      `✉️ Messages seen: ${rec.msgs || 0}\n` +
      `⭐ EXP: ${rec.exp || 0} (Level ${level})\n` +
      `🏆 Rank: #${rank}` + status +
      `${c.db.isBanned(t.id) ? '\n⛔ Banned from bot' : ''}`
    );
  }
};
