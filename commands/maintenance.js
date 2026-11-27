module.exports = {
  config: { name: 'maintenance', aliases: ['mt'], description: 'Maintenance mode on/off (only admins can use the bot)', category: 'admin', role: 2, cooldown: 2, guide: '{p}maintenance on|off' },
  async run(c) {
    const a = (c.args[0] || '').toLowerCase();
    if (a !== 'on' && a !== 'off') return c.reply(`🛠️ Maintenance is <b>${c.settings.maintenance ? 'ON' : 'OFF'}</b>. Use <code>${c.prefix}maintenance on|off</code>`);
    c.app.setSetting('maintenance', a === 'on');
    return c.reply(`🛠️ Maintenance mode: <b>${a.toUpperCase()}</b>`);
  }
};
