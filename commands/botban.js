const { mention, esc } = require('../core/utils');

module.exports = {
  config: { name: 'botban', description: 'Ban a user from using the bot', category: 'admin', role: 2, cooldown: 2, guide: '{p}botban (reply | id) [reason]' },
  async run(c) {
    const t = await c.target();
    if (!t) return c.reply('Reply to a user or give a numeric ID.');
    if (c.isBotAdmin(t.user.id)) return c.reply('❌ You cannot ban a bot admin.');
    c.db.ban(t.user.id, t.rest.join(' '), c.userId);
    return c.reply(`⛔ ${mention(t.user)} is banned from the bot.${t.rest.length ? `\nReason: ${esc(t.rest.join(' '))}` : ''}`);
  }
};
