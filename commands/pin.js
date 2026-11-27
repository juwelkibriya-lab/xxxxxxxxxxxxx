const { apiError } = require('../core/utils');

module.exports = {
  config: { name: 'pin', description: 'Pin the replied message', category: 'moderation', role: 1, groupOnly: true, cooldown: 2, guide: '{p}pin (reply to a message)' },
  async run(c) {
    const r = c.msg.reply_to_message;
    if (!r) return c.reply('Reply to the message you want to pin.');
    try { await c.api.pinChatMessage(c.chatId, r.message_id, { disable_notification: true }); } catch (e) { return c.reply(apiError(e)); }
    return c.reply('📌 Pinned.');
  }
};
