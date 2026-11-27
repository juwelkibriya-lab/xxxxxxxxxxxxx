const { fmtDuration } = require('../core/utils');

module.exports = {
  config: { name: 'stats', description: 'Bot statistics', category: 'info', cooldown: 5 },
  async run(c) {
    const s = c.app.stats;
    return c.reply(
      `📊 <b>${c.config.bot.name}</b>\n` +
      `👤 Users: ${Object.keys(c.db.data.users).length}\n👥 Groups: ${c.db.groups().length}\n` +
      `✉️ Messages seen: ${s.messages}\n⚙️ Commands run: ${s.commands}\n⚠️ Errors: ${s.errors}\n` +
      `⏱️ Uptime: ${fmtDuration(process.uptime())}\n🗄️ Database: ${c.db.type}`
    );
  }
};
