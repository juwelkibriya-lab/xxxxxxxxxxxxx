/**
 * Database with two interchangeable backends:
 *   json    -> local file (atomic write: tmp file + rename)
 *   mongodb -> MongoDB (collections: users, threads, meta) — survives redeploys on Railway/Render
 * All data lives in memory (db.data); backends only load once and persist changes (debounced).
 */
const fs = require('fs');
const path = require('path');

const empty = () => ({ users: {}, threads: {}, bans: {}, admins: [], settings: {} });

class JsonBackend {
  constructor(file) { this.file = path.resolve(file); }
  async load() {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    try { return JSON.parse(fs.readFileSync(this.file, 'utf8')); } catch { return null; }
  }
  async save(data) { this.saveSync(data); }
  saveSync(data) {
    const tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(data));
    fs.renameSync(tmp, this.file);
  }
  async close() {}
}

class MongoBackend {
  constructor(uri, dbName) { this.uri = uri; this.dbName = dbName || 'mytgbot'; this.snap = { users: {}, threads: {}, meta: '' }; }

  async load() {
    const { MongoClient } = require('mongodb'); // optional dependency, only needed in mongodb mode
    this.client = new MongoClient(this.uri, { serverSelectionTimeoutMS: 15000 });
    await this.client.connect();
    this.db = this.client.db(this.dbName);
    const data = empty();
    for (const col of ['users', 'threads']) {
      for (const doc of await this.db.collection(col).find({}).toArray()) {
        const { _id, ...rest } = doc;
        data[col][_id] = rest;
        this.snap[col][_id] = JSON.stringify(rest);
      }
    }
    const meta = await this.db.collection('meta').findOne({ _id: 'meta' });
    if (meta) {
      const { _id, ...rest } = meta;
      data.bans = rest.bans || {}; data.admins = rest.admins || []; data.settings = rest.settings || {};
      this.snap.meta = JSON.stringify({ bans: data.bans, admins: data.admins, settings: data.settings });
    }
    return data;
  }

  /** Only entries that changed since the last save are written. */
  async save(data) {
    for (const col of ['users', 'threads']) {
      const ops = []; const pending = {};
      for (const [id, val] of Object.entries(data[col])) {
        const s = JSON.stringify(val);
        if (this.snap[col][id] !== s) { ops.push({ replaceOne: { filter: { _id: id }, replacement: val, upsert: true } }); pending[id] = s; }
      }
      for (let i = 0; i < ops.length; i += 500) await this.db.collection(col).bulkWrite(ops.slice(i, i + 500), { ordered: false });
      Object.assign(this.snap[col], pending);
    }
    const meta = { bans: data.bans, admins: data.admins, settings: data.settings };
    const s = JSON.stringify(meta);
    if (s !== this.snap.meta) {
      await this.db.collection('meta').replaceOne({ _id: 'meta' }, meta, { upsert: true });
      this.snap.meta = s;
    }
  }

  async close() { if (this.client) await this.client.close(); }
}

class DB {
  constructor(cfg = {}) {
    const uri = process.env.MONGODB_URI || cfg.mongodbUri || '';
    this.type = uri || cfg.type === 'mongodb' ? 'mongodb' : 'json';
    if (this.type === 'mongodb' && !uri) throw new Error('database.type is "mongodb" but no MongoDB URI (set MONGODB_URI)');
    this.backend = this.type === 'mongodb' ? new MongoBackend(uri, cfg.mongodbName) : new JsonBackend(cfg.file || './data/db.json');
    this.data = empty();
    this._timer = null;
    this._chain = Promise.resolve();
  }

  async init() {
    const d = await this.backend.load();
    if (d) this.data = { ...empty(), users: d.users || {}, threads: d.threads || {}, bans: d.bans || {}, admins: d.admins || [], settings: d.settings || {} };
  }

  save() {
    clearTimeout(this._timer);
    this._timer = setTimeout(() => this.flush(), 1500);
    if (this._timer.unref) this._timer.unref();
  }

  flush() {
    clearTimeout(this._timer);
    this._chain = this._chain.then(() => this.backend.save(this.data)).catch((e) => console.error('DB save failed:', e.message));
    return this._chain;
  }

  async close() { await this.flush(); await this.backend.close(); }

  user(id) {
    id = String(id);
    return this.data.users[id] || (this.data.users[id] = { name: '', username: '', msgs: 0, exp: 0, firstSeen: Date.now() });
  }

  thread(id) {
    id = String(id);
    return this.data.threads[id] || (this.data.threads[id] = {
      title: '', type: '', prefix: '', antilink: false, antispam: false,
      welcome: true, goodbye: true, welcomeText: '', warns: {}
    });
  }

  findUserByUsername(username) {
    const u = String(username).replace(/^@/, '').toLowerCase();
    const hit = Object.entries(this.data.users).find(([, v]) => (v.username || '').toLowerCase() === u);
    return hit ? { id: Number(hit[0]), ...hit[1] } : null;
  }

  isBanned(id) { return Boolean(this.data.bans[String(id)]); }
  ban(id, reason = '', by = '') { this.data.bans[String(id)] = { reason, by: String(by), at: Date.now() }; this.save(); }
  unban(id) { const had = this.isBanned(id); delete this.data.bans[String(id)]; this.save(); return had; }

  groups() {
    return Object.entries(this.data.threads)
      .filter(([, t]) => t.type === 'group' || t.type === 'supergroup')
      .map(([id, t]) => ({ id, ...t }));
  }
}

module.exports = DB;
