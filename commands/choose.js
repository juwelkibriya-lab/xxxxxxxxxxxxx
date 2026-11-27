const { esc } = require('../core/utils');

module.exports = {
  config: { name: 'choose', aliases: ['pick'], description: 'Pick one option', category: 'fun', cooldown: 2, guide: '{p}choose tea | coffee | juice' },
  async run(c) {
    const opts = c.args.join(' ').split(/\s*(?:\||,|\sor\s)\s*/i).map((s) => s.trim()).filter(Boolean);
    if (opts.length < 2) return c.reply(`Give at least 2 options: <code>${esc(c.prefix)}choose tea | coffee</code>`);
    return c.reply(`🤔 I choose: <b>${esc(opts[Math.floor(Math.random() * opts.length)])}</b>`);
  }
};
