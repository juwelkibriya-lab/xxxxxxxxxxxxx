const { fullName, esc } = require('../core/utils');

const E = { rock: '🪨', paper: '📄', scissors: '✂️' };
const BEATS = { rock: 'scissors', paper: 'rock', scissors: 'paper' };

module.exports = {
  config: { name: 'rps', description: 'Rock paper scissors vs the bot', category: 'fun', cooldown: 3 },
  async run(c) {
    return c.reply('Choose your move:', { reply_markup: { inline_keyboard: [Object.keys(E).map((k) => ({ text: `${E[k]} ${k}`, callback_data: `rps:${k}` }))] } });
  },
  async onCallback(c) {
    const mine = c.parts[0];
    if (!E[mine]) return;
    const bot = Object.keys(E)[Math.floor(Math.random() * 3)];
    const res = mine === bot ? '🤝 Draw!' : BEATS[mine] === bot ? '🎉 You win!' : '😎 I win!';
    try { await c.edit(`${esc(fullName(c.from))}: ${E[mine]} ${mine}\nBot: ${E[bot]} ${bot}\n\n<b>${res}</b>`); } catch { /* already edited */ }
  }
};
