const { mention, isOwner, ownerIds } = require('../core/utils');

module.exports = {
  config: { name: 'admin', description: 'Manage bot admins (owner only to add/remove)', category: 'admin', role: 2, cooldown: 2, guide: '{p}admin add|remove (reply | id) | list' },
  async run(c) {
    const sub = (c.args[0] || 'list').toLowerCase();
    if (sub === 'list') {
      const ids = ownerIds(c.app);
      return c.reply(`🛡️ <b>Bot admins</b>\n${ids.length ? ids.map((i) => `• <code>${i}</code>${isOwner(c.app, i) ? ' 👑' : ''}`).join('\n') : 'none'}`);
    }
    if (sub !== 'add' && sub !== 'remove') return c.reply('Usage: <code>admin add|remove (reply | id)</code> or <code>admin list</code>');
    if (!isOwner(c.app, c.userId)) return c.reply('👑 Only the owner can add or remove admins.');
    c.args = c.args.slice(1);
    const t = await c.target();
    if (!t) return c.reply('Reply to a user or give a numeric ID.');
    const id = String(t.user.id), list = c.db.data.admins;
    if (sub === 'add') {
      if (ownerIds(c.app).includes(id)) return c.reply('Already an admin.');
      list.push(id); c.db.save();
      return c.send(`✅ ${mention(t.user)} is now a bot admin.`);
    }
    if (isOwner(c.app, id)) return c.reply('❌ The owner cannot be removed.');
    const i = list.indexOf(id);
    if (i === -1) return c.reply('That user is not in the removable admin list (config.json admins must be edited by hand).');
    list.splice(i, 1); c.db.save();
    return c.send(`✅ ${mention(t.user)} is no longer a bot admin.`);
  }
};
