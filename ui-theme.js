const { getPwaHeadTags } = require('./upgrade-middleware');
/**
 * ui-theme.js — Luxury ALLS-Style Multi-Theme Background & Colored Font Engine
 * Includes Live Ethiopian Clock & Calendar, 3-Language Switcher (Amharic / English / Sidaamu Afoo),
 * 6 Rich Portal Themes, Colored Typography Picker, and Print-Ready Layout.
 */
const { normLang, t, formatEthiopianDate } = require('./i18n');

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function getLang(req) {
    if (req.query && req.query.lang) {
        const l = normLang(req.query.lang);
        if (req.session) req.session.lang = l;
        return l;
    }
    return normLang((req.session && req.session.lang) || 'am');
}

function buildLangUrl(req, targetLang) {
    const base = (req.originalUrl || '/').split('?')[0];
    const params = new URLSearchParams(req.query || {});
    params.set('lang', targetLang);
    return `${base}?${params.toString()}`;
}

function renderLayout(req, opts) {
    opts = opts || {};
    const lang = getLang(req);
    const title = opts.title || t(lang, 'churchName');
    const user = (req.session && req.session.staff) || null;
    const ecDate = formatEthiopianDate(lang);
    const gcDate = new Date(Date.now() + 3 * 3600 * 1000).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
    const msgHtml = opts.msg ? `<div class="flash ok">✅ ${esc(opts.msg)}</div>` : '';
    const errHtml = opts.err ? `<div class="flash bad">⚠️ ${esc(opts.err)}</div>` : '';

    const roleHomeMap = {
        chairperson: '/chairperson',
        secretary: '/secretary',
        treasurer: '/treasurer',
        auditor: '/auditor',
        deacon: '/deacon',
        elders: '/elders'
    };

    const userPill = user
        ? `<a class="nav-pill gold" href="${roleHomeMap[user.role] || '/'}">👤 ${esc(user.full_name)}</a>
           <a class="nav-pill red" href="/logout">${esc(t(lang, 'logout'))}</a>`
        : `<a class="nav-pill gold" href="/login?lang=${lang}">${esc(t(lang, 'login'))}</a>`;

    return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#1e3a8a">
<link rel="icon" type="image/png" href="/public/favicon.png">
<title>${esc(title)} — ${esc(t(lang, 'branchName'))}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Ethiopic:wght@400;600;700;800;900&family=Nunito:wght@600;700;800;900&family=Outfit:wght@600;700;800;900&family=Playfair+Display:wght@700;800;900&display=swap" rel="stylesheet">
<style>
:root{
  --bg-grad: linear-gradient(135deg,#102a71 0%,#1e40af 45%,#7c2d12 100%);
  --bg-pat: radial-gradient(rgba(253,224,71,.14) 1.5px, transparent 1.5px);
  --card-bg: rgba(255,255,255,.96);
  --card-bd: rgba(253,224,71,.75);
  --text: #0f172a;
  --text2: #475569;
  --accent: #1d4ed8;
  --accent2: #d97706;
  --crimson: #dc2626;
  --emerald: #059669;
  --heading-grad: linear-gradient(90deg,#1e3a8a,#b45309,#dc2626);
  --th-bg: linear-gradient(135deg,#1e3a8a,#2563eb);
  --th-col: #ffffff;
  --font-main: 'Nunito','Noto Sans Ethiopic',system-ui,sans-serif;
}
body[data-theme="crimson"]{
  --bg-grad: linear-gradient(135deg,#450a0a 0%,#991b1b 50%,#b45309 100%);
  --card-bd: rgba(251,191,36,.8);
  --accent: #b91c1c; --accent2: #d97706;
  --heading-grad: linear-gradient(90deg,#991b1b,#d97706,#1e3a8a);
  --th-bg: linear-gradient(135deg,#991b1b,#dc2626);
}
body[data-theme="emerald"]{
  --bg-grad: linear-gradient(135deg,#022c22 0%,#065f46 50%,#0e7490 100%);
  --card-bd: rgba(110,231,183,.75);
  --accent: #047857; --accent2: #d97706;
  --heading-grad: linear-gradient(90deg,#065f46,#0e7490,#b45309);
  --th-bg: linear-gradient(135deg,#065f46,#059669);
}
body[data-theme="midnight"]{
  --bg-grad: linear-gradient(135deg,#020617 0%,#0f172a 55%,#1e1b4b 100%);
  --card-bg: rgba(15,23,42,.95);
  --card-bd: rgba(251,191,36,.75);
  --text: #f8fafc; --text2: #cbd5e1;
  --accent: #38bdf8; --accent2: #fbbf24;
  --heading-grad: linear-gradient(90deg,#fde047,#38bdf8,#f472b6);
  --th-bg: linear-gradient(135deg,#1e293b,#312e81);
}
body[data-theme="violet"]{
  --bg-grad: linear-gradient(135deg,#2e1065 0%,#6d28d9 50%,#be185d 100%);
  --card-bd: rgba(244,114,182,.75);
  --accent: #7c3aed; --accent2: #db2777;
  --heading-grad: linear-gradient(90deg,#6d28d9,#db2777,#d97706);
  --th-bg: linear-gradient(135deg,#5b21b6,#be185d);
}
body[data-theme="ivory"]{
  --bg-grad: linear-gradient(135deg,#fefce8 0%,#eff6ff 55%,#fef2f2 100%);
  --card-bg: #ffffff;
  --card-bd: #cbd5e1;
  --text: #0f172a; --text2: #475569;
  --accent: #1e3a8a; --accent2: #b45309;
  --heading-grad: linear-gradient(90deg,#1e3a8a,#b45309);
  --th-bg: linear-gradient(135deg,#1e3a8a,#1d4ed8);
}
body[data-font="outfit"]{ --font-main: 'Outfit','Noto Sans Ethiopic',sans-serif; }
body[data-font="serif"]{ --font-main: 'Playfair Display','Noto Sans Ethiopic',Georgia,serif; }
body[data-fontcol="blue"] .card, body[data-fontcol="blue"] .card td { color: #1e3a8a; }
body[data-fontcol="emerald"] .card, body[data-fontcol="emerald"] .card td { color: #064e3b; }
body[data-fontcol="crimson"] .card, body[data-fontcol="crimson"] .card td { color: #7f1d1d; }
body[data-fontcol="purple"] .card, body[data-fontcol="purple"] .card td { color: #4c1d95; }

*{box-sizing:border-box}
body{
  margin:0;min-height:100vh;font-family:var(--font-main);color:var(--text);
  background-image:var(--bg-pat),var(--bg-grad);
  background-size:28px 28px,100% 100%;
  background-attachment:fixed;
  padding-bottom:68px;
}
.eth-bar{
  background:linear-gradient(90deg,#078930 0%,#064e3b 35%,#1e3a8a 68%,#991b1b 100%);
  color:#fef08a;padding:7px 14px;font-size:12.5px;font-weight:800;
  display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;
  border-bottom:3px solid #facc15;box-shadow:0 4px 14px rgba(0,0,0,.35);
}
.eth-pill{background:rgba(0,0,0,.28);padding:4px 12px;border-radius:999px;border:1px solid rgba(254,240,138,.45);display:inline-flex;align-items:center;gap:6px}
.lang-sw{display:inline-flex;gap:4px;flex-wrap:wrap}
.lang-sw a{color:#fff;text-decoration:none;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:800;background:rgba(255,255,255,.15);border:1.5px solid rgba(255,255,255,.35)}
.lang-sw a.on{background:#facc15;color:#0f172a;border-color:#fff}

.topbar{
  max-width:1240px;margin:12px auto 0;padding:12px 16px;
  background:rgba(15,23,42,.82);backdrop-filter:blur(10px);
  border:2px solid rgba(250,204,21,.65);border-radius:22px;
  display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;
  box-shadow:0 14px 30px rgba(0,0,0,.32);color:#fff;
}
.brand{display:flex;align-items:center;gap:12px;text-decoration:none;color:#fff}
.brand img{width:62px;height:62px;border-radius:50%;background:#fff;padding:2px;border:3px solid #facc15;box-shadow:0 4px 14px rgba(0,0,0,.35)}
.brand h1{margin:0;font-size:clamp(15px,2.4vw,21px);font-weight:900;background:linear-gradient(90deg,#ffffff,#fef08a,#93c5fd);-webkit-background-clip:text;-webkit-text-fill-color:transparent;line-height:1.2}
.brand small{display:block;color:#fde68a;font-size:12.5px;font-weight:800;margin-top:2px}
.nav-acts{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.nav-pill{display:inline-flex;align-items:center;gap:5px;padding:8px 14px;border-radius:999px;text-decoration:none;font-size:13px;font-weight:800;color:#fff;background:linear-gradient(135deg,#2563eb,#1d4ed8);border:1.5px solid rgba(255,255,255,.65);box-shadow:0 4px 12px rgba(0,0,0,.25);cursor:pointer}
.nav-pill.gold{background:linear-gradient(135deg,#d97706,#b45309);color:#fff}
.nav-pill.red{background:linear-gradient(135deg,#dc2626,#991b1b)}
.nav-pill.green{background:linear-gradient(135deg,#059669,#047857)}

.wrap{max-width:1240px;margin:16px auto;padding:0 12px}
.card{
  background:var(--card-bg);border:2.5px solid var(--card-bd);border-radius:22px;
  padding:20px;margin-bottom:16px;box-shadow:0 16px 34px -10px rgba(0,0,0,.35);
}
.card h2,.card h3{
  margin:0 0 12px;font-weight:900;
  background:var(--heading-grad);-webkit-background-clip:text;-webkit-text-fill-color:transparent;
  display:inline-block;
}
.section-head{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;border-bottom:2px dashed rgba(148,163,184,.45);padding-bottom:10px;margin-bottom:14px}

.kpi-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:12px;margin-bottom:16px}
.kpi{
  padding:16px;border-radius:18px;color:#fff;position:relative;overflow:hidden;
  border:2px solid rgba(255,255,255,.55);box-shadow:0 10px 22px rgba(0,0,0,.25);
}
.kpi .lbl{font-size:12px;font-weight:800;opacity:.92;text-transform:uppercase;letter-spacing:.5px}
.kpi .val{font-size:24px;font-weight:900;margin-top:4px;line-height:1.15}
.kpi .sub{font-size:11.5px;opacity:.9;margin-top:4px;font-weight:700}
.k-blue{background:linear-gradient(135deg,#1e3a8a,#2563eb)}
.k-gold{background:linear-gradient(135deg,#b45309,#f59e0b)}
.k-green{background:linear-gradient(135deg,#065f46,#10b981)}
.k-red{background:linear-gradient(135deg,#991b1b,#ef4444)}
.k-purple{background:linear-gradient(135deg,#581c87,#9333ea)}
.k-teal{background:linear-gradient(135deg,#134e4a,#0d9488)}

.hub-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:14px}
.hub-card{
  display:flex;flex-direction:column;justify-content:space-between;
  padding:18px;border-radius:22px;text-decoration:none;color:#fff;
  border:2.5px solid rgba(255,255,255,.65);
  box-shadow:0 14px 28px rgba(0,0,0,.32);transition:transform .16s,box-shadow .16s;
  position:relative;overflow:hidden;
}
.hub-card:hover{transform:translateY(-4px);box-shadow:0 20px 36px rgba(0,0,0,.42)}
.hub-card .ic{font-size:34px;line-height:1;margin-bottom:8px}
.hub-card h3{margin:0 0 6px;font-size:17px;font-weight:900;color:#fff;-webkit-text-fill-color:#fff;background:none}
.hub-card p{margin:0 0 12px;font-size:13px;line-height:1.45;opacity:.95;font-weight:600}
.hub-card .foot{display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap}
.tag-pill{padding:4px 10px;border-radius:999px;font-size:11px;font-weight:800;background:rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.45)}

.tabs{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:14px}
.tab-btn{padding:9px 15px;border-radius:999px;border:2px solid var(--card-bd);background:rgba(30,58,138,.08);color:var(--text);font-weight:800;font-size:13px;cursor:pointer;font-family:inherit}
.tab-btn.on{background:linear-gradient(135deg,#1e3a8a,#2563eb);color:#fff;border-color:#facc15;box-shadow:0 4px 12px rgba(37,99,235,.35)}
.tab-pane{display:none}.tab-pane.on{display:block}

.grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
@media(max-width:720px){.grid2,.grid3{grid-template-columns:1fr}}

label.f{display:block;font-size:12.5px;font-weight:800;color:var(--accent);margin:8px 0 4px}
input[type=text],input[type=password],input[type=number],input[type=tel],input[type=date],input[type=url],input[type=file],select,textarea{
  width:100%;padding:10px 13px;border-radius:12px;border:2px solid #cbd5e1;
  background:#fff;color:#0f172a;font-size:14px;font-family:inherit;
}
body[data-theme="midnight"] input,body[data-theme="midnight"] select,body[data-theme="midnight"] textarea{
  background:#1e293b;color:#f8fafc;border-color:#475569;
}
input:focus,select:focus,textarea:focus{outline:none;border-color:#d97706;box-shadow:0 0 0 3px rgba(217,119,6,.22)}

.btn{
  display:inline-flex;align-items:center;justify-content:center;gap:6px;
  padding:10px 17px;border-radius:999px;border:2px solid rgba(255,255,255,.7);
  background:linear-gradient(135deg,#1d4ed8,#2563eb);color:#fff;font-weight:800;font-size:13.5px;
  text-decoration:none;cursor:pointer;font-family:inherit;box-shadow:0 5px 14px rgba(0,0,0,.2);
}
.btn.green{background:linear-gradient(135deg,#059669,#10b981)}
.btn.gold{background:linear-gradient(135deg,#b45309,#f59e0b)}
.btn.red{background:linear-gradient(135deg,#b91c1c,#ef4444)}
.btn.purple{background:linear-gradient(135deg,#6d28d9,#9333ea)}
.btn.gray{background:linear-gradient(135deg,#475569,#64748b)}
.btn.sm{padding:5px 11px;font-size:12px}

.tw{overflow-x:auto;-webkit-overflow-scrolling:touch;border-radius:14px;border:1.5px solid #cbd5e1}
table{width:100%;border-collapse:collapse;font-size:13px;min-width:560px}
th{background:var(--th-bg);color:var(--th-col);padding:10px 8px;text-align:left;font-weight:800;white-space:nowrap}
td{padding:9px 8px;border-bottom:1px solid rgba(148,163,184,.3);vertical-align:middle}
tr:nth-child(even) td{background:rgba(148,163,184,.07)}

.badge{display:inline-block;padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:800;white-space:nowrap}
.b-ok{background:#dcfce7;color:#166534}.b-warn{background:#fef3c7;color:#92400e}.b-bad{background:#fee2e2;color:#991b1b}.b-info{background:#dbeafe;color:#1e40af}.b-purp{background:#f3e8ff;color:#6b21a8}

.flash{padding:12px 16px;border-radius:14px;margin-bottom:14px;font-weight:800;font-size:14px;border:2px solid}
.flash.ok{background:#dcfce7;color:#14532d;border-color:#22c55e}
.flash.bad{background:#fee2e2;color:#7f1d1d;border-color:#ef4444}

.thumb{width:46px;height:46px;border-radius:50%;object-fit:cover;border:2px solid #d97706;background:#f1f5f9}
.verse-box{
  background:linear-gradient(135deg,rgba(30,58,138,.92),rgba(180,83,9,.9));
  color:#fff;padding:16px 20px;border-radius:20px;border:2px solid #facc15;
  text-align:center;margin-bottom:16px;box-shadow:0 12px 26px rgba(0,0,0,.3);
}
.verse-box p{margin:0;font-size:clamp(14px,2.2vw,18px);font-weight:800;color:#fef08a}
.verse-box small{display:block;margin-top:5px;color:#e2e8f0;font-weight:700}

/* Floating ALLS-Style Theme & Colored Font Switcher */
#themeFab{
  position:fixed;right:14px;bottom:14px;z-index:9999;
  padding:10px 15px;border-radius:999px;border:2px solid #facc15;
  background:linear-gradient(135deg,#1e3a8a,#7c3aed);color:#fff;font-weight:900;font-size:12.5px;
  box-shadow:0 8px 22px rgba(0,0,0,.45);cursor:pointer;
}
#themeDrawer{
  display:none;position:fixed;right:14px;bottom:62px;z-index:9999;width:290px;max-width:92vw;
  background:#0f172a;color:#fff;border:2px solid #facc15;border-radius:20px;padding:14px;
  box-shadow:0 18px 40px rgba(0,0,0,.55);
}
#themeDrawer h4{margin:0 0 8px;color:#fde047;font-size:13.5px}
.sw-row{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
.sw-btn{padding:6px 10px;border-radius:999px;border:1.5px solid rgba(255,255,255,.35);background:#1e293b;color:#fff;font-size:11.5px;font-weight:800;cursor:pointer}
.sw-btn:hover{border-color:#facc15}

@media print{
  .no-print,.eth-bar,.topbar,#themeFab,#themeDrawer,.tabs{display:none!important}
  body{background:#fff!important;color:#000!important;padding:0}
  .card{box-shadow:none;border:1px solid #cbd5e1;break-inside:avoid}
}
</style>
</head>
<body>
<div class="eth-bar no-print">
  <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
    <span class="eth-pill">🕒 <span id="ethClock">--:--:--</span> (EAT)</span>
    <span class="eth-pill">🇪🇹 ${esc(ecDate)} · 🌐 ${esc(gcDate)}</span>
  </div>
  <div class="lang-sw">
    <a class="${lang === 'am' ? 'on' : ''}" href="${esc(buildLangUrl(req, 'am'))}">🇪🇹 አማርኛ</a>
    <a class="${lang === 'en' ? 'on' : ''}" href="${esc(buildLangUrl(req, 'en'))}">🇬🇧 English</a>
    <a class="${lang === 'sid' ? 'on' : ''}" href="${esc(buildLangUrl(req, 'sid'))}">🌿 Sidaamu Afoo</a>
  </div>
</div>

<div class="topbar no-print">
  <a class="brand" href="/?lang=${lang}">
    <img src="/public/logo.png" alt="Yaye Church Logo">
    <div>
      <h1>${esc(t(lang, 'churchName'))}</h1>
      <small>✝️ ${esc(t(lang, 'branchName'))} · ${esc(t(lang, 'portalSub'))}</small>
    </div>
  </a>
  <div class="nav-acts">
    <a class="nav-pill" href="/?lang=${lang}">${esc(t(lang, 'home'))}</a>
    <a class="nav-pill green" href="/public-hub?lang=${lang}">📢 Hub</a>
    ${userPill}
  </div>
</div>

<div class="wrap">
  ${msgHtml}${errHtml}
  ${opts.body || ''}
</div>

<button type="button" id="themeFab" class="no-print" onclick="toggleThemeDrawer()">🎨 Portal Style &amp; Color</button>
<div id="themeDrawer" class="no-print">
  <h4>🎨 Background Theme (6 Styles)</h4>
  <div class="sw-row">
    <button class="sw-btn" onclick="setPTheme('royal')" style="background:#1e3a8a">💙 Royal Blue</button>
    <button class="sw-btn" onclick="setPTheme('crimson')" style="background:#991b1b">❤️ Crimson Gold</button>
    <button class="sw-btn" onclick="setPTheme('emerald')" style="background:#065f46">💚 Emerald Grace</button>
    <button class="sw-btn" onclick="setPTheme('midnight')" style="background:#0f172a">🌙 Midnight Gold</button>
    <button class="sw-btn" onclick="setPTheme('violet')" style="background:#6d28d9">💜 Violet Rose</button>
    <button class="sw-btn" onclick="setPTheme('ivory')" style="background:#fef3c7;color:#0f172a">☀️ Warm Ivory</button>
  </div>
  <h4>🔤 Font Style &amp; Text Color</h4>
  <div class="sw-row">
    <button class="sw-btn" onclick="setPFont('nunito')">Nunito</button>
    <button class="sw-btn" onclick="setPFont('outfit')">Outfit</button>
    <button class="sw-btn" onclick="setPFont('serif')">Classic Serif</button>
  </div>
  <div class="sw-row">
    <button class="sw-btn" onclick="setPFCol('default')">Default</button>
    <button class="sw-btn" style="color:#93c5fd" onclick="setPFCol('blue')">Blue</button>
    <button class="sw-btn" style="color:#6ee7b7" onclick="setPFCol('emerald')">Emerald</button>
    <button class="sw-btn" style="color:#fca5a5" onclick="setPFCol('crimson')">Crimson</button>
    <button class="sw-btn" style="color:#d8b4fe" onclick="setPFCol('purple')">Purple</button>
  </div>
</div>

<script>
(function(){
  function tick(){
    try{
      var d=new Date(Date.now()+3*3600*1000);
      var h=d.getUTCHours(),m=String(d.getUTCMinutes()).padStart(2,'0'),s=String(d.getUTCSeconds()).padStart(2,'0');
      var ethH=((h+6)%12)||12;
      var el=document.getElementById('ethClock');
      if(el) el.textContent=ethH+':'+m+':'+s;
    }catch(e){}
  }
  tick(); setInterval(tick,1000);
  try{
    var st=localStorage.getItem('ymec_theme')||'royal';
    var fn=localStorage.getItem('ymec_font')||'nunito';
    var fc=localStorage.getItem('ymec_fcol')||'default';
    document.body.setAttribute('data-theme',st);
    document.body.setAttribute('data-font',fn);
    document.body.setAttribute('data-fontcol',fc);
  }catch(e){}
})();
function toggleThemeDrawer(){var d=document.getElementById('themeDrawer');d.style.display=d.style.display==='block'?'none':'block';}
function setPTheme(v){document.body.setAttribute('data-theme',v);try{localStorage.setItem('ymec_theme',v);}catch(e){}}
function setPFont(v){document.body.setAttribute('data-font',v);try{localStorage.setItem('ymec_font',v);}catch(e){}}
function setPFCol(v){document.body.setAttribute('data-fontcol',v);try{localStorage.setItem('ymec_fcol',v);}catch(e){}}
function openTab(group,id,btn){
  document.querySelectorAll('[data-tgrp="'+group+'"]').forEach(function(p){p.classList.remove('on');});
  document.querySelectorAll('[data-tbtn="'+group+'"]').forEach(function(b){b.classList.remove('on');});
  var t=document.getElementById(id); if(t) t.classList.add('on');
  if(btn) btn.classList.add('on');
}
function copyText(txt,btn){
  try{navigator.clipboard.writeText(txt);}catch(e){}
  if(btn){var o=btn.textContent;btn.textContent='✅ Copied!';setTimeout(function(){btn.textContent=o;},1800);}
}
</script>
</body></html>`;
}

module.exports = { esc, money, getLang, renderLayout };
