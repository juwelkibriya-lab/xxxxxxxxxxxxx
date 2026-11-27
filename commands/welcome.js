const { esc } = require('../core/utils');

module.exports = {
  config: { name: 'welcome', description: 'Welcome message settings', category: 'group', role: 1, groupOnly: true, cooldown: 2, guide: '{p}welcome on|off|set <text>|reset   (vars: {mention} {name} {group} {count})' },
  async run(c) {
    const a = (c.args[0] || '').toLowerCase();
    if (a === 'on' || a === 'off') { c.thread.welcome = a === 'on'; c.db.save(); return c.reply(`👋 Welcome message: <b>${a.toUpperCase()}</b>`); }
    if (a === 'reset') { c.thread.welcomeText = ''; c.db.save(); return c.reply('✅ Welcome text reset to default.'); }
    if (a === 'set') {
      const m = /^\S+\s+\S+\s+([\s\S]+)$/.exec(c.text.trim());
      if (!m) return c.reply('Write the text after <code>set</code>. Variables: {mention} {name} {group} {count}');
      c.thread.welcomeText = m[1].trim().slice(0, 500); c.db.save();
      return c.reply('✅ Welcome text saved.');
    }
    return c.reply(`👋 Welcome is <b>${c.thread.welcome ? 'ON' : 'OFF'}</b>.\nText: ${c.thread.welcomeText ? esc(c.thread.welcomeText) : '<i>default</i>'}\n\n${esc(c.prefix)}welcome on|off|set &lt;text&gt;|reset`);
  }
};
