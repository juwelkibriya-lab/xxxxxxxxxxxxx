const { mention, apiError } = require('../core/utils');

module.exports = {
  config: { name: 'unban', description: 'Unban a user from the group', category: 'moderation', role: 1, groupOnly: true, cooldown: 2, guide: '{p}unban (reply | id | @username)' },
  async run(c) {
    const t = await c.target();
    if (!t) return c.reply('Reply to a user or give an ID/@username.');
    try { await c.api.unbanChatMember(c.chatId, t.user.id, { only_if_banned: true }); } catch (e) { return c.reply(apiError(e)); }
    return c.send(`✅ ${mention(t.user)} was unbanned.`);
  }
};
