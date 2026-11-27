const { mention } = require('../core/utils');

module.exports = {
  config: { name: 'warnings', aliases: ['warns'], description: 'Show warnings of a user', category: 'moderation', groupOnly: true, cooldown: 3, guide: '{p}warnings [reply | id | @username]' },
  async run(c) {
    const user = (await c.target())?.user || c.from;
    const n = c.thread.warns[String(user.id)] || 0;
    return c.reply(`⚠️ ${mention(user)} has ${n}/${c.settings.maxWarns || 3} warnings.`);
  }
};
