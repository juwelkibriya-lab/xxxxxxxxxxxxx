module.exports = {
  config: { name: 'audio', aliases: ['music', 'song', 'mp3'], description: 'Download audio (mp3) from a link or search', category: 'download', cooldown: 30, guide: '{p}audio <link or song name>' },
  async run(c) { return require('../core/ytdlp').handle(c, 'audio'); }
};
