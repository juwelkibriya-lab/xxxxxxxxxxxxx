const { esc } = require('../core/utils');

module.exports = {
  config: { name: 'qr', description: 'Create a QR code from text', category: 'tools', cooldown: 5, guide: '{p}qr <text or link>' },
  async run(c) {
    const text = c.args.join(' ').trim();
    if (!text || text.length > 500) return c.reply(`Usage: <code>${esc(c.prefix)}qr https://example.com</code> (max 500 chars)`);
    const url = `https://api.qrserver.com/v1/create-qr-code/?size=500x500&margin=10&data=${encodeURIComponent(text)}`;
    try {
      await c.api.sendPhoto(c.chatId, url, { caption: '✅ QR code', reply_parameters: { message_id: c.msg.message_id, allow_sending_without_reply: true } });
    } catch { return c.reply('❌ Could not create the QR code right now.'); }
  }
};
