const { esc, fullName, ownerIds } = require('../core/utils');

module.exports = {
  config: { name: 'feedback', aliases: ['report'], description: 'Send feedback to the bot owner', category: 'system', cooldown: 60, guide: '{p}feedback <message>' },
  async run(c) {
    const text = c.args.join(' ').trim();
    if (!text) return c.reply(`Usage: <code>${esc(c.prefix)}feedback your message</code>`);
    const owner = String(c.config.owner?.id || '');
    if (!owner || owner.startsWith('YOUR_')) return c.reply('❌ The owner is not configured.');
    try {
      await c.api.sendMessage(owner, `📨 <b>Feedback</b>\nFrom: ${esc(fullName(c.from))} (<code>${c.userId}</code>)\nChat: ${esc(c.chat.title || 'private')} (<code>${c.chatId}</code>)\n\n${esc(text.slice(0, 1500))}`, { parse_mode: 'HTML' });
    } catch { return c.reply('❌ Could not deliver your message (the owner must start the bot first).'); }
    return c.reply('✅ Thanks! Your message was sent to the owner.');
  }
};
