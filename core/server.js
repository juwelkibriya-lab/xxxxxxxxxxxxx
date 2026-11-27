/**
 * HTTP server: GET /health (always) + optional password-protected web dashboard.
 * No external dependencies. Dashboard is OFF unless config.dashboard.enable is true AND a password is set
 * (config.dashboard.password or env DASHBOARD_PASSWORD).
 */
const http = require('http');
const crypto = require('crypto');
const U = require('./utils');

const SETTINGS = { maintenance: 'bool', adminOnly: 'bool', allowPrivate: 'bool', levelUpNotice: 'bool', logCommands: 'bool', maxWarns: 'int' };

const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();
const safeEqual = (a, b) => crypto.timingSafeEqual(sha(a), sha(b));

function createServer(app) {
  const dcfg = app.config.dashboard || {};
  const password = process.env.DASHBOARD_PASSWORD || dcfg.password || '';
  const enabled = Boolean(dcfg.enable && password);
  const secret = process.env.DASHBOARD_SECRET || crypto.randomBytes(32).toString('hex');
  const ttlMs = (dcfg.cookieHours || 12) * 3600 * 1000;
  const attempts = new Map();

  if (dcfg.enable && !password) app.log.warn('Dashboard is enabled but no password is set (DASHBOARD_PASSWORD) — dashboard stays OFF.');

  const sign = (exp) => crypto.createHmac('sha256', secret).update(String(exp)).digest('hex');
  const makeToken = () => { const exp = Date.now() + ttlMs; return `${exp}.${sign(exp)}`; };
  function validToken(tok) {
    if (!tok) return false;
    const [exp, sig] = String(tok).split('.');
    if (!exp || !sig || Number(exp) < Date.now()) return false;
    const want = sign(exp);
    return sig.length === want.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want));
  }
  function tokenFrom(req) {
    const m = /(?:^|;\s*)dash=([^;]+)/.exec(req.headers.cookie || '');
    if (m) return decodeURIComponent(m[1]);
    const a = req.headers.authorization || '';
    return a.startsWith('Bearer ') ? a.slice(7) : '';
  }
  const ipOf = (req) => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();

  const send = (res, code, body, type = 'application/json', extra = {}) => {
    res.writeHead(code, {
      'Content-Type': type + (type.startsWith('text') || type.includes('json') ? '; charset=utf-8' : ''),
      'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'none'",
      'Cache-Control': 'no-store', ...extra
    });
    res.end(type.includes('json') && typeof body !== 'string' ? JSON.stringify(body) : body);
  };
  const json = (res, code, obj, extra) => send(res, code, obj, 'application/json', extra);

  function readBody(req) {
    return new Promise((resolve, reject) => {
      let size = 0; const chunks = [];
      req.on('data', (d) => { size += d.length; if (size > 100000) { reject(Object.assign(new Error('Body too large'), { code: 413 })); req.destroy(); } else chunks.push(d); });
      req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); } catch { reject(Object.assign(new Error('Invalid JSON'), { code: 400 })); } });
      req.on('error', reject);
    });
  }

  const health = () => ({ status: 'ok', bot: app.botUsername, uptime: Math.round(process.uptime()) });

  async function api(req, res, p) {
    const body = req.method === 'POST' ? await readBody(req) : {};
    const settingsView = () => Object.fromEntries(Object.keys(SETTINGS).map((k) => [k, app.settings()[k]]));

    if (p === '/api/overview') {
      return json(res, 200, {
        bot: app.botUsername, uptime: Math.round(process.uptime()), memoryMB: Math.round(process.memoryUsage().rss / 1048576),
        users: Object.keys(app.db.data.users).length, groups: app.db.groups().length, bans: Object.keys(app.db.data.bans).length,
        commands: app.commands.size, stats: app.stats, database: app.db.type, settings: settingsView()
      });
    }
    if (p === '/api/groups') return json(res, 200, app.db.groups().map((g) => ({ id: g.id, title: g.title, type: g.type, antilink: !!g.antilink, antispam: !!g.antispam, welcome: g.welcome !== false, goodbye: g.goodbye !== false, prefix: g.prefix || '' })));
    if (p === '/api/users') {
      const lim = Math.min(Math.max(parseInt(new URL(req.url, 'http://x').searchParams.get('limit'), 10) || 50, 1), 200);
      const list = Object.entries(app.db.data.users).map(([id, u]) => ({ id, name: u.name, username: u.username, msgs: u.msgs || 0, exp: u.exp || 0, banned: app.db.isBanned(id) }));
      return json(res, 200, list.sort((a, b) => b.exp - a.exp).slice(0, lim));
    }
    if (p === '/api/commands') {
      const off = app.settings().disabledCommands || [];
      return json(res, 200, [...app.commands.values()].map((c) => ({ name: c.config.name, description: c.config.description || '', category: c.config.category || 'general', role: c.config.role || 0, groupOnly: !!c.config.groupOnly, disabled: off.includes(c.config.name) })).sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name)));
    }
    if (p === '/api/commands/toggle' && req.method === 'POST') {
      if (!app.commands.has(String(body.name))) return json(res, 404, { error: 'Unknown command' });
      const set = new Set(app.settings().disabledCommands || []);
      body.disabled ? set.add(body.name) : set.delete(body.name);
      app.setSetting('disabledCommands', [...set]);
      return json(res, 200, { ok: true, disabled: set.has(body.name) });
    }
    if (p === '/api/settings') {
      if (req.method === 'GET') return json(res, 200, settingsView());
      const kind = SETTINGS[body.key];
      if (!kind) return json(res, 400, { error: 'Unknown setting' });
      let v = body.value;
      if (kind === 'bool') { if (typeof v !== 'boolean') return json(res, 400, { error: 'Boolean expected' }); }
      else { v = parseInt(v, 10); if (!(v >= 1 && v <= 20)) return json(res, 400, { error: 'Number 1-20 expected' }); }
      app.setSetting(body.key, v);
      return json(res, 200, { ok: true, settings: settingsView() });
    }
    if (p === '/api/bans') return json(res, 200, Object.entries(app.db.data.bans).map(([id, b]) => ({ id, reason: b.reason, at: b.at })));
    if (p === '/api/ban' && req.method === 'POST') {
      const id = String(body.id || '').trim();
      if (!/^\d+$/.test(id)) return json(res, 400, { error: 'Numeric user ID required' });
      if (U.isBotAdmin(app, id)) return json(res, 400, { error: 'Cannot ban a bot admin' });
      app.db.ban(id, String(body.reason || '').slice(0, 200), 'dashboard');
      return json(res, 200, { ok: true });
    }
    if (p === '/api/unban' && req.method === 'POST') return json(res, 200, { ok: app.db.unban(String(body.id || '').trim()) });
    if (p === '/api/broadcast' && req.method === 'POST') {
      const text = String(body.text || '').trim().slice(0, 1000);
      if (!text) return json(res, 400, { error: 'Text required' });
      if (!app.telegram) return json(res, 503, { error: 'Bot not ready' });
      let ok = 0, fail = 0;
      for (const g of app.db.groups()) {
        try { await app.telegram.sendMessage(g.id, `📢 ${U.esc(text)}`, { parse_mode: 'HTML' }); ok++; } catch { fail++; }
        await new Promise((r) => setTimeout(r, 60));
      }
      return json(res, 200, { ok, fail });
    }
    return json(res, 404, { error: 'Not found' });
  }

  const server = http.createServer(async (req, res) => {
    try {
      const p = new URL(req.url, 'http://x').pathname;
      if (p === '/health') return json(res, 200, health());
      if (!enabled) return p === '/' ? json(res, 200, health()) : json(res, 404, { error: 'Not found' });
      if (p === '/' && req.method === 'GET') return send(res, 200, require('./dashboard-page'), 'text/html');

      if (p === '/api/login' && req.method === 'POST') {
        if (!String(req.headers['content-type'] || '').includes('application/json')) return json(res, 415, { error: 'JSON required' });
        const ip = ipOf(req); const now = Date.now();
        const a = attempts.get(ip) || { n: 0, reset: now + 60000 };
        if (a.reset < now) { a.n = 0; a.reset = now + 60000; }
        if (a.n >= 5) return json(res, 429, { error: 'Too many attempts. Wait a minute.' });
        const body = await readBody(req);
        if (!safeEqual(body.password || '', password)) { a.n++; attempts.set(ip, a); return json(res, 401, { error: 'Wrong password' }); }
        attempts.delete(ip);
        const secure = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
        return json(res, 200, { ok: true }, { 'Set-Cookie': `dash=${makeToken()}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${Math.floor(ttlMs / 1000)}${secure}` });
      }
      if (p === '/api/logout' && req.method === 'POST') return json(res, 200, { ok: true }, { 'Set-Cookie': 'dash=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0' });

      if (p.startsWith('/api/')) {
        if (!validToken(tokenFrom(req))) return json(res, 401, { error: 'Not logged in' });
        if (req.method === 'POST' && !String(req.headers['content-type'] || '').includes('application/json')) return json(res, 415, { error: 'JSON required' });
        return await api(req, res, p);
      }
      return json(res, 404, { error: 'Not found' });
    } catch (e) {
      json(res, e.code === 413 || e.code === 400 ? e.code : 500, { error: e.code ? e.message : 'Server error' });
      if (!e.code) app.log.error('Dashboard error:', e.message);
    }
  });
  server.dashboardEnabled = enabled;
  return server;
}

module.exports = { createServer };
