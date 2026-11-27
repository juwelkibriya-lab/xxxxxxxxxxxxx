const { fullName, esc } = require('../core/utils');

const BANK = [
  ['What is the capital of Japan?', ['Seoul', 'Tokyo', 'Beijing', 'Bangkok'], 1],
  ['How many continents are there?', ['5', '6', '7', '8'], 2],
  ['Which planet is known as the Red Planet?', ['Venus', 'Mars', 'Jupiter', 'Mercury'], 1],
  ['What is the largest ocean on Earth?', ['Atlantic', 'Indian', 'Arctic', 'Pacific'], 3],
  ['What is H2O commonly known as?', ['Salt', 'Water', 'Hydrogen', 'Oxygen'], 1],
  ['Who wrote "Romeo and Juliet"?', ['Dickens', 'Shakespeare', 'Tolstoy', 'Austen'], 1],
  ['How many days are in a leap year?', ['364', '365', '366', '367'], 2],
  ['What is the largest mammal?', ['Elephant', 'Blue whale', 'Giraffe', 'Hippo'], 1],
  ['Which gas do plants absorb from the air?', ['Oxygen', 'Nitrogen', 'Carbon dioxide', 'Helium'], 2],
  ['How many sides does a hexagon have?', ['5', '6', '7', '8'], 1],
  ['What is the capital of Bangladesh?', ['Chittagong', 'Dhaka', 'Sylhet', 'Khulna'], 1],
  ['Which is the longest river in the world (commonly cited)?', ['Nile', 'Amazon', 'Yangtze', 'Mississippi'], 0],
  ['What is the hardest natural substance?', ['Gold', 'Iron', 'Diamond', 'Quartz'], 2],
  ['How many minutes are in 2 hours?', ['60', '90', '120', '150'], 2],
  ['Which planet has the most prominent rings?', ['Saturn', 'Mars', 'Earth', 'Venus'], 0]
];

module.exports = {
  config: { name: 'trivia', aliases: ['quiz'], description: 'Random quiz question', category: 'fun', cooldown: 5 },

  async run(c) {
    const qi = Math.floor(Math.random() * BANK.length);
    const [q, opts] = BANK[qi];
    const rows = opts.map((o, i) => [{ text: `${'ABCD'[i]}. ${o}`, callback_data: `trivia:${qi}:${i}` }]);
    return c.reply(`🧠 <b>${esc(q)}</b>`, { reply_markup: { inline_keyboard: rows } });
  },

  async onCallback(c) {
    const qi = Number(c.parts[0]); const pick = Number(c.parts[1]);
    const item = BANK[qi];
    if (!item || !Number.isInteger(pick) || pick < 0 || pick > 3) return;
    const key = `trivia:${c.chatId}:${c.msg.message_id}`;
    if (c.app.games.has(key)) return c.answer('Already answered!');
    c.app.games.set(key, { expires: Date.now() + 3600000 });
    const [q, opts, right] = item;
    const ok = pick === right;
    try {
      await c.edit(`🧠 <b>${esc(q)}</b>\n\n${ok ? '✅' : '❌'} ${esc(fullName(c.from))} chose <b>${esc(opts[pick])}</b>${ok ? ' — correct!' : `\nCorrect answer: <b>${esc(opts[right])}</b>`}`);
    } catch { /* already edited */ }
  }
};
