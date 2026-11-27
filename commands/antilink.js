const { mention } = require('../core/utils');

const LINK = /(https?:\/\/|www\.|t\.me\/|telegram\.me\/)/i;
let warnedNoRights = false;

module.exports = {
  config: { name: 'antilink', description: 'Delete links from non-admins (on/off)', category: 'moderation', role: 1, groupOnly: true, cooldown: 2, guide: '{p}antilink on|off' },

  async run(c) {
    const a = (c.args[0] || '').toLowerCase();
    if (a !== 'on' && a !== 'off') return c.reply(`Anti-link is <b>${c.thread.antilink ? 'ON' : 'OFF'}</b>.\nUse <code>${c.prefix}antilink on|off</code>`);
    c.thread.antilink = a === 'on'; c.db.save();
    return c.reply(`🔗 Anti-link turned <b>${a.toUpperCase()}</b>. ${a === 'on' ? 'Make sure I am admin with "Delete messages".' : ''}`);
  },

  async onChat(c) {
    if (!c.isGroup || !c.thread.antilink) return;
    const m = c.msg;
    const ents = [...(m.entities || []), ...(m.caption_entities || [])];
    const hasLink = ents.some((e) => e.type === 'url' || e.type === 'text_link') || LINK.test(c.text);
    if (!hasLink) return;
    if (await c.isGroupAdmin()) return;
    try {
      await c.api.deleteMessage(c.chatId, m.message_id);
    } catch (e) {
      if (!warnedNoRights) { warnedNoRights = true; c.log.warn(`antilink: cannot delete in ${c.chatId}: ${e.message}`); }
      return;
    }
    const note = await c.send(`🚫 ${mention(c.from)}, links are not allowed here.`).catch(() => null);
    if (note) { const t = setTimeout(() => c.api.deleteMessage(c.chatId, note.message_id).catch(() => {}), 6000); t.unref?.(); }
  }
};
