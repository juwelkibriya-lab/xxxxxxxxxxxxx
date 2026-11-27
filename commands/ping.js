const { fmtDuration } = require('../core/utils');

module.exports = {
  config: { name: 'ping', aliases: ['uptime'], description: 'Latency and uptime', category: 'system', cooldown: 3 },
  async run(c) {
    const t0 = Date.now();
    const sent = await c.reply('🏓 Pinging...');
    const ms = Date.now() - t0;
    const mem = (process.memoryUsage().rss / 1048576).toFixed(0);
    await c.api.editMessageText(c.chatId, sent.message_id, undefined,
      `🏓 <b>Pong!</b>\n⚡ Latency: ${ms} ms\n⏱️ Uptime: ${fmtDuration(process.uptime())}\n💾 RAM: ${mem} MB\n📦 Commands: ${c.app.commands.size}`,
      { parse_mode: 'HTML' });
  }
};
