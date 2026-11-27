module.exports = {
  config: { name: 'video', aliases: ['ytv', 'dl'], description: 'Download a video from a link (YouTube etc.)', category: 'download', cooldown: 30, guide: '{p}video <link or search words>' },
  async run(c) { return require('../core/ytdlp').handle(c, 'video'); }
};
