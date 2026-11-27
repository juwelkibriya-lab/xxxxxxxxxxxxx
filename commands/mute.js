const { mention, apiError, parseDuration, fmtDuration } = require('../core/utils');

module.exports = {
  config: { name: 'mute', description: 'Mute a user (optionally for a time: 10m, 2h, 1d)', category: 'moderation', role: 1, groupOnly: true, cooldown: 2, guide: '{p}mute (reply | id | @username) [10m|2h|1d]' },
  async run(c) {
    const t = await c.target();
    if (!t) return c.reply('Reply to a user or give an ID/@username.');
    let until;
    if (t.rest[0]) {
      const sec = parseDuration(t.rest[0]);
      if (!sec || sec < 60) return c.reply('❌ Duration must look like <code>10m</code>, <code>2h</code> or <code>1d</code> (minimum 1m).');
      until = Math.floor(Date.now() / 1000) + sec;
      t.sec = sec;
    }
    const deny = await c.protect(t.user.id);
    if (deny) return c.reply(deny);
    const permissions = { can_send_messages: false, can_send_audios: false, can_send_documents: false, can_send_photos: false, can_send_videos: false, can_send_video_notes: false, can_send_voice_notes: false, can_send_polls: false, can_send_other_messages: false, can_add_web_page_previews: false };
    try { await c.api.restrictChatMember(c.chatId, t.user.id, until ? { permissions, until_date: until } : { permissions }); } catch (e) { return c.reply(apiError(e)); }
    return c.send(`🔇 ${mention(t.user)} was muted${t.sec ? ` for ${fmtDuration(t.sec)}` : ''}.`);
  }
};
