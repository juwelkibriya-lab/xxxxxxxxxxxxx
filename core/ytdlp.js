/**
 * yt-dlp wrapper for /video and /audio.
 * - spawn() with an argument array (no shell) and "--" before the target -> no command/option injection
 * - temp directory per download, always cleaned up
 * - concurrency limit, timeout, Telegram's 50 MB bot upload limit
 */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { esc } = require('./utils');

let active = 0;
const fail = (code, detail = '') => Object.assign(new Error(code), { code, detail });

function run(bin, args, timeoutMs) {
  return new Promise((resolve, reject) => {
    let err = '';
    let child;
    try { child = spawn(bin, args, { stdio: ['ignore', 'ignore', 'pipe'] }); }
    catch (e) { return reject(fail(e.code === 'ENOENT' ? 'MISSING' : 'FAILED', e.message)); }
    const timer = setTimeout(() => { child.kill('SIGKILL'); reject(fail('TIMEOUT')); }, timeoutMs);
    child.stderr.on('data', (d) => { err = (err + d).slice(-2000); });
    child.on('error', (e) => { clearTimeout(timer); reject(fail(e.code === 'ENOENT' ? 'MISSING' : 'FAILED', e.message)); });
    child.on('close', (code) => { clearTimeout(timer); code === 0 ? resolve() : reject(fail('FAILED', err)); });
  });
}

async function download(cfg, kind, input) {
  const dl = { bin: 'yt-dlp', maxSizeMB: 49, timeoutSec: 120, maxConcurrent: 2, ...cfg };
  if (active >= dl.maxConcurrent) throw fail('BUSY');
  const target = /^https?:\/\/\S+$/i.test(input) ? input : `ytsearch1:${input}`;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ytdl-'));
  const cleanup = () => fs.rmSync(dir, { recursive: true, force: true });
  const args = ['--no-playlist', '--no-warnings', '--no-progress', '--restrict-filenames', '--max-filesize', `${dl.maxSizeMB}M`, '-o', path.join(dir, '%(id)s.%(ext)s')];
  if (kind === 'audio') args.push('-x', '--audio-format', 'mp3', '--audio-quality', '5');
  else args.push('-f', `best[ext=mp4][filesize<${dl.maxSizeMB}M]/best[ext=mp4]/best`, '--merge-output-format', 'mp4');
  args.push('--', target);

  active++;
  try {
    await run(dl.bin, args, dl.timeoutSec * 1000);
    const files = fs.readdirSync(dir).map((f) => path.join(dir, f)).filter((f) => fs.statSync(f).isFile());
    if (!files.length) throw fail('TOO_BIG');
    const file = files.sort((a, b) => fs.statSync(b).size - fs.statSync(a).size)[0];
    if (fs.statSync(file).size > 50 * 1024 * 1024) throw fail('TOO_BIG');
    return { file, cleanup };
  } catch (e) { cleanup(); throw e; }
  finally { active--; }
}

const MESSAGES = {
  MISSING: '❌ The downloader (yt-dlp) is not installed on this server.',
  BUSY: '⏳ Too many downloads running. Try again in a minute.',
  TOO_BIG: '❌ The file is larger than 49 MB (Telegram bot limit) or was not found.',
  TIMEOUT: '⏳ The download took too long and was cancelled.',
  FAILED: '❌ Could not download that link.'
};

/** Shared handler for the /video and /audio commands. */
async function handle(c, kind) {
  const cfg = c.config.downloader || {};
  if (cfg.enable === false) return c.reply('❌ Downloads are disabled.');
  const input = c.args.join(' ').trim();
  if (!input || input.length > 300) return c.reply(`Usage: <code>${esc(c.prefix)}${kind === 'audio' ? 'audio' : 'video'} &lt;link or search words&gt;</code>`);

  const status = await c.reply(kind === 'audio' ? '⏳ Preparing audio...' : '⏳ Downloading video...');
  let result, stream;
  try {
    result = await download(cfg, kind, input);
    c.api.sendChatAction(c.chatId, kind === 'audio' ? 'upload_voice' : 'upload_video').catch(() => {});
    const extra = { caption: kind === 'audio' ? '🎵 Done' : '🎬 Done', reply_parameters: { message_id: c.msg.message_id, allow_sending_without_reply: true } };
    stream = fs.createReadStream(result.file);
    stream.on('error', () => {}); // a failed upload must never become an uncaught exception
    const file = { source: stream, filename: path.basename(result.file) };
    await (kind === 'audio' ? c.api.sendAudio(c.chatId, file, extra) : c.api.sendVideo(c.chatId, file, extra));
    await c.api.deleteMessage(c.chatId, status.message_id).catch(() => {});
  } catch (e) {
    c.log.warn(`${kind} failed (${e.code || 'SEND'}): ${String(e.detail || e.message).slice(0, 200)}`);
    await c.api.editMessageText(c.chatId, status.message_id, undefined, MESSAGES[e.code] || '❌ Could not send the file.').catch(() => {});
  } finally {
    if (stream) stream.destroy();
    if (result) result.cleanup();
  }
}

module.exports = { download, handle };
