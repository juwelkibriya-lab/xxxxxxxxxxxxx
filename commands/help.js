const { esc } = require('../core/utils');
const { findCommand } = require('../core/loader');

const PER_PAGE = 12;

function visible(app) {
  return [...app.commands.values()]
    .filter((x) => !x.config.hidden && x.config.name)
    .sort((a, b) => (a.config.category || 'general').localeCompare(b.config.category || 'general') || a.config.name.localeCompare(b.config.name));
}

function render(c, page) {
  const list = visible(c.app);
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  page = Math.min(Math.max(1, page), pages);
  const slice = list.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  let text = `📋 <b>${esc(c.config.bot.name)} — Commands</b> (${page}/${pages})\n\n`;
  for (const x of slice) text += `<code>${esc(c.prefix)}${esc(x.config.name)}</code> — ${esc(x.config.description || '')}\n`;
  text += `\nDetails: <code>${esc(c.prefix)}help &lt;command&gt;</code>`;
  const row = [];
  if (page > 1) row.push({ text: '◀️ Prev', callback_data: `help:page:${page - 1}` });
  row.push({ text: `${page}/${pages}`, callback_data: 'help:noop' });
  if (page < pages) row.push({ text: 'Next ▶️', callback_data: `help:page:${page + 1}` });
  return { text, extra: { reply_markup: { inline_keyboard: [row] } } };
}

module.exports = {
  config: { name: 'help', aliases: ['h', 'menu', 'commands'], description: 'Show all commands', category: 'system', cooldown: 2, guide: '{p}help [command]' },

  async run(c) {
    const q = (c.args[0] || '').toLowerCase().replace(/^[/!]/, '');
    if (q && !/^\d+$/.test(q)) {
      const cmd = findCommand(c.app, q);
      if (!cmd) return c.reply(`❌ Command "<code>${esc(q)}</code>" not found.`);
      const f = cmd.config;
      const roles = ['Everyone', 'Group admins', 'Bot owner/admins'];
      return c.reply(
        `📌 <b>${esc(c.prefix)}${esc(f.name)}</b>\n` +
        `${esc(f.description || '')}\n\n` +
        `Aliases: ${f.aliases?.length ? f.aliases.map(esc).join(', ') : 'none'}\n` +
        `Category: ${esc(f.category || 'general')}\n` +
        `Access: ${roles[f.role || 0]}${f.groupOnly ? ' (groups only)' : ''}\n` +
        `Cooldown: ${f.cooldown || 0}s\n` +
        `Usage: <code>${esc((f.guide || '{p}' + f.name).replace(/\{p\}/g, c.prefix))}</code>`
      );
    }
    const { text, extra } = render(c, parseInt(q, 10) || 1);
    return c.reply(text, extra);
  },

  async onCallback(c) {
    const [action, n] = c.parts;
    if (action !== 'page') return;
    const { text, extra } = render(c, parseInt(n, 10) || 1);
    try { await c.edit(text, extra); } catch (e) { if (!/not modified/i.test(e.message || '')) throw e; }
  }
};
