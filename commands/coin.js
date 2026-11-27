module.exports = {
  config: { name: 'coin', aliases: ['flip'], description: 'Flip a coin', category: 'fun', cooldown: 2 },
  async run(c) { return c.reply(`🪙 <b>${Math.random() < 0.5 ? 'Heads' : 'Tails'}</b>`); }
};
