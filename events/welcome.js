const { esc, mention, fullName } = require('../core/utils');

module.exports = {
  config: { name: 'welcome', type: 'new_member' },
  async run(c) {
    for (const m of c.members) {
      // the bot itself was added to a group
      if (String(m.id) === String(c.app.botId)) {
        await c.send(`👋 Thanks for adding <b>${esc(c.config.bot.name)}</b>!\nMake me admin to use moderation tools. Type <code>${esc(c.prefix)}help</code> for commands.`).catch(() => {});
        continue;
      }
      if (m.is_bot || !c.thread.welcome) continue;
      let count = '';
      try { count = await c.api.getChatMemberCount(c.chatId); } catch { /* optional */ }
      const tpl = c.thread.welcomeText || '👋 Welcome {mention} to <b>{group}</b>!\nYou are member #{count}.';
      const text = esc(tpl)
        .replace(/&lt;b&gt;/g, '<b>').replace(/&lt;\/b&gt;/g, '</b>')
        .replace(/\{mention\}/g, mention(m))
        .replace(/\{name\}/g, esc(fullName(m)))
        .replace(/\{group\}/g, esc(c.chat.title || ''))
        .replace(/\{count\}/g, String(count));
      await c.send(text).catch((e) => c.log.warn('welcome failed:', e.message));
    }
  }
};
