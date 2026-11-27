module.exports = {
  config: { name: 'antispam', description: 'Auto-mute users who flood the chat (on/off)', category: 'moderation', role: 1, groupOnly: true, cooldown: 2, guide: '{p}antispam on|off' },
  async run(c) {
    const a = (c.args[0] || '').toLowerCase();
    const cfg = { maxMessages: 6, perSeconds: 8, muteSeconds: 300, ...(c.settings.antiSpam || {}) };
    if (a !== 'on' && a !== 'off') return c.reply(`🤫 Anti-spam is <b>${c.thread.antispam ? 'ON' : 'OFF'}</b> (${cfg.maxMessages} msgs / ${cfg.perSeconds}s → mute ${cfg.muteSeconds}s).\nUse <code>${c.prefix}antispam on|off</code>`);
    c.thread.antispam = a === 'on'; c.db.save();
    return c.reply(`🤫 Anti-spam turned <b>${a.toUpperCase()}</b>. ${a === 'on' ? 'I need admin rights to mute users.' : ''}`);
  }
};
