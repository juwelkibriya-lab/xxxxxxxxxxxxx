/** Loads commands/*.js and events/*.js. Safe to call again (hot reload). */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const EVENT_TYPES = ['new_member', 'left_member'];

function requireFresh(file) {
  delete require.cache[require.resolve(file)];
  return require(file);
}

function loadAll(app) {
  const log = app.log;
  app.commands = new Map();
  app.aliases = new Map();
  app.events = new Map();
  const errors = [];

  const cmdDir = path.join(ROOT, 'commands');
  for (const file of fs.existsSync(cmdDir) ? fs.readdirSync(cmdDir).filter((f) => f.endsWith('.js')) : []) {
    try {
      const cmd = requireFresh(path.join(cmdDir, file));
      const name = cmd?.config?.name;
      if (!name || typeof name !== 'string') throw new Error('config.name missing');
      if (typeof cmd.run !== 'function' && typeof cmd.onChat !== 'function') throw new Error('run() missing');
      if (app.commands.has(name) || app.aliases.has(name)) throw new Error(`duplicate command "${name}"`);
      for (const a of cmd.config.aliases || []) {
        if (app.commands.has(a) || app.aliases.has(a)) throw new Error(`duplicate alias "${a}"`);
      }
      app.commands.set(name, cmd);
      for (const a of cmd.config.aliases || []) app.aliases.set(a, name);
    } catch (e) {
      errors.push({ file, error: e.message });
      log.error(`Command ${file}: ${e.message}`);
    }
  }

  const evDir = path.join(ROOT, 'events');
  for (const file of fs.existsSync(evDir) ? fs.readdirSync(evDir).filter((f) => f.endsWith('.js')) : []) {
    try {
      const ev = requireFresh(path.join(evDir, file));
      if (!ev?.config?.name) throw new Error('config.name missing');
      if (!EVENT_TYPES.includes(ev.config.type)) throw new Error(`config.type must be one of ${EVENT_TYPES.join(', ')}`);
      if (typeof ev.run !== 'function') throw new Error('run() missing');
      app.events.set(ev.config.name, ev);
    } catch (e) {
      errors.push({ file, error: e.message });
      log.error(`Event ${file}: ${e.message}`);
    }
  }
  return { commands: app.commands.size, events: app.events.size, errors };
}

function findCommand(app, name) {
  name = String(name || '').toLowerCase();
  return app.commands.get(name) || app.commands.get(app.aliases.get(name));
}

module.exports = { loadAll, findCommand };
