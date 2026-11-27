const { esc } = require('../core/utils');

module.exports = {
  config: { name: 'broadcast', aliases: ['bc'], description: 'Send a message to all known groups', category: 'admin', role: 2, cooldown: 30, guide: '{p}broadcast <text>' },
  async run(c) {
    const m = /^\S+\s+([\s\S]+)$/.exec(c.text.trim());
    if (!m) return c.reply('Usage: <code>broadcast your message</code>');
    const groups = c.db.groups();
    if (!groups.length) return c.reply('No groups known yet.');
    let ok = 0, fail = 0;
    for (const g of groups) {
      try { await c.api.sendMessage(g.id, `📢 ${esc(m[1])}`, { parse_mode: 'HTML' }); ok++; } catch { fail++; }
      await new Promise((r) => setTimeout(r, 60));
    }
    return c.reply(`📢 Broadcast done: ${ok} sent, ${fail} failed.`);
  }
};
