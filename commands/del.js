const { apiError } = require('../core/utils');

module.exports = {
  config: { name: 'del', aliases: ['delete'], description: 'Delete the replied message', category: 'moderation', role: 1, groupOnly: true, cooldown: 1, guide: '{p}del (reply to a message)' },
  async run(c) {
    const r = c.msg.reply_to_message;
    if (!r) return c.reply('Reply to the message you want to delete.');
    try { await c.api.deleteMessage(c.chatId, r.message_id); } catch (e) { return c.reply(apiError(e)); }
    await c.api.deleteMessage(c.chatId, c.msg.message_id).catch(() => {});
  }
};
