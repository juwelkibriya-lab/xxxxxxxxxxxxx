const { mention, apiError } = require('../core/utils');

const OPEN = { can_send_messages: true, can_send_audios: true, can_send_documents: true, can_send_photos: true, can_send_videos: true, can_send_video_notes: true, can_send_voice_notes: true, can_send_polls: true, can_send_other_messages: true, can_add_web_page_previews: true, can_invite_users: true };

module.exports = {
  config: { name: 'unmute', description: 'Unmute a user', category: 'moderation', role: 1, groupOnly: true, cooldown: 2, guide: '{p}unmute (reply | id | @username)' },
  async run(c) {
    const t = await c.target();
    if (!t) return c.reply('Reply to a user or give an ID/@username.');
    let permissions = OPEN;
    try { const ch = await c.api.getChat(c.chatId); if (ch.permissions) permissions = { ...OPEN, ...ch.permissions }; } catch { /* use defaults */ }
    try { await c.api.restrictChatMember(c.chatId, t.user.id, { permissions }); } catch (e) { return c.reply(apiError(e)); }
    return c.send(`🔊 ${mention(t.user)} was unmuted.`);
  }
};
