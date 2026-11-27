const { esc } = require('../core/utils');

/** Safe expression evaluator (no eval): + - * / % ^ ( ), sqrt abs round floor ceil sin cos tan ln log, pi e */
function evaluate(src) {
  const tokens = src.toLowerCase().replace(/\*\*/g, '^').match(/\d+\.?\d*|\.\d+|[a-z]+|[-+*/%^(),]/g) || [];
  if (tokens.join('').length !== src.toLowerCase().replace(/\*\*/g, '^').replace(/\s+/g, '').length) throw new Error('Invalid characters');
  let i = 0;
  const peek = () => tokens[i];
  const next = () => tokens[i++];
  const FN = { sqrt: Math.sqrt, abs: Math.abs, round: Math.round, floor: Math.floor, ceil: Math.ceil, sin: Math.sin, cos: Math.cos, tan: Math.tan, ln: Math.log, log: Math.log10 };
  const CONST = { pi: Math.PI, e: Math.E };

  function expr() {
    let v = term();
    while (peek() === '+' || peek() === '-') v = next() === '+' ? v + term() : v - term();
    return v;
  }
  function term() {
    let v = unary();
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = next(); const r = unary();
      if (op === '*') v *= r; else if (op === '/') { if (r === 0) throw new Error('Division by zero'); v /= r; } else v %= r;
    }
    return v;
  }
  function power() {
    const b = atom();
    if (peek() === '^') { next(); return Math.pow(b, unary()); } // right-associative, allows 2^-1
    return b;
  }
  function unary() {
    if (peek() === '-') { next(); return -unary(); } // so -2^2 = -4
    if (peek() === '+') { next(); return unary(); }
    return power();
  }
  function atom() {
    const t = next();
    if (t === undefined) throw new Error('Unexpected end');
    if (/^[\d.]/.test(t)) { const n = Number(t); if (Number.isNaN(n)) throw new Error('Bad number'); return n; }
    if (t === '(') { const v = expr(); if (next() !== ')') throw new Error('Missing )'); return v; }
    if (t in CONST) return CONST[t];
    if (t in FN) { if (next() !== '(') throw new Error(`${t} needs (`); const v = expr(); if (next() !== ')') throw new Error('Missing )'); return FN[t](v); }
    throw new Error(`Unexpected "${t}"`);
  }
  const out = expr();
  if (i < tokens.length) throw new Error(`Unexpected "${tokens[i]}"`);
  if (!Number.isFinite(out)) throw new Error('Result is not a finite number');
  return out;
}

module.exports = {
  evaluate,
  config: { name: 'calc', aliases: ['math'], description: 'Calculator', category: 'tools', cooldown: 2, guide: '{p}calc 2+3*(4-1)   (also sqrt() ^ % pi e)' },
  async run(c) {
    const expr = c.args.join(' ');
    if (!expr || expr.length > 200) return c.reply('Usage: <code>' + esc(c.prefix) + 'calc 2+3*(4-1)</code>');
    try { return c.reply(`🧮 <code>${esc(expr)}</code> = <b>${Number(evaluate(expr).toPrecision(12))}</b>`); }
    catch (e) { return c.reply(`❌ ${esc(e.message)}`); }
  }
};
