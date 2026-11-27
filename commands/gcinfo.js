const { esc, fullName } = require('../core/utils');

module.exports = {
  config: { name: 'gcinfo', aliases: ['groupinfo'], description: 'Group information', category: 'info', groupOnly: true, cooldown: 5 },
  async run(c) {
    const [chat, count, admins] = await Promise.all([
      c.api.getChat(c.chatId),
      c.api.getChatMemberCount(c.chatId).catch(() => '?'),
      c.api.getChatAdministrators(c.chatId).catch(() => [])
    ]);
    const list = admins.filter((a) => !a.user.is_bot).slice(0, 15).map((a) => `• ${esc(fullName(a.user))}${a.status === 'creator' ? ' 👑' : ''}`).join('\n') || '—';
    return c.reply(
      `👥 <b>${esc(chat.title)}</b>\n🆔 <code>${chat.id}</code>\n📂 Type: ${chat.type}\n` +
      `👤 Members: ${count}\n🛡️ Admins:\n${list}\n\n` +
      `🔗 Anti-link: ${c.thread.antilink ? 'ON' : 'OFF'}\n👋 Welcome: ${c.thread.welcome ? 'ON' : 'OFF'}\n🚪 Goodbye: ${c.thread.goodbye ? 'ON' : 'OFF'}`
    );
  }
};
