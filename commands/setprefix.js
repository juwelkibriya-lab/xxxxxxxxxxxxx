const { esc } = require('../core/utils');

module.exports = {
  config: { name: 'setprefix', description: 'Change the prefix for this chat', category: 'group', role: 1, cooldown: 3, guide: '{p}setprefix <symbol> | reset' },
  async run(c) {
    const a = c.args[0];
    if (!a) return c.reply(`Current prefix: <code>${esc(c.prefix)}</code>\nUsage: <code>${esc(c.prefix)}setprefix !</code> or <code>reset</code>`);
    if (a.toLowerCase() === 'reset') { c.thread.prefix = ''; c.db.save(); return c.reply(`✅ Prefix reset to <code>${esc(c.config.bot.prefix)}</code>`); }
    if (a.length > 3 || /[\s<>&]/.test(a)) return c.reply('❌ Prefix must be 1–3 characters (no spaces, &lt; &gt; or &amp;).');
    c.thread.prefix = a; c.db.save();
    return c.reply(`✅ Prefix changed to <code>${esc(a)}</code>`);
  }
};
