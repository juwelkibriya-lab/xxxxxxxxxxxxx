// Single-page dashboard (vanilla JS). All dynamic text is inserted with textContent -> no XSS from user names.
module.exports = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Bot Dashboard</title>
<style>
:root{--bg:#f4f6fa;--card:#fff;--tx:#1b2330;--mut:#6b778c;--ac:#2563eb;--bd:#dde3ec;--ok:#16a34a;--bad:#dc2626}
@media(prefers-color-scheme:dark){:root{--bg:#0f1420;--card:#171e2e;--tx:#e6ebf5;--mut:#8b97ad;--ac:#5b8cff;--bd:#27314a}}
*{box-sizing:border-box}body{margin:0;font:15px system-ui,sans-serif;background:var(--bg);color:var(--tx)}
header{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;background:var(--card);border-bottom:1px solid var(--bd);position:sticky;top:0}
nav{display:flex;gap:6px;overflow-x:auto;padding:10px 12px}nav button{white-space:nowrap}
main{padding:0 12px 40px;max-width:900px;margin:auto}
.card{background:var(--card);border:1px solid var(--bd);border-radius:12px;padding:14px;margin:10px 0}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px}.stat b{display:block;font-size:22px}.stat span{color:var(--mut);font-size:12px}
button{font:inherit;border:1px solid var(--bd);background:var(--card);color:var(--tx);border-radius:8px;padding:7px 12px;cursor:pointer}
button.pri{background:var(--ac);border-color:var(--ac);color:#fff}button.on{background:var(--ac);color:#fff;border-color:var(--ac)}
input,textarea{font:inherit;width:100%;padding:9px;border:1px solid var(--bd);border-radius:8px;background:var(--bg);color:var(--tx)}
table{width:100%;border-collapse:collapse;font-size:14px}td,th{padding:7px 4px;border-bottom:1px solid var(--bd);text-align:left;vertical-align:top;word-break:break-word}
.mut{color:var(--mut)}.row{display:flex;gap:8px;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--bd)}
#login{max-width:340px;margin:18vh auto}#msg{color:var(--bad);min-height:1.2em}
</style></head><body>
<div id="login" class="card"><h3 style="margin-top:0">🔐 Dashboard login</h3><input id="pw" type="password" placeholder="Password" autocomplete="current-password"><p id="msg"></p><button class="pri" id="go">Login</button></div>
<div id="app" hidden>
<header><b id="title">🤖 Bot</b><button id="out">Logout</button></header>
<nav id="tabs"></nav><main id="view"></main></div>
<script>
const $=(s)=>document.querySelector(s);
const h=(t,a={},...k)=>{const e=document.createElement(t);for(const[x,v]of Object.entries(a)){if(x==='onclick')e.onclick=v;else if(x==='class')e.className=v;else e.setAttribute(x,v)}for(const c of k.flat())e.append(c instanceof Node?c:document.createTextNode(c==null?'':String(c)));return e};
async function call(path,body){const r=await fetch(path,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const d=await r.json().catch(()=>({}));if(r.status===401&&path!=='/api/login'){show(false)}if(!r.ok)throw new Error(d.error||('HTTP '+r.status));return d}
function show(on){$('#login').hidden=on;$('#app').hidden=!on;if(on)tab('Overview')}
$('#go').onclick=async()=>{try{await call('/api/login',{password:$('#pw').value});$('#pw').value='';$('#msg').textContent='';show(true)}catch(e){$('#msg').textContent=e.message}};
$('#pw').onkeydown=(e)=>{if(e.key==='Enter')$('#go').click()};
$('#out').onclick=async()=>{await call('/api/logout',{});show(false)};
const tabs={Overview,Groups,Users,Commands,Settings,Broadcast,Bans};
$('#tabs').append(...Object.keys(tabs).map((n)=>h('button',{onclick:()=>tab(n),id:'t-'+n},n)));
async function tab(n){document.querySelectorAll('#tabs button').forEach((b)=>b.classList.toggle('on',b.id==='t-'+n));const v=$('#view');v.replaceChildren(h('p',{class:'mut'},'Loading...'));try{v.replaceChildren(await tabs[n]())}catch(e){v.replaceChildren(h('p',{class:'mut'},e.message))}}
async function Overview(){const o=await call('/api/overview');$('#title').textContent='🤖 @'+o.bot;const s=(l,v)=>h('div',{class:'card stat'},h('b',{},v),h('span',{},l));
return h('div',{},h('div',{class:'grid'},s('Users',o.users),s('Groups',o.groups),s('Commands',o.commands),s('Bot bans',o.bans),s('Messages seen',o.stats.messages),s('Commands run',o.stats.commands),s('Errors',o.stats.errors),s('Uptime (min)',Math.round(o.uptime/60)),s('RAM (MB)',o.memoryMB),s('Database',o.database)))}
async function Groups(){const g=await call('/api/groups');return h('div',{class:'card'},g.length?h('table',{},h('tr',{},h('th',{},'Group'),h('th',{},'Flags')),g.map((x)=>h('tr',{},h('td',{},x.title||'(no title)',h('br'),h('span',{class:'mut'},x.id)),h('td',{},[x.antilink&&'antilink',x.antispam&&'antispam',x.welcome&&'welcome',x.prefix&&('prefix '+x.prefix)].filter(Boolean).join(', ')||'-')))):h('p',{class:'mut'},'No groups yet.'))}
async function Users(){const u=await call('/api/users?limit=100');return h('div',{class:'card'},h('table',{},h('tr',{},h('th',{},'User'),h('th',{},'Msgs'),h('th',{},'EXP'),h('th',{},'')),u.map((x)=>h('tr',{},h('td',{},x.name||'?',h('br'),h('span',{class:'mut'},(x.username?'@'+x.username+' · ':'')+x.id)),h('td',{},x.msgs),h('td',{},x.exp),h('td',{},x.banned?h('button',{onclick:async()=>{await call('/api/unban',{id:x.id});tab('Users')}},'Unban'):h('button',{onclick:async()=>{if(confirm('Ban '+x.id+' from the bot?')){try{await call('/api/ban',{id:x.id})}catch(e){alert(e.message)}tab('Users')}}},'Ban'))))))}
async function Commands(){const c=await call('/api/commands');return h('div',{class:'card'},c.map((x)=>h('div',{class:'row'},h('div',{},h('b',{},'/'+x.name),' ',h('span',{class:'mut'},x.category+(x.role?' · role '+x.role:'')),h('br'),h('span',{class:'mut'},x.description)),h('button',{class:x.disabled?'':'on',onclick:async()=>{await call('/api/commands/toggle',{name:x.name,disabled:!x.disabled});tab('Commands')}},x.disabled?'Disabled':'Enabled'))))}
async function Settings(){const s=await call('/api/settings');return h('div',{class:'card'},Object.entries(s).map(([k,v])=>h('div',{class:'row'},h('b',{},k),typeof v==='boolean'?h('button',{class:v?'on':'',onclick:async()=>{await call('/api/settings',{key:k,value:!v});tab('Settings')}},v?'ON':'OFF'):h('button',{onclick:async()=>{const n=prompt(k,v);if(n!==null){try{await call('/api/settings',{key:k,value:n})}catch(e){alert(e.message)}tab('Settings')}}},String(v)))))}
async function Broadcast(){const t=h('textarea',{rows:4,placeholder:'Message to send to all groups'});const r=h('p',{class:'mut'});return h('div',{class:'card'},t,h('br'),h('br'),h('button',{class:'pri',onclick:async()=>{if(!t.value.trim()||!confirm('Send to all groups?'))return;r.textContent='Sending...';try{const d=await call('/api/broadcast',{text:t.value});r.textContent='Sent: '+d.ok+', failed: '+d.fail}catch(e){r.textContent=e.message}}},'Send'),r)}
async function Bans(){const b=await call('/api/bans');const id=h('input',{placeholder:'User ID'}),why=h('input',{placeholder:'Reason (optional)'});return h('div',{},h('div',{class:'card'},id,h('br'),h('br'),why,h('br'),h('br'),h('button',{class:'pri',onclick:async()=>{try{await call('/api/ban',{id:id.value,reason:why.value});tab('Bans')}catch(e){alert(e.message)}}},'Ban from bot')),h('div',{class:'card'},b.length?b.map((x)=>h('div',{class:'row'},h('div',{},h('b',{},x.id),h('br'),h('span',{class:'mut'},x.reason||'')),h('button',{onclick:async()=>{await call('/api/unban',{id:x.id});tab('Bans')}},'Unban'))):h('p',{class:'mut'},'No bans.')))}
call('/api/overview').then(()=>show(true)).catch(()=>show(false));
</script></body></html>`;
