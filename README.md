# MY-TG-BOT v3 — Telegram বট (Node.js + Telegraf)

৪৮টা কমান্ড · ওয়েব ড্যাশবোর্ড · MongoDB সাপোর্ট · AI চ্যাট · ভিডিও/অডিও ডাউনলোড · Railway/Render ফাইল

## ১. দ্রুত চালু (যেকোনো জায়গায়)
1. BotFather থেকে টোকেন নাও, আর নিজের Telegram ID জানো।
2. ভেরিয়েবল সেট করো (হোস্টিংয়ে Variables ট্যাবে, লোকালে `.env` ফাইলে — `.env.example` দেখো):
   - `BOT_TOKEN` — বটের টোকেন (**বাধ্যতামূলক**)
   - `OWNER_ID` — তোমার Telegram ID (**বাধ্যতামূলক**, না দিলে অ্যাডমিন কমান্ড চলবে না)
3. `npm install` তারপর `npm start`
4. গ্রুপে বটকে অ্যাডমিন বানাও (Delete messages, Ban users, Pin messages)।

> টোকেন কখনো GitHub-এ `config.json`-এ লিখে তুলো না। শুধু Variables-এ দাও।

## ২. Railway
1. কোডের ফাইলগুলো (জিপ **এক্সট্র্যাক্ট করে**) GitHub রিপোর একদম উপরের লেভেলে রাখো: `package.json`, `index.js`, `Dockerfile` ...
2. Railway → New Project → Deploy from GitHub repo।
3. Variables-এ `BOT_TOKEN`, `OWNER_ID` দাও।
4. Deployments → View logs-এ দেখো: `Logged in as @তোমার_বট` আর `... is running`।
- রিপোতে `Dockerfile` থাকলে Railway সেটাই ব্যবহার করে (এতে yt-dlp + ffmpeg ইনস্টল হয়, ভিডিও/অডিও ডাউনলোডের জন্য)। ডাউনলোড না চাইলে `Dockerfile` মুছে দিলে Railway নিজে Node ধরে নেবে।
- `railway.json` এ health check `/health` আছে।

## ৩. Render
- New → Blueprint → রিপো সিলেক্ট করলে `render.yaml` থেকে সব সেট হবে। Variables-এ `BOT_TOKEN`, `OWNER_ID` দাও।
- ফ্রি প্ল্যানে কিছুক্ষণ রিকোয়েস্ট না এলে ঘুমিয়ে যায়: UptimeRobot দিয়ে `https://তোমার-সার্ভিস.onrender.com/health` প্রতি ৫ মিনিটে পিং করাও।

## ৪. ডাটা হারানো ঠেকাতে MongoDB (ফ্রি Atlas)
Railway/Render-এ রিডিপ্লয়ে `data/db.json` মুছে যায় (ওয়ার্নিং, ব্যান, গ্রুপ সেটিং হারায়)। সমাধান:
1. mongodb.com/atlas → ফ্রি ক্লাস্টার → Database Access এ ইউজার+পাসওয়ার্ড → Network Access এ `0.0.0.0/0` অ্যালাউ।
2. Connect → Drivers থেকে URI কপি করে Variables-এ দাও: `MONGODB_URI=mongodb+srv://...`
3. রিস্টার্ট দিলেই লগে `Database: mongodb` দেখাবে। আর কিছু বদলাতে হবে না।

## ৫. ওয়েব ড্যাশবোর্ড
- Variables-এ `DASHBOARD_PASSWORD=একটা-লম্বা-পাসওয়ার্ড` দিলে চালু হয় (পাসওয়ার্ড ছাড়া কখনো চালু হয় না)।
- Railway: Settings → Networking → Generate Domain, তারপর সেই লিংকে যাও। Render: সার্ভিসের লিংকে।
- যা পাবে: স্ট্যাটস, গ্রুপ/ইউজার লিস্ট, কমান্ড চালু/বন্ধ, সেটিংস (maintenance, adminOnly...), সব গ্রুপে ব্রডকাস্ট, বট-ব্যান।
- নিরাপত্তা: পাসওয়ার্ড ভুল ৫ বার দিলে ১ মিনিট ব্লক, HttpOnly কুকি, JSON-only POST।

## ৬. AI ও ডাউনলোডার
- `/ai` এর জন্য `AI_API_KEY` লাগে (OpenAI-কম্প্যাটিবল যেকোনো সার্ভিস: OpenAI, OpenRouter, Groq...)। অন্য সার্ভিসের জন্য `AI_BASE_URL`, `AI_MODEL` দাও।
- `/video`, `/audio`: লিংক বা সার্চ লেখা দিলে চলে। সীমা ৪৯ MB (Telegram বটের লিমিট)। সার্ভারে yt-dlp না থাকলে বট জানিয়ে দেয়।
- সংশ্লিষ্ট প্ল্যাটফর্মের নিয়ম ও কপিরাইট মানা তোমার দায়িত্ব।

## ৭. কমান্ড (৪৮টা)
- **সিস্টেম:** start, help, prefix (prefix ছাড়াই চলে), ping, feedback
- **ইনফো:** uid, info, gcinfo, stats, rank
- **মডারেশন (গ্রুপ অ্যাডমিন):** kick, ban, unban, mute [10m|2h|1d], unmute, warn (৩ বারে অটো কিক), warnings, clearwarn, antilink, antispam, del, purge, pin
- **গ্রুপ সেটিং:** welcome on/off/set/reset, goodbye on/off, setprefix
- **টুলস:** calc, weather, time, qr
- **AI:** ai (রিপ্লাই করে বা `/ai reset`)
- **ডাউনলোড:** video, audio
- **ফান/গেম:** dice, coin, choose, guess, rps, slot, tictactoe, trivia, ship
- **বট অ্যাডমিন:** admin add/remove/list, botban, botunban, broadcast, reload, maintenance

## ৮. config.json এর সেটিংস
`settings`: ignoreOldMessages, adminOnly, maintenance, allowPrivate (false দিলে প্রাইভেট চ্যাটে শুধু অ্যাডমিন), maxWarns, expPerMessage, levelUpNotice, logCommands, botStartNotification, disabledCommands, disabledEvents, antiSpam (maxMessages/perSeconds/muteSeconds)।
ড্যাশবোর্ড বা `/maintenance` থেকে বদলালে সেটা ডাটাবেসে সেভ হয় এবং config.json-কে ওভাররাইড করে।

## ৯. নতুন কমান্ড বানানো
`commands/hello.js`:
```js
module.exports = {
  config: { name: 'hello', description: 'Say hello', category: 'fun', cooldown: 3 },
  async run(c) { await c.reply(`Hello ${c.args.join(' ') || 'World'}!`); }
};
```
`/reload` দিলে রিস্টার্ট ছাড়াই লোড হয়। `config` এ `role: 1` (গ্রুপ অ্যাডমিন), `role: 2` (বট অ্যাডমিন), `groupOnly`, `usePrefix: false`, `aliases` দেওয়া যায়। বাটনের জন্য `onCallback`, রিপ্লাইয়ের জন্য `onReply`, সব মেসেজের জন্য `onChat`।
