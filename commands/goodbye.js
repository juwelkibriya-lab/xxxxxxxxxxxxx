module.exports = {
  config: { name: 'goodbye', description: 'Goodbye message on/off', category: 'group', role: 1, groupOnly: true, cooldown: 2, guide: '{p}goodbye on|off' },
  async run(c) {
    const a = (c.args[0] || '').toLowerCase();
    if (a !== 'on' && a !== 'off') return c.reply(`🚪 Goodbye is <b>${c.thread.goodbye ? 'ON' : 'OFF'}</b>. Use <code>${c.prefix}goodbye on|off</code>`);
    c.thread.goodbye = a === 'on'; c.db.save();
    return c.reply(`🚪 Goodbye message: <b>${a.toUpperCase()}</b>`);
  }
};
