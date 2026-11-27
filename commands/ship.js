const crypto = require('crypto');
const { fullName, esc } = require('../core/utils');

module.exports = {
  config: { name: 'ship', description: 'Love calculator for two people (fun)', category: 'fun', cooldown: 4, guide: '{p}ship (reply to someone)  |  {p}ship name1 name2' },
  async run(c) {
    let a, b;
    const r = c.msg.reply_to_message?.from;
    if (r) { a = fullName(c.from); b = fullName(r); }
    else if (c.args.length >= 2) { a = c.args[0]; b = c.args.slice(1).join(' '); }
    else return c.reply('Reply to someone or write two names.');
    const key = [a, b].map((s) => s.toLowerCase()).sort().join('|');
    const pct = crypto.createHash('md5').update(key).digest()[0] % 101;
    const bar = '❤️'.repeat(Math.round(pct / 10)) + '🤍'.repeat(10 - Math.round(pct / 10));
    return c.reply(`💘 <b>${esc(a)}</b> + <b>${esc(b)}</b>\n${bar}\nMatch: <b>${pct}%</b>`);
  }
};
