const stamp = () => new Date().toISOString().replace('T', ' ').slice(0, 19);
const make = (tag) => (...a) => console.log(`[${stamp()}] ${tag}`, ...a);
module.exports = { info: make('INFO '), ok: make('OK   '), warn: make('WARN '), error: make('ERROR') };
