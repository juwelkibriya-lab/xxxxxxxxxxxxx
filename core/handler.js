/**
 * Router: turns raw Telegram updates into command / onReply / onChat / event / callback calls.
 * Every handler gets one context object `c` (see makeCtx).
 */
const { findCommand } = require('./loader');
const U = require('./utils');

const GENERIC_ERROR = '❌ Something went wrong while running that command.';

module.exports = function createHandler(app) {
  const { config, db, log } = app;
  const settings = () => app.settings();
  app.stats = app.stats || { messages: 0, commands: 0, errors: 0 };
  app.spam = new Map();

  function makeCtx(tg, msg, extra = {}) {
    const chat = msg.chat;
    const from = msg.from;
    const isGroup = chat.type === 'group' || chat.type === 'supergroup';
    const topic = msg.is_topic_message && msg.message_thread_id ? { message_thread_id: msg.message_thread_id } : {};
    const base = { parse_mode: 'HTML', link_preview_options: { is_disabled: true }, ...topic };

    const c = {
      app, api: tg, db, config, log, msg, chat, from,
      settings: settings(),
      chatId: chat.id, userId: from.id, isGroup, isPrivate: chat.type === 'private',
      thread: db.thread(chat.id), user: db.user(from.id),
      text: msg.text || msg.caption || '', args: [],
      prefix: db.thread(chat.id).prefix || config.bot.prefix || '/',
      ...extra
    };
    c.send = (text, opts = {}) => tg.sendMessage(chat.id, text, { ...base, ...opts });
    c.reply = (text, opts = {}) =>
      tg.sendMessage(chat.id, text, { ...base, reply_parameters: { message_id: msg.message_id, allow_sending_without_reply: true }, ...opts });
    c.edit = (text, opts = {}) => tg.editMessageText(chat.id, msg.message_id, undefined, text, { ...base, ...opts });
    c.isBotAdmin = (id = from.id) => U.isBotAdmin(app, id);
    c.isGroupAdmin = (id = from.id) => U.isGroupAdmin(app, tg, chat.id, id);

    /** Resolve a target user from: reply > text mention > numeric id > @username(known to the bot). */
    c.target = async () => {
      const r = msg.reply_to_message;
      if (r?.from) return { user: r.from, rest: c.args };
      for (const e of msg.entities || []) if (e.type === 'text_mention' && e.user) return { user: e.user, rest: c.args.slice(1) };
      const a = c.args[0];
      if (a && /^\d+$/.test(a)) {
        let user = { id: Number(a), first_name: a };
        try { user = (await tg.getChatMember(chat.id, a)).user || user; } catch { /* keep fallback */ }
        return { user, rest: c.args.slice(1) };
      }
      if (a && /^@\w{3,}$/.test(a)) {
        const k = db.findUserByUsername(a);
        if (k) return { user: { id: k.id, first_name: k.name || a, username: k.username }, rest: c.args.slice(1) };
      }
      return null;
    };

    /** Returns an error string when this user must not be punished, otherwise null. */
    c.protect = async (id) => {
      if (String(id) === String(app.botId)) return '❌ I will not do that to myself.';
      if (U.isBotAdmin(app, id)) return '❌ That user is a bot admin.';
      const st = await U.memberStatus(tg, chat.id, id);
      if (st === 'creator' || st === 'administrator') return '❌ That user is a group admin.';
      return null;
    };

    /** Ask for a reply to a bot message: the user's reply is routed to command.onReply. */
    c.waitReply = (sent, command, data = {}, ttlMs = 10 * 60 * 1000) => {
      if (sent?.message_id) app.replies.set(`${chat.id}:${sent.message_id}`, { command, data, userId: from.id, expires: Date.now() + ttlMs });
    };
    return c;
  }

  async function runSafely(label, c, fn) {
    try {
      await fn();
    } catch (e) {
      app.stats.errors++;
      log.error(`${label} failed:`, e.stack || e.message);
      await c.reply(GENERIC_ERROR).catch(() => {});
    }
  }

  async function track(tg, msg) {
    const from = msg.from;
    const u = db.user(from.id);
    const before = Math.floor((u.exp || 0) / 100) + 1;
    u.name = U.fullName(from);
    u.username = from.username || '';
    u.msgs = (u.msgs || 0) + 1;
    u.exp = (u.exp || 0) + (settings().expPerMessage || 0);
    const t = db.thread(msg.chat.id);
    t.title = msg.chat.title || U.fullName(msg.chat);
    t.type = msg.chat.type;
    db.save();
    const after = Math.floor(u.exp / 100) + 1;
    if (settings().levelUpNotice && after > before && (msg.chat.type === 'group' || msg.chat.type === 'supergroup')) {
      tg.sendMessage(msg.chat.id, `🎉 ${U.mention(from)} reached <b>level ${after}</b>!`, { parse_mode: 'HTML' }).catch(() => {});
    }
  }

  /** Anti-spam: too many messages in a short time from a non-admin -> temporary mute. */
  async function antiSpam(c) {
    if (!c.isGroup || !c.thread.antispam || c.isBotAdmin()) return false;
    const cfg = { maxMessages: 6, perSeconds: 8, muteSeconds: 300, ...(settings().antiSpam || {}) };
    const key = `${c.chatId}:${c.userId}`;
    const now = Date.now();
    const list = (app.spam.get(key) || []).filter((t) => now - t < cfg.perSeconds * 1000);
    list.push(now);
    app.spam.set(key, list);
    if (list.length < cfg.maxMessages) return false;
    app.spam.delete(key);
    if (await c.isGroupAdmin()) return false;
    const until = Math.floor(now / 1000) + Math.max(60, cfg.muteSeconds);
    const permissions = { can_send_messages: false, can_send_audios: false, can_send_documents: false, can_send_photos: false, can_send_videos: false, can_send_video_notes: false, can_send_voice_notes: false, can_send_polls: false, can_send_other_messages: false, can_add_web_page_previews: false };
    try {
      await c.api.restrictChatMember(c.chatId, c.userId, { permissions, until_date: until });
      await c.send(`🤫 ${U.mention(c.from)} was muted for ${U.fmtDuration(Math.max(60, cfg.muteSeconds))} (spam).`).catch(() => {});
    } catch (e) { log.warn(`antispam: cannot mute in ${c.chatId}: ${e.message}`); }
    return true;
  }

  async function emit(type, tg, msg, extra) {
    const disabled = settings().disabledEvents || [];
    for (const ev of app.events.values()) {
      if (ev.config.type !== type || disabled.includes(ev.config.name)) continue;
      const c = makeCtx(tg, msg, extra);
      await runSafely(`Event ${ev.config.name}`, c, () => ev.run(c));
    }
  }

  async function onMessage(tg, msg) {
    if (!msg || !msg.from || !msg.chat) return;

    // service messages (join / leave)
    if (msg.new_chat_members) {
      const t = db.thread(msg.chat.id); t.title = msg.chat.title || ''; t.type = msg.chat.type; db.save();
      return emit('new_member', tg, msg, { members: msg.new_chat_members });
    }
    if (msg.left_chat_member) return emit('left_member', tg, msg, { member: msg.left_chat_member });

    if (msg.from.is_bot) return;
    if (settings().ignoreOldMessages && msg.date && msg.date < app.startedAt - 10) return;
    if (msg.chat.type === 'private' && settings().allowPrivate === false && !U.isBotAdmin(app, msg.from.id)) return;

    app.stats.messages++;
    await track(tg, msg);
    const c = makeCtx(tg, msg);
    const text = c.text.trim();

    // bot-level ban (admins can never be banned)
    if (db.isBanned(c.userId) && !c.isBotAdmin()) {
      if (/^[/!]/.test(text) || text.startsWith(c.prefix)) await c.reply('⛔ You are banned from using this bot.').catch(() => {});
      return;
    }

    if (await antiSpam(c)) return;

    // replies to a message that is waiting for an answer
    const rt = msg.reply_to_message;
    if (rt) {
      const key = `${c.chatId}:${rt.message_id}`;
      const waiting = app.replies.get(key);
      if (waiting && waiting.expires > Date.now()) {
        const cmd = findCommand(app, waiting.command);
        if (cmd?.onReply) {
          c.args = text.split(/\s+/).filter(Boolean);
          return runSafely(`onReply ${waiting.command}`, c, () => cmd.onReply({ ...c, wait: waiting, done: () => app.replies.delete(key) }));
        }
      }
    }

    // parse a command
    let name = '', viaPrefix = false;
    const used = [c.prefix, '/'].find((p) => p && text.startsWith(p) && text.length > p.length);
    if (used) {
      const parts = text.slice(used.length).trim().split(/\s+/);
      let first = parts.shift() || '';
      if (first.includes('@')) {
        const [n, who] = first.split('@');
        if (who.toLowerCase() !== String(app.botUsername || '').toLowerCase()) return; // meant for another bot
        first = n;
      }
      name = first.toLowerCase(); c.args = parts; viaPrefix = true;
    } else if (text) {
      const parts = text.split(/\s+/);
      name = (parts.shift() || '').toLowerCase(); c.args = parts;
    }

    const cmd = name ? findCommand(app, name) : null;
    if (cmd && typeof cmd.run === 'function' && (viaPrefix || cmd.config.usePrefix === false)) {
      const cfg = cmd.config;
      if ((settings().disabledCommands || []).includes(cfg.name)) return;
      if (settings().adminOnly && !c.isBotAdmin()) return;
      if (settings().maintenance && !c.isBotAdmin()) return c.reply('🛠️ The bot is under maintenance. Please try again later.');
      if (cfg.groupOnly && !c.isGroup) return c.reply('❌ This command only works in groups.');

      const role = cfg.role || 0;
      if (role >= 2 && !c.isBotAdmin()) return c.reply('🔐 Only the bot owner/admins can use this command.');
      if (role === 1 && !(await c.isGroupAdmin())) return c.reply('🛡️ Only group admins can use this command.');

      if (cfg.cooldown && !c.isBotAdmin()) {
        const key = `${c.userId}:${cfg.name}`;
        const left = (app.cooldowns.get(key) || 0) - Date.now();
        if (left > 0) return c.reply(`⏳ Please wait ${Math.ceil(left / 1000)}s.`);
        app.cooldowns.set(key, Date.now() + cfg.cooldown * 1000);
      }
      app.stats.commands++;
      if (settings().logCommands) log.info(`CMD ${cfg.name} by ${c.userId} in ${c.chatId}`);
      return runSafely(`Command ${cfg.name}`, c, () => cmd.run(c));
    }

    // not a command: let onChat handlers look at the message
    for (const other of app.commands.values()) {
      if (typeof other.onChat !== 'function') continue;
      c.args = text.split(/\s+/).filter(Boolean);
      await runSafely(`onChat ${other.config.name}`, c, () => other.onChat(c));
    }
  }

  async function onCallback(tg, q) {
    if (!q || !q.from || !q.message) return;
    const answer = (text, alert = false) => tg.answerCbQuery(q.id, text, { show_alert: alert }).catch(() => {});
    if (db.isBanned(q.from.id) && !U.isBotAdmin(app, q.from.id)) return answer('⛔ You are banned.', true);
    if (settings().maintenance && !U.isBotAdmin(app, q.from.id)) return answer('🛠️ Under maintenance.', true);

    const data = String(q.data || '');
    const [name, ...parts] = data.split(':');
    const cmd = findCommand(app, name);
    if (!cmd?.onCallback) return answer();
    if ((settings().disabledCommands || []).includes(cmd.config.name)) return answer('Command disabled.', true);

    const c = makeCtx(tg, { ...q.message, from: q.from }, { q, data, parts, answer });
    await runSafely(`onCallback ${name}`, c, () => cmd.onCallback(c));
    await answer(); // harmless if the command already answered
  }

  function sweep() {
    const now = Date.now();
    for (const [k, v] of app.replies) if (v.expires <= now) app.replies.delete(k);
    for (const [k, v] of app.cooldowns) if (v <= now) app.cooldowns.delete(k);
    for (const [k, v] of app.spam) if (!v.length || now - v[v.length - 1] > 60000) app.spam.delete(k);
    if (app.games) for (const [k, v] of app.games) if (v.expires <= now) app.games.delete(k);
  }

  return { onMessage, onCallback, sweep, makeCtx };
};
