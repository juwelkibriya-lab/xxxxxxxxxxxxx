const { esc } = require('../core/utils');

module.exports = {
  config: { name: 'rank', aliases: ['top', 'leaderboard'], description: 'Top 10 most active users', category: 'info', cooldown: 10 },
  async run(c) {
    const top = Object.entries(c.db.data.users).sort((a, b) => (b[1].exp || 0) - (a[1].exp || 0)).slice(0, 10);
    if (!top.length) return c.reply('No data yet.');
    const medals = ['🥇', '🥈', '🥉'];
    return c.reply('🏆 <b>Top users</b>\n\n' + top.map(([id, u], i) => `${medals[i] || `${i + 1}.`} ${esc(u.name || id)} — Lv ${Math.floor((u.exp || 0) / 100) + 1} (${u.exp || 0} EXP)`).join('\n'));
  }
};
