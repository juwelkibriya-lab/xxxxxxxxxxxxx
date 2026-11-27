const { esc } = require('../core/utils');

module.exports = {
  config: { name: 'time', aliases: ['date', 'clock'], description: 'Current time in a timezone', category: 'tools', cooldown: 2, guide: '{p}time [Asia/Dhaka | Europe/London | America/New_York]' },
  async run(c) {
    const zone = c.args[0] || c.config.bot.timezone || 'UTC';
    try {
      const f = new Intl.DateTimeFormat('en-GB', { timeZone: zone, dateStyle: 'full', timeStyle: 'medium' });
      return c.reply(`🕒 <b>${esc(zone)}</b>\n${esc(f.format(new Date()))}`);
    } catch {
      return c.reply('❌ Unknown timezone. Use names like <code>Asia/Dhaka</code> or <code>Europe/London</code>.');
    }
  }
};
