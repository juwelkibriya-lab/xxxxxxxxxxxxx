const { esc } = require('../core/utils');
const { loadAll } = require('../core/loader');
const { clearAdminCache } = require('../core/utils');

module.exports = {
  config: { name: 'reload', description: 'Reload all commands and events', category: 'admin', role: 2, cooldown: 5 },
  async run(c) {
    const r = loadAll(c.app);
    clearAdminCache();
    return c.reply(`🔄 Reloaded: ${r.commands} commands, ${r.events} events${r.errors.length ? `\n⚠️ ${r.errors.length} error(s): ${r.errors.map((e) => `${esc(e.file)}: ${esc(e.error)}`).join('; ')}` : ''}`);
  }
};
