const { esc } = require('../core/utils');

// Works without a prefix: type just "prefix" to see the current prefix.
module.exports = {
  config: { name: 'prefix', description: 'Show the current prefix', category: 'system', usePrefix: false, cooldown: 3 },
  async run(c) {
    return c.reply(`🔹 Current prefix: <code>${esc(c.prefix)}</code>\nTry <code>${esc(c.prefix)}help</code>`);
  }
};
