module.exports = {
  config: { name: 'slot', aliases: ['slots'], description: 'Slot machine', category: 'fun', cooldown: 4 },
  async run(c) {
    const sym = ['🍒', '🍋', '🍇', '🔔', '⭐', '7️⃣'];
    const r = [0, 0, 0].map(() => sym[Math.floor(Math.random() * sym.length)]);
    const win = r[0] === r[1] && r[1] === r[2];
    const two = !win && (r[0] === r[1] || r[1] === r[2] || r[0] === r[2]);
    return c.reply(`🎰 ${r.join(' | ')}\n${win ? '🎉 <b>JACKPOT!</b>' : two ? '😮 Two of a kind!' : '😅 Try again.'}`);
  }
};
