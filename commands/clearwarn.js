const { mention } = require('../core/utils');

module.exports = {
  config: { name: 'clearwarn', aliases: ['resetwarn'], description: 'Clear warnings of a user', category: 'moderation', role: 1, groupOnly: true, cooldown: 2, guide: '{p}clearwarn (reply | id | @username)' },
  async run(c) {
    const t = await c.target();
    if (!t) return c.reply('Reply to a user or give an ID/@username.');
    delete c.thread.warns[String(t.user.id)]; c.db.save();
    return c.send(`✅ Warnings cleared for ${mention(t.user)}.`);
  }
};
