const { esc } = require('../core/utils');

module.exports = {
  config: { name: 'weather', aliases: ['w'], description: 'Current weather of a city', category: 'tools', cooldown: 5, guide: '{p}weather <city>' },
  async run(c) {
    const city = c.args.join(' ').trim();
    if (!city || city.length > 60) return c.reply(`Usage: <code>${esc(c.prefix)}weather Dhaka</code>`);
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 12000);
    try {
      const res = await fetch(`https://wttr.in/${encodeURIComponent(city)}?format=j1`, { signal: ctl.signal, headers: { 'User-Agent': 'curl/8' } });
      if (!res.ok) return c.reply('❌ City not found or the weather service is unavailable.');
      const d = await res.json();
      const cur = d.current_condition?.[0];
      if (!cur) return c.reply('❌ No weather data for that city.');
      const area = d.nearest_area?.[0]?.areaName?.[0]?.value || city;
      const today = d.weather?.[0];
      return c.reply(
        `🌤️ <b>${esc(area)}</b>\n` +
        `🌡️ ${cur.temp_C}°C (feels ${cur.FeelsLikeC}°C) — ${esc(cur.weatherDesc?.[0]?.value || '')}\n` +
        `💧 Humidity: ${cur.humidity}%\n💨 Wind: ${cur.windspeedKmph} km/h\n` +
        (today ? `📈 Today: ${today.mintempC}°C – ${today.maxtempC}°C` : '')
      );
    } catch (e) {
      return c.reply(e.name === 'AbortError' ? '⏳ The weather service timed out.' : '❌ Could not get the weather right now.');
    } finally { clearTimeout(timer); }
  }
};
