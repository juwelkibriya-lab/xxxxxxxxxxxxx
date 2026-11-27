/** Number guessing game — shows how onReply works: reply to the bot's message with a number. */
module.exports = {
  config: { name: 'guess', description: 'Guess the number (1-100) by replying', category: 'fun', cooldown: 5 },

  async run(c) {
    const sent = await c.reply('🔢 I picked a number between 1 and 100. <b>Reply to this message</b> with your guess! (7 tries)');
    c.waitReply(sent, 'guess', { secret: 1 + Math.floor(Math.random() * 100), left: 7 });
  },

  async onReply(c) {
    if (String(c.wait.userId) !== String(c.userId)) return; // only the player
    const n = parseInt(c.args[0], 10);
    if (Number.isNaN(n)) return c.reply('Send a number, e.g. <code>42</code>');
    const { secret } = c.wait.data;
    const left = c.wait.data.left - 1;
    c.done();
    if (n === secret) return c.reply(`🎉 Correct! The number was <b>${secret}</b>.`);
    if (left <= 0) return c.reply(`💀 Game over. The number was <b>${secret}</b>.`);
    const sent = await c.reply(`${n < secret ? '⬆️ Higher' : '⬇️ Lower'}! ${left} tries left. Reply to this message.`);
    c.waitReply(sent, 'guess', { secret, left });
  }
};
