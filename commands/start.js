const { esc } = require('../core/utils');

module.exports = {
  config: { name: 'start', aliases: ['s'], description: 'Welcome message', category: 'system', cooldown: 2 },
  async run(c) {
    const name = esc(c.config.bot.name || 'Bot');
    if (c.isGroup) return c.reply(`👋 <b>${name}</b> is ready here.\nType <code>${esc(c.prefix)}help</code> to see commands.`);
    const link = `https://t.me/${c.app.botUsername}?startgroup=true`;
    return c.reply(`👋 Hi <b>${esc(c.from.first_name)}</b>! I am <b>${name}</b>.\nAdd me to your group and make me admin for moderation tools.\n\nType <code>${esc(c.prefix)}help</code> for all commands.`, {
      reply_markup: { inline_keyboard: [[{ text: '➕ Add me to a group', url: link }]] }
    });
  }
};
