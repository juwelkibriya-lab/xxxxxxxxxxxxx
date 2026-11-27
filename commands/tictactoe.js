/** Tic-tac-toe vs the bot (you are ❌). Buttons are inline keyboard callbacks. State is kept per message. */
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const winner = (b) => { for (const [x, y, z] of LINES) if (b[x] && b[x] === b[y] && b[y] === b[z]) return b[x]; return b.every(Boolean) ? 'draw' : null; };

function minimax(b, turn) {
  const w = winner(b);
  if (w === 'O') return 1; if (w === 'X') return -1; if (w === 'draw') return 0;
  let best = turn === 'O' ? -2 : 2;
  for (let i = 0; i < 9; i++) {
    if (b[i]) continue;
    b[i] = turn;
    const s = minimax(b, turn === 'O' ? 'X' : 'O');
    b[i] = '';
    best = turn === 'O' ? Math.max(best, s) : Math.min(best, s);
  }
  return best;
}
function botMove(b) {
  const free = b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  if (Math.random() < 0.2) return free[Math.floor(Math.random() * free.length)]; // sometimes a human-like mistake
  let best = -2, move = free[0];
  for (const i of free) { b[i] = 'O'; const s = minimax(b, 'X'); b[i] = ''; if (s > best) { best = s; move = i; } }
  return move;
}
const SYM = { X: '❌', O: '⭕', '': '⬜' };
const keyboard = (b, over) => ({ inline_keyboard: [0, 1, 2].map((r) => [0, 1, 2].map((cc) => ({ text: SYM[b[r * 3 + cc]], callback_data: over ? 'tictactoe:x' : `tictactoe:${r * 3 + cc}` }))) });

module.exports = {
  config: { name: 'tictactoe', aliases: ['ttt', 'xo'], description: 'Tic-tac-toe vs the bot', category: 'fun', cooldown: 5 },

  async run(c) {
    const board = Array(9).fill('');
    const sent = await c.reply('❌ Your turn! You are ❌', { reply_markup: keyboard(board) });
    c.app.games.set(`ttt:${c.chatId}:${sent.message_id}`, { board, userId: c.userId, expires: Date.now() + 3600000 });
  },

  async onCallback(c) {
    const g = c.app.games.get(`ttt:${c.chatId}:${c.msg.message_id}`);
    if (!g) return c.answer('This game has expired. Start a new one.', true);
    if (String(g.userId) !== String(c.userId)) return c.answer('This is not your game.', true);
    const i = Number(c.parts[0]);
    if (!Number.isInteger(i) || i < 0 || i > 8 || g.board[i]) return c.answer('Pick an empty square.');
    g.board[i] = 'X';
    let w = winner(g.board);
    if (!w) { g.board[botMove(g.board)] = 'O'; w = winner(g.board); }
    if (w) {
      c.app.games.delete(`ttt:${c.chatId}:${c.msg.message_id}`);
      return c.edit(w === 'draw' ? '🤝 Draw!' : w === 'X' ? '🎉 You win!' : '😎 I win!', { reply_markup: keyboard(g.board, true) });
    }
    return c.edit('❌ Your turn!', { reply_markup: keyboard(g.board) });
  }
};
