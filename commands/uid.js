module.exports = {
  config: { name: 'uid', aliases: ['id', 'chatid'], description: 'Show user and chat IDs', category: 'info', cooldown: 2, guide: '{p}uid (reply to someone to see their ID)' },
  async run(c) {
    const r = c.msg.reply_to_message?.from;
    let t = `🆔 Your ID: <code>${c.userId}</code>\n💬 Chat ID: <code>${c.chatId}</code>`;
    if (r) t += `\n👤 Replied user ID: <code>${r.id}</code>`;
    return c.reply(t);
  }
};
