const { mention, esc, apiError } = require('../core/utils');

module.exports = {
  config: { name: 'warn', description: 'Warn a user (auto-kick at the limit)', category: 'moderation', role: 1, groupOnly: true, cooldown: 2, guide: '{p}warn (reply | id | @username) [reason]' },
  async run(c) {
    const t = await c.target();
    if (!t) return c.reply('Reply to a user or give an ID/@username.');
    const deny = await c.protect(t.user.id);
    if (deny) return c.reply(deny);
    const max = c.settings.maxWarns || 3;
    const id = String(t.user.id);
    const n = (c.thread.warns[id] = (c.thread.warns[id] || 0) + 1);
    const reason = t.rest.join(' ');
    c.db.save();
    if (n >= max) {
      try {
        await c.api.banChatMember(c.chatId, t.user.id);
        await c.api.unbanChatMember(c.chatId, t.user.id, { only_if_banned: true });
      } catch (e) { c.thread.warns[id] = max - 1; c.db.save(); return c.reply(apiError(e)); }
      delete c.thread.warns[id]; c.db.save();
      return c.send(`🚫 ${mention(t.user)} reached ${max}/${max} warnings and was kicked.`);
    }
    return c.send(`⚠️ ${mention(t.user)} warned (${n}/${max}).${reason ? `\nReason: ${esc(reason)}` : ''}`);
  }
};
