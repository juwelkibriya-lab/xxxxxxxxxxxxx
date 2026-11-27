module.exports = {
  config: { name: 'dice', aliases: ['roll'], description: 'Roll a dice', category: 'fun', cooldown: 2, guide: '{p}dice [sides]' },
  async run(c) {
    const sides = Math.min(Math.max(parseInt(c.args[0], 10) || 6, 2), 1000);
    return c.reply(`🎲 d${sides}: <b>${1 + Math.floor(Math.random() * sides)}</b>`);
  }
};
