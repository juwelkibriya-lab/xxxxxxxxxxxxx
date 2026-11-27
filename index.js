/**
 * MY-TG-BOT — entry point
 * .env / env vars / config.json -> database -> load commands/events -> start polling (+ health server & dashboard)
 */
const fs = require('fs');
const path = require('path');
const log = require('./core/log');

/** Minimal .env loader (no dependency). Real environment variables always win. */
function loadDotEnv() {
  try {
    for (const line of fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/)) {
      const m = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
      if (!m || line.trim().startsWith('#')) continue;
      let v = m[2];
      if (/^(".*"|'.*')$/.test(v)) v = v.slice(1, -1);
      if (process.env[m[1]] === undefined) process.env[m[1]] = v;
    }
  } catch { /* no .env file */ }
}

function loadConfig() {
  let config;
  try {
    config = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8'));
  } catch (e) {
    log.error('Cannot read config.json:', e.message);
    process.exit(1);
  }
  config.bot = config.bot || {};
  config.owner = config.owner || {};
  config.admins = config.admins || [];
  config.settings = config.settings || {};
  config.ai = config.ai || {};
  config.downloader = config.downloader || {};
  config.dashboard = config.dashboard || {};
  config.database = config.database || { type: 'json', file: './data/db.json' };
  config.server = config.server || { enable: true, port: 3000 };

  const env = process.env;
  if (env.BOT_TOKEN) config.bot.token = env.BOT_TOKEN;
  if (env.OWNER_ID) config.owner.id = env.OWNER_ID;
  if (env.PORT) config.server.port = Number(env.PORT);
  if (env.AI_API_KEY) config.ai.apiKey = env.AI_API_KEY;
  if (env.AI_BASE_URL) config.ai.baseUrl = env.AI_BASE_URL;
  if (env.AI_MODEL) config.ai.model = env.AI_MODEL;
  if (env.DASHBOARD_PASSWORD) { config.dashboard.password = env.DASHBOARD_PASSWORD; config.dashboard.enable = true; }
  config.bot.prefix = config.bot.prefix || '/';
  return config;
}

async function main() {
  loadDotEnv();
  const config = loadConfig();
  const token = String(config.bot.token || '').trim();
  if (!/^\d{5,}:[\w-]{20,}$/.test(token)) {
    log.error('Bot token is missing or invalid. Put it in config.json -> bot.token (or set the BOT_TOKEN variable).');
    process.exit(1);
  }

  const { Telegraf } = require('telegraf');
  const DB = require('./core/db');
  const { loadAll } = require('./core/loader');
  const createHandler = require('./core/handler');
  const { createServer } = require('./core/server');

  const db = new DB(config.database);
  try { await db.init(); } catch (e) { log.error('Database error:', e.message); process.exit(1); }
  log.ok(`Database: ${db.type}`);

  const app = {
    config, log, db,
    commands: new Map(), aliases: new Map(), events: new Map(),
    replies: new Map(), cooldowns: new Map(), games: new Map(),
    startedAt: Math.floor(Date.now() / 1000),
    botId: null, botUsername: '', telegram: null,
    /** config.json settings + overrides saved from the dashboard / commands */
    settings: () => ({ ...config.settings, ...db.data.settings }),
    setSetting: (k, v) => { db.data.settings[k] = v; db.save(); }
  };

  const loaded = loadAll(app);
  log.ok(`Loaded ${loaded.commands} commands, ${loaded.events} events${loaded.errors.length ? ` (${loaded.errors.length} failed)` : ''}`);

  const bot = new Telegraf(token);
  const me = await bot.telegram.getMe();
  app.botId = me.id;
  app.botUsername = me.username;
  app.telegram = bot.telegram;
  log.ok(`Logged in as @${me.username}`);

  const handler = createHandler(app);
  bot.on('message', async (ctx) => {
    try { await handler.onMessage(ctx.telegram, ctx.message); } catch (e) { log.error('message handler:', e.stack || e.message); }
  });
  bot.on('callback_query', async (ctx) => {
    try { await handler.onCallback(ctx.telegram, ctx.callbackQuery); } catch (e) { log.error('callback handler:', e.stack || e.message); }
  });
  bot.catch((err) => log.error('Telegraf error:', err?.message || err));

  if (config.settings.commandSuggestions !== false) {
    const list = [...app.commands.values()]
      .filter((x) => !x.config.hidden && x.config.usePrefix !== false && /^[a-z0-9_]{1,32}$/.test(x.config.name) && typeof x.run === 'function')
      .filter((x) => !(x.config.role >= 2))
      .slice(0, 100)
      .map((x) => ({ command: x.config.name, description: String(x.config.description || x.config.name).slice(0, 256) }));
    await bot.telegram.setMyCommands(list).catch((e) => log.warn('setMyCommands failed:', e.message));
  }

  const sweeper = setInterval(handler.sweep, 60000);
  sweeper.unref();

  let server;
  if (config.server.enable) {
    server = createServer(app);
    server.on('error', (e) => log.warn('Web server error:', e.message));
    server.listen(config.server.port, () => log.ok(`Web server on port ${server.address().port} (/health${server.dashboardEnabled ? ' + dashboard at /' : ''})`));
  }

  let closing = false;
  const shutdown = async (sig) => {
    if (closing) return;
    closing = true;
    log.info(`${sig} received, shutting down...`);
    try { bot.stop(sig); } catch { /* ignore */ }
    if (server) server.close();
    try { await db.close(); } catch (e) { log.error('DB close failed:', e.message); }
    process.exit(0);
  };
  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.on('unhandledRejection', (e) => log.error('Unhandled rejection:', e?.message || e));
  process.on('uncaughtException', (e) => log.error('Uncaught exception:', e?.stack || e?.message || e));

  // launch() keeps running while polling, so it is not awaited
  bot.launch({ dropPendingUpdates: true, allowedUpdates: ['message', 'callback_query'] }).catch((e) => {
    log.error('Failed to start polling:', e.message);
    process.exit(1);
  });
  log.ok(`${config.bot.name || 'Bot'} is running. Prefix: ${config.bot.prefix}`);
  if (!config.owner.id || String(config.owner.id).startsWith('YOUR_')) log.warn('owner.id is not set — admin commands will be unavailable (set OWNER_ID).');

  if (config.settings.botStartNotification && hasOwner(config)) {
    for (const id of require('./core/utils').ownerIds(app)) {
      bot.telegram.sendMessage(id, `✅ ${config.bot.name || 'Bot'} is online (@${me.username}).`).catch(() => {});
    }
  }
}

function hasOwner(config) { return Boolean(config.owner.id) && !String(config.owner.id).startsWith('YOUR_'); }

main().catch((e) => { log.error('Fatal:', e.stack || e.message); process.exit(1); });
