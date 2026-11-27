const { esc } = require('../core/utils');

/** /ai — works with any OpenAI-compatible API (OpenAI, OpenRouter, Groq, Gemini's OpenAI endpoint...). */
function chunk(text, size = 3800) {
  const out = [];
  for (let i = 0; i < text.length; i += size) out.push(text.slice(i, i + size));
  return out.length ? out : [''];
}

module.exports = {
  config: { name: 'ai', aliases: ['ask', 'gpt'], description: 'Chat with AI (reply to a message to use it as context)', category: 'ai', cooldown: 8, guide: '{p}ai <question>   |   {p}ai reset' },

  async run(c) {
    const cfg = c.config.ai || {};
    if (!cfg.apiKey) return c.reply('❌ AI is not configured. The owner must set <code>AI_API_KEY</code> (and optionally AI_BASE_URL, AI_MODEL).');

    const history = (c.app.aiHistory = c.app.aiHistory || new Map());
    const key = String(c.chatId);
    if ((c.args[0] || '').toLowerCase() === 'reset') { history.delete(key); return c.reply('🧹 AI conversation reset.'); }

    let q = c.args.join(' ').trim();
    const quoted = c.msg.reply_to_message?.text || c.msg.reply_to_message?.caption;
    if (quoted) q = q ? `${q}\n\n"""${quoted.slice(0, 2000)}"""` : quoted.slice(0, 2000);
    if (!q) return c.reply(`Usage: <code>${esc(c.prefix)}ai your question</code>`);
    q = q.slice(0, 4000);

    c.api.sendChatAction(c.chatId, 'typing').catch(() => {});
    const past = history.get(key) || [];
    const messages = [{ role: 'system', content: cfg.systemPrompt || 'You are a helpful assistant.' }, ...past, { role: 'user', content: q }];

    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 45000);
    let answer;
    try {
      const res = await fetch(`${String(cfg.baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '')}/chat/completions`, {
        method: 'POST', signal: ctl.signal,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.apiKey}` },
        body: JSON.stringify({ model: cfg.model || 'gpt-4o-mini', messages, max_tokens: cfg.maxTokens || 600 })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        c.log.warn(`AI API error ${res.status}: ${data?.error?.message || ''}`);
        if (res.status === 401 || res.status === 403) return c.reply('❌ The AI API key is invalid or has no access.');
        if (res.status === 429) return c.reply('⏳ The AI service is busy or out of quota. Try again later.');
        return c.reply(`❌ AI service error (${res.status}).`);
      }
      answer = data?.choices?.[0]?.message?.content?.trim();
      if (!answer) return c.reply('❌ The AI returned an empty answer.');
    } catch (e) {
      return c.reply(e.name === 'AbortError' ? '⏳ The AI took too long to answer.' : '❌ Could not reach the AI service.');
    } finally { clearTimeout(timer); }

    const keep = (cfg.maxHistory || 6) * 2;
    history.set(key, [...past, { role: 'user', content: q }, { role: 'assistant', content: answer }].slice(-keep));
    const parts = chunk(answer);
    for (let i = 0; i < parts.length; i++) await (i === 0 ? c.reply(esc(parts[i])) : c.send(esc(parts[i])));
  }
};
