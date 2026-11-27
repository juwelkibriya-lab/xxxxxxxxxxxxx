module.exports = {
  config: { name: 'purge', description: 'Delete all messages from the replied one up to now (max 100)', category: 'moderation', role: 1, groupOnly: true, cooldown: 10, guide: '{p}purge (reply to the first message to delete)' },
  async run(c) {
    const r = c.msg.reply_to_message;
    if (!r) return c.reply('Reply to the first message you want to delete.');
    const from = r.message_id, to = c.msg.message_id;
    if (to - from > 100) return c.reply('❌ Too many messages (max 100 at once).');
    let ok = 0;
    for (let id = from; id <= to; id++) { try { await c.api.deleteMessage(c.chatId, id); ok++; } catch { /* old / already deleted */ } }
    if (!ok) return c.reply('❌ I could not delete anything. I need the "Delete messages" right (messages older than 48h cannot be deleted).');
    const note = await c.send(`🧹 Deleted ${ok} messages.`).catch(() => null);
    if (note) { const t = setTimeout(() => c.api.deleteMessage(c.chatId, note.message_id).catch(() => {}), 4000); t.unref?.(); }
  }
};
