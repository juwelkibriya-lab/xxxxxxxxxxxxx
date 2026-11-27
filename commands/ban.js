const { mention, apiError } = require('../core/utils');

module.exports = {
  config: { name: 'ban', description: 'Ban a user from the group', category: 'moderation', role: 1, groupOnly: true, cooldown: 2, guide: '{p}ban (reply | id | @username)' },
  async run(c) {
    const t = await c.target();
    if (!t) return c.reply('Reply to a user or give an ID/@username.');
    const deny = await c.protect(t.user.id);
    if (deny) return c.reply(deny);
    try { await c.api.banChatMember(c.chatId, t.user.id); } catch (e) { return c.reply(apiError(e)); }
    return c.send(`🔨 ${mention(t.user)} was banned.`);
  }
};
