const { mention } = require('../core/utils');

module.exports = {
  config: { name: 'botunban', description: 'Unban a user from the bot', category: 'admin', role: 2, cooldown: 2, guide: '{p}botunban (reply | id)' },
  async run(c) {
    const t = await c.target();
    if (!t) return c.reply('Reply to a user or give a numeric ID.');
    return c.reply(c.db.unban(t.user.id) ? `✅ ${mention(t.user)} can use the bot again.` : 'That user was not banned.');
  }
};
