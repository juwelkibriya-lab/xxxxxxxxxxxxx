const { esc, fullName } = require('../core/utils');

module.exports = {
  config: { name: 'goodbye', type: 'left_member' },
  async run(c) {
    const m = c.member;
    if (m.is_bot || !c.thread.goodbye) return;
    await c.send(`😢 <b>${esc(fullName(m))}</b> left the group.`).catch(() => {});
  }
};
