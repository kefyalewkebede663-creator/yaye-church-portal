/**
 * upgrade-middleware.js — Trilingual Inline 20-Feature Engine + Ethiopian Calendar CSV Export
 */
const { getActiveLang, L, getEthiopianNow, formatRecordEthDateTime, renderLangSwitcherBar } = require('./trilingual-ethiopian');

const PREMIUM_CSS = "@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Ethiopic:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');\n\nbody {\n  font-family: 'Noto Sans Ethiopic', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif !important;\n  padding-bottom: 86px !important;\n}\nhtml.yaye-dark body { background: #060b16 !important; background-image: none !important; color: #f8fafc !important; }\nhtml.yaye-light body { background: #eef2f7 !important; background-image: none !important; color: #0f172a !important; }\n\n.yaye-ticker-bar {\n  background: linear-gradient(90deg, #0b192c, #1e3a8a, #0b192c) !important;\n  color: #fef9c3 !important;\n  border: 1px solid rgba(212, 175, 55, 0.6) !important;\n  font-size: 0.84rem !important; font-weight: 600 !important;\n  padding: 8px 12px !important; display: flex !important; align-items: center !important; gap: 10px !important;\n  overflow: hidden !important; border-radius: 14px !important; margin: 10px 0 14px !important;\n  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.28) !important;\n}\n.yaye-ticker-badge {\n  background: linear-gradient(135deg, #d4af37, #f59e0b) !important; color: #0b192c !important;\n  font-weight: 800 !important; padding: 3px 10px !important; border-radius: 999px !important;\n  font-size: 0.72rem !important; white-space: nowrap !important; flex-shrink: 0 !important;\n}\n.yaye-ticker-track { overflow: hidden !important; white-space: nowrap !important; flex: 1 !important; }\n.yaye-ticker-text { display: inline-block !important; padding-left: 100% !important; color: #fef9c3 !important; animation: yaye-marquee 24s linear infinite !important; }\n.yaye-ticker-bar:hover .yaye-ticker-text { animation-play-state: paused !important; }\n@keyframes yaye-marquee { 0% { transform: translateX(0); } 100% { transform: translateX(-100%); } }\n\n.yaye-hero-wrap {\n  position: relative !important;\n  background: linear-gradient(135deg, #0b192c 0%, #1e3a8a 55%, #14532d 100%) !important;\n  color: #ffffff !important; border: 1px solid rgba(212, 175, 55, 0.55) !important;\n  border-radius: 22px !important; padding: 20px 18px 52px !important; margin-bottom: 16px !important;\n  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.35) !important; overflow: hidden !important;\n}\n.yaye-hero-wave { position: absolute !important; bottom: 0 !important; left: 0 !important; width: 100% !important; height: 36px !important; pointer-events: none !important; display: block !important; }\n.yaye-hero-wave path { fill: rgba(255, 255, 255, 0.14) !important; }\n.yaye-hero-top { display: flex !important; align-items: center !important; justify-content: space-between !important; gap: 12px !important; flex-wrap: wrap !important; }\n.yaye-hero-brand { display: flex !important; align-items: center !important; gap: 12px !important; }\n.yaye-crest-ring {\n  width: 66px !important; height: 66px !important; min-width: 66px !important; max-width: 66px !important;\n  border-radius: 50% !important; padding: 3px !important;\n  background: conic-gradient(from 0deg, #d4af37, #fef08a, #b45309, #d4af37) !important;\n  box-shadow: 0 0 18px rgba(212, 175, 55, 0.65) !important;\n  display: flex !important; align-items: center !important; justify-content: center !important; overflow: hidden !important; flex-shrink: 0 !important;\n}\n.yaye-crest-ring img { width: 60px !important; height: 60px !important; max-width: 60px !important; max-height: 60px !important; border-radius: 50% !important; object-fit: cover !important; background: #ffffff !important; display: block !important; }\n.yaye-hero-title { margin: 0 !important; font-size: 1.18rem !important; font-weight: 800 !important; color: #ffffff !important; line-height: 1.35 !important; }\n.yaye-hero-sub { margin: 3px 0 0 !important; color: #fde68a !important; font-size: 0.8rem !important; }\n.yaye-hero-actions { display: flex !important; align-items: center !important; gap: 7px !important; flex-wrap: wrap !important; margin-top: 12px !important; }\n.yaye-glass-btn {\n  background: rgba(255, 255, 255, 0.16) !important; backdrop-filter: blur(10px) !important;\n  border: 1px solid rgba(255, 255, 255, 0.34) !important; color: #ffffff !important;\n  padding: 7px 12px !important; border-radius: 999px !important; font-size: 0.78rem !important; font-weight: 700 !important;\n  cursor: pointer !important; display: inline-flex !important; align-items: center !important; gap: 5px !important;\n  text-decoration: none !important; line-height: 1.2 !important; transition: transform 0.2s ease, background 0.2s ease !important;\n}\n.yaye-glass-btn:hover { background: rgba(255, 255, 255, 0.28) !important; transform: translateY(-2px) !important; }\n.yaye-gold-btn { background: linear-gradient(135deg, #d4af37, #f59e0b) !important; color: #0b192c !important; border: none !important; }\n.yaye-verse-glass { margin-top: 14px !important; background: rgba(255, 255, 255, 0.12) !important; border: 1px solid rgba(255, 255, 255, 0.22) !important; border-left: 4px solid #d4af37 !important; border-radius: 14px !important; padding: 11px 14px !important; color: #ffffff !important; }\n.yaye-verse-tag { font-size: 0.7rem !important; font-weight: 800 !important; letter-spacing: 0.6px !important; color: #fef08a !important; text-transform: uppercase !important; margin-bottom: 4px !important; }\n.yaye-countdown-bar { margin-top: 12px !important; display: flex !important; align-items: center !important; justify-content: space-between !important; gap: 10px !important; flex-wrap: wrap !important; background: rgba(7, 17, 34, 0.62) !important; border: 1px solid rgba(212, 175, 55, 0.45) !important; border-radius: 14px !important; padding: 10px 12px !important; color: #ffffff !important; }\n.yaye-countdown-boxes { display: flex !important; gap: 7px !important; }\n.yaye-cd-unit { background: rgba(255, 255, 255, 0.14) !important; border: 1px solid rgba(255, 255, 255, 0.18) !important; border-radius: 10px !important; padding: 5px 9px !important; text-align: center !important; min-width: 48px !important; }\n.yaye-cd-num { display: block !important; font-size: 1rem !important; font-weight: 800 !important; color: #fef08a !important; line-height: 1.1 !important; }\n.yaye-cd-lbl { display: block !important; font-size: 0.65rem !important; color: #e2e8f0 !important; margin-top: 2px !important; }\n.yaye-stats-row { display: grid !important; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)) !important; gap: 10px !important; margin-bottom: 16px !important; }\n.yaye-stat-card { background: rgba(11, 25, 44, 0.82) !important; backdrop-filter: blur(12px) !important; border: 1px solid rgba(212, 175, 55, 0.45) !important; border-top: 3px solid #d4af37 !important; border-radius: 15px !important; padding: 12px 8px !important; text-align: center !important; box-shadow: 0 8px 20px rgba(0, 0, 0, 0.25) !important; }\nhtml.yaye-light .yaye-stat-card { background: #ffffff !important; }\n.yaye-stat-val { font-size: 1.4rem !important; font-weight: 800 !important; color: #fef08a !important; line-height: 1.2 !important; }\nhtml.yaye-light .yaye-stat-val { color: #1e3a8a !important; }\n.yaye-stat-lbl { font-size: 0.72rem !important; color: #e2e8f0 !important; margin-top: 3px !important; font-weight: 600 !important; }\nhtml.yaye-light .yaye-stat-lbl { color: #475569 !important; }\n.yaye-cross-divider { display: flex !important; align-items: center !important; justify-content: center !important; gap: 12px !important; margin: 14px 0 18px !important; color: #d4af37 !important; }\n.yaye-cross-divider::before, .yaye-cross-divider::after { content: '' !important; flex: 1 !important; height: 1px !important; background: linear-gradient(90deg, transparent, rgba(212, 175, 55, 0.8), transparent) !important; }\n.yaye-cross-icon { font-size: 0.95rem !important; font-weight: 800 !important; padding: 3px 11px !important; border-radius: 999px !important; background: rgba(212, 175, 55, 0.22) !important; border: 1px solid rgba(212, 175, 55, 0.55) !important; color: #fef08a !important; }\n.hub-card { border-radius: 18px !important; border: 1px solid rgba(255, 255, 255, 0.28) !important; box-shadow: 0 12px 26px rgba(0, 0, 0, 0.22) !important; transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.25s ease !important; }\n.hub-card:hover { transform: translateY(-6px) scale(1.015) !important; box-shadow: 0 20px 38px rgba(0, 0, 0, 0.36), 0 0 0 2px rgba(212, 175, 55, 0.75) !important; }\n.yaye-glass-card { background: rgba(255, 255, 255, 0.95) !important; color: #0f172a !important; border: 1px solid rgba(212, 175, 55, 0.38) !important; border-radius: 18px !important; box-shadow: 0 12px 28px rgba(0, 0, 0, 0.2) !important; padding: 18px !important; margin-bottom: 16px !important; }\nhtml.yaye-dark .yaye-glass-card { background: rgba(15, 23, 42, 0.94) !important; color: #f8fafc !important; }\n.yaye-pill { display: inline-flex !important; align-items: center !important; gap: 5px !important; padding: 4px 12px !important; border-radius: 999px !important; font-size: 0.78rem !important; font-weight: 700 !important; }\n.yaye-pill-green { background: #dcfce7 !important; color: #166534 !important; border: 1px solid #86efac !important; }\n.yaye-pill-gold  { background: #fef9c3 !important; color: #854d0e !important; border: 1px solid #fde047 !important; }\n.yaye-pill-blue  { background: #dbeafe !important; color: #1e40af !important; border: 1px solid #93c5fd !important; }\n.yaye-pill-red   { background: #fee2e2 !important; color: #991b1b !important; border: 1px solid #fca5a5 !important; }\n.yaye-mobile-nav {\n  position: fixed !important; bottom: 10px !important; left: 10px !important; right: 10px !important; z-index: 9990 !important;\n  display: flex !important; justify-content: space-around !important; align-items: center !important;\n  background: rgba(11, 25, 44, 0.96) !important; backdrop-filter: blur(14px) !important;\n  border: 1px solid rgba(212, 175, 55, 0.6) !important; border-radius: 999px !important; padding: 7px 6px !important;\n  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.5) !important;\n}\n@media (min-width: 900px) { .yaye-mobile-nav { display: none !important; } }\n.yaye-mobile-nav a { color: #e2e8f0 !important; text-decoration: none !important; font-size: 0.7rem !important; font-weight: 700 !important; display: flex !important; flex-direction: column !important; align-items: center !important; gap: 2px !important; padding: 4px 10px !important; border-radius: 999px !important; }\n.yaye-mobile-nav a.active { background: rgba(212, 175, 55, 0.28) !important; color: #fef08a !important; }\nbutton[onclick*=\"theme\"], button[id*=\"style\"], .theme-btn, .style-btn, #themeFab { bottom: 76px !important; }\n#yaye-toast-container { position: fixed !important; top: 16px !important; right: 16px !important; z-index: 99999 !important; display: flex !important; flex-direction: column !important; gap: 8px !important; }\n.yaye-toast { background: #0b192c !important; color: #ffffff !important; border: 1px solid rgba(212, 175, 55, 0.55) !important; border-left: 4px solid #22c55e !important; padding: 11px 16px !important; border-radius: 12px !important; box-shadow: 0 12px 28px rgba(0, 0, 0, 0.35) !important; font-size: 0.86rem !important; font-weight: 600 !important; }\n.yaye-id-card { width: 340px !important; max-width: 100% !important; border-radius: 18px !important; overflow: hidden !important; border: 2px solid #d4af37 !important; background: linear-gradient(155deg, #ffffff 65%, #eff6ff 100%) !important; color: #0f172a !important; box-shadow: 0 14px 32px rgba(15, 23, 42, 0.25) !important; margin: 16px auto !important; }\n.yaye-cert-frame { max-width: 780px !important; margin: 20px auto !important; padding: 32px !important; background: #fffdf7 !important; color: #1e293b !important; border: 8px double #b45309 !important; outline: 2px solid #d4af37 !important; outline-offset: -14px !important; border-radius: 8px !important; text-align: center !important; }\n.btn-primary { background: linear-gradient(135deg, #1e3a8a, #2563eb) !important; color: #fff !important; border: none !important; padding: 9px 16px !important; border-radius: 10px !important; font-weight: 700 !important; cursor: pointer !important; }\n.btn-success { background: linear-gradient(135deg, #15803d, #16a34a) !important; color: #fff !important; border: none !important; padding: 9px 16px !important; border-radius: 10px !important; font-weight: 700 !important; cursor: pointer !important; }\n@media print {\n  @page { size: A4; margin: 12mm; }\n  body { background: #fff !important; color: #000 !important; padding-bottom: 0 !important; }\n  .no-print, .yaye-mobile-nav, #yaye-toast-container, .yaye-ticker-bar, .yaye-lang-bar, button { display: none !important; }\n}\n";
const PREMIUM_JS = "(function () {\n  if (window.__yayePremiumLoaded) return;\n  window.__yayePremiumLoaded = true;\n\n  function detectLang() {\n    var p = new URLSearchParams(window.location.search).get('lang');\n    if (p === 'en' || p === 'sid' || p === 'am') return p;\n    var m = document.cookie.match(/yaye_lang=(am|en|sid)/);\n    return m ? m[1] : 'am';\n  }\n  var activeLang = detectLang();\n\n  if ('serviceWorker' in navigator) {\n    window.addEventListener('load', function () {\n      navigator.serviceWorker.register('/sw.js').catch(function () {});\n    });\n  }\n\n  var deferredPrompt = null;\n  window.addEventListener('beforeinstallprompt', function (e) {\n    e.preventDefault();\n    deferredPrompt = e;\n    var btn = document.getElementById('yaye-pwa-install-btn');\n    if (btn) {\n      btn.style.display = 'inline-flex';\n      btn.onclick = function () {\n        if (!deferredPrompt) return;\n        deferredPrompt.prompt();\n        deferredPrompt.userChoice.then(function () { deferredPrompt = null; btn.style.display = 'none'; });\n      };\n    }\n  });\n\n  var savedTheme = localStorage.getItem('yaye-theme');\n  if (savedTheme === 'dark') document.documentElement.classList.add('yaye-dark');\n  if (savedTheme === 'light') document.documentElement.classList.add('yaye-light');\n\n  window.showYayeToast = function (msg, borderColor) {\n    var container = document.getElementById('yaye-toast-container');\n    if (!container) {\n      container = document.createElement('div');\n      container.id = 'yaye-toast-container';\n      document.body.appendChild(container);\n    }\n    var toast = document.createElement('div');\n    toast.className = 'yaye-toast';\n    toast.style.borderLeftColor = borderColor || '#22c55e';\n    toast.textContent = msg;\n    container.appendChild(toast);\n    setTimeout(function () { toast.remove(); }, 3400);\n  };\n\n  window.toggleYayeTheme = function () {\n    var html = document.documentElement;\n    if (html.classList.contains('yaye-dark')) {\n      html.classList.remove('yaye-dark'); html.classList.add('yaye-light');\n      localStorage.setItem('yaye-theme', 'light');\n      window.showYayeToast(activeLang === 'en' ? '\u2600\ufe0f Light Mode Enabled' : (activeLang === 'sid' ? '\u2600\ufe0f Xawishshu Gara' : '\u2600\ufe0f \u1265\u122d\u1203\u1295 \u1308\u133d\u1273 \u1260\u122d\u1277\u120d'));\n    } else if (html.classList.contains('yaye-light')) {\n      html.classList.remove('yaye-light'); localStorage.removeItem('yaye-theme');\n      window.showYayeToast(activeLang === 'en' ? '\ud83d\udd35 Default Church Blue' : (activeLang === 'sid' ? '\ud83d\udd35 Umi Gara' : '\ud83d\udd35 \u1290\u1263\u122a \u1230\u121b\u12eb\u12ca \u1308\u133d\u1273'));\n    } else {\n      html.classList.add('yaye-dark'); localStorage.setItem('yaye-theme', 'dark');\n      window.showYayeToast(activeLang === 'en' ? '\ud83c\udf19 Dark Mode Enabled' : (activeLang === 'sid' ? '\ud83c\udf19 Tunsichu Gara' : '\ud83c\udf19 \u1328\u1208\u121b \u1308\u133d\u1273 \u1260\u122d\u1277\u120d'));\n    }\n  };\n\n  function runCounters() {\n    document.querySelectorAll('[data-count]').forEach(function (el) {\n      var target = parseInt(el.getAttribute('data-count'), 10) || 0;\n      var start = performance.now();\n      function step(now) {\n        var p = Math.min((now - start) / 850, 1);\n        el.textContent = Math.floor(p * target).toLocaleString();\n        if (p < 1) requestAnimationFrame(step);\n        else el.textContent = target.toLocaleString();\n      }\n      requestAnimationFrame(step);\n    });\n  }\n\n  function startCountdown() {\n    if (!document.getElementById('yaye-countdown')) return;\n    function update() {\n      var now = new Date();\n      var target = new Date(now);\n      var diffDays = (7 - now.getDay()) % 7;\n      target.setDate(now.getDate() + (diffDays === 0 && now.getHours() >= 9 ? 7 : diffDays));\n      target.setHours(9, 0, 0, 0);\n      var diff = Math.max(0, target - now);\n      var set = function (id, v) { var e = document.getElementById(id); if (e) e.textContent = String(v).padStart(2, '0'); };\n      set('cd-days', Math.floor(diff / 86400000));\n      set('cd-hours', Math.floor((diff % 86400000) / 3600000));\n      set('cd-mins', Math.floor((diff % 3600000) / 60000));\n      set('cd-secs', Math.floor((diff % 60000) / 1000));\n    }\n    update();\n    setInterval(update, 1000);\n  }\n\n  window.prayForRequest = async function (id, btn) {\n    try {\n      btn.disabled = true;\n      var res = await fetch('/api/pray/' + id, { method: 'POST' });\n      var data = await res.json();\n      if (data && typeof data.prayed_count !== 'undefined') {\n        var lbl = activeLang === 'en' ? '\ud83d\ude4f Prayed' : (activeLang === 'sid' ? '\ud83d\ude4f Huuccoommo' : '\ud83d\ude4f \u12a0\u1265\u122c \u1338\u120d\u12eb\u1208\u1201');\n        btn.innerHTML = lbl + ' (' + data.prayed_count + ')';\n        window.showYayeToast(activeLang === 'en' ? '\ud83d\ude4f Prayer recorded! God bless you.' : (activeLang === 'sid' ? '\ud83d\ude4f Huucatto borreessantino!' : '\ud83d\ude4f \u1338\u120e\u1275\u12ce \u1270\u1218\u12dd\u130d\u1267\u120d!'));\n      }\n    } catch (_) { btn.disabled = false; }\n  };\n\n  function injectMobileNav() {\n    if (document.querySelector('.yaye-mobile-nav')) return;\n    var p = window.location.pathname;\n    var Lbl = activeLang === 'en'\n      ? { home: 'Home', hub: 'Hub', pray: 'Prayer', gift: 'Give', staff: 'Staff' }\n      : (activeLang === 'sid'\n        ? { home: 'Minu', hub: 'Egensiisa', pray: 'Huucatto', gift: 'Aatto', staff: 'Massaago' }\n        : { home: '\u1218\u1290\u123b', hub: '\u121b\u1235\u1273\u12c8\u1242\u12eb', pray: '\u1338\u120e\u1275', gift: '\u1235\u1326\u1273', staff: '\u1218\u122a\u12ce\u127d' });\n    var q = '?lang=' + activeLang;\n    var nav = document.createElement('nav');\n    nav.className = 'yaye-mobile-nav no-print';\n    nav.innerHTML =\n      '<a href=\"/' + q + '\" class=\"' + (p === '/' ? 'active' : '') + '\">\ud83c\udfe0<span>' + Lbl.home + '</span></a>' +\n      '<a href=\"/public-hub' + q + '\" class=\"' + (p.startsWith('/public-hub') ? 'active' : '') + '\">\ud83d\udce2<span>' + Lbl.hub + '</span></a>' +\n      '<a href=\"/prayer-wall' + q + '\" class=\"' + (p.startsWith('/prayer-wall') ? 'active' : '') + '\">\ud83d\ude4f<span>' + Lbl.pray + '</span></a>' +\n      '<a href=\"/special-gifts' + q + '\" class=\"' + (p.startsWith('/special-gifts') ? 'active' : '') + '\">\ud83c\udf81<span>' + Lbl.gift + '</span></a>' +\n      '<a href=\"/login' + q + '\" class=\"' + (p.startsWith('/login') ? 'active' : '') + '\">\ud83d\udd10<span>' + Lbl.staff + '</span></a>';\n    document.body.appendChild(nav);\n  }\n\n  function initAll() {\n    runCounters();\n    startCountdown();\n    injectMobileNav();\n    var params = new URLSearchParams(window.location.search);\n    if (params.get('saved') || params.get('ok')) {\n      window.showYayeToast(activeLang === 'en' ? '\u2705 Saved successfully!' : (activeLang === 'sid' ? '\u2705 Garunni maareessamino!' : '\u2705 \u1218\u1228\u1303\u12ce \u1260\u1270\u1233\u12ab \u1201\u1294\u1273 \u1270\u1218\u12dd\u130d\u1267\u120d!'));\n    }\n  }\n\n  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', initAll);\n  else initAll();\n})();\n";
const MANIFEST_JSON = "{\n  \"name\": \"Ethiopia Misgana Evangelical Church - Yaye Local Church Portal\",\n  \"short_name\": \"Yaye Church\",\n  \"start_url\": \"/\",\n  \"display\": \"standalone\",\n  \"background_color\": \"#0b192c\",\n  \"theme_color\": \"#1e3a8a\",\n  \"icons\": [{ \"src\": \"/logo.png\", \"sizes\": \"192x192\", \"type\": \"image/png\" }]\n}";
const SW_JS = "const CACHE_NAME = 'yaye-church-v30-eth-3lang';\nself.addEventListener('install', () => { self.skipWaiting(); });\nself.addEventListener('activate', (e) => {\n  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))));\n  self.clients.claim();\n});\nself.addEventListener('fetch', (e) => {\n  if (e.request.method !== 'GET') return;\n  e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));\n});\n";

async function sendTelegramAlert(message) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID;
  if (!token || !chatId) return false;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: `⛪ *Yaye Church Portal*\n${message}`, parse_mode: 'Markdown' })
    });
    return true;
  } catch (_) { return false; }
}

function getPwaHeadTags() {
  return `
    <!-- yaye-premium-injected -->
    <meta name="theme-color" content="#0b192c" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <link rel="manifest" href="/manifest.json" />
    <style id="yaye-premium-inline-css">${PREMIUM_CSS}</style>
    <script id="yaye-premium-inline-js">${PREMIUM_JS}</script>
  `;
}

function renderPublicHeroBanner(options = {}) {
  const lang = options.lang || 'am';
  const verse = options.verse || L(lang,
    '«እግዚአብሔር እረኛዬ ነው፥ የሚያሳጣኝም የለም።» — መዝሙር 23:1',
    '"The LORD is my shepherd; I shall not want." — Psalm 23:1',
    '"Kaaliiqi allaalaanchiyaati; mitturino dibannoe." — Faarso 23:1'
  );
  const ticker = options.ticker || L(lang,
    'እንኳን ወደ ያዬ አጥቢያ ቤተክርስቲያን ዲጂታል ፖርታል በደህና መጡ! እሁድ ጠዋት 3:00 ዋና አምልኮ • ረቡዕ ማታ 11:00 የጸሎት ፕሮግራም • ቅዳሜ ከሰዓት 8:00 ወጣቶችና መዘምራን',
    'Welcome to Ethiopia Misgana Evangelical Church — Yaye Local Church Portal! Sunday Worship 9:00 AM • Wednesday Prayer 5:00 PM • Saturday Youth & Choir 2:00 PM',
    'Itiyophiyu Galatu Wongelawite Beetete Kiristaane — Yaye Axxibiya keerunni daggini! Sambata Soodo 3:00 Magansi\'ra • Roowe 11:00 Huucatto • Qidaame 8:00 Wedella'
  );
  const stats = options.stats || null;

  const statsHtml = stats ? `
    <div class="yaye-stats-row">
      <div class="yaye-stat-card"><div class="yaye-stat-val" data-count="${stats.members || 0}">${stats.members || 0}</div><div class="yaye-stat-lbl">${L(lang, 'ጠቅላላ አባላት', 'Total Members', 'Xaphooma Miilla')}</div></div>
      <div class="yaye-stat-card"><div class="yaye-stat-val" data-count="${stats.prayers || 0}">${stats.prayers || 0}</div><div class="yaye-stat-lbl">${L(lang, 'የጸሎት ጥያቄዎች', 'Prayer Requests', 'Huucatto Xa\'mo')}</div></div>
      <div class="yaye-stat-card"><div class="yaye-stat-val" data-count="${stats.announcements || 0}">${stats.announcements || 0}</div><div class="yaye-stat-lbl">${L(lang, 'ማስታወቂያዎች', 'Announcements', 'Egensiissa')}</div></div>
    </div>
  ` : '';

  return `
    <style>${PREMIUM_CSS}</style>

    <div class="yaye-ticker-bar no-print">
      <span class="yaye-ticker-badge">📢 ${L(lang, 'መልዕክት', 'Notice', 'Egensiisa')}</span>
      <div class="yaye-ticker-track"><span class="yaye-ticker-text">${ticker}</span></div>
    </div>

    <section class="yaye-hero-wrap">
      <div class="yaye-hero-top">
        <div class="yaye-hero-brand">
          <div class="yaye-crest-ring" style="width:66px;height:66px;border-radius:50%;overflow:hidden;flex-shrink:0;">
            <img src="/logo.png" alt="Yaye Church Logo" style="width:60px;height:60px;max-width:60px;max-height:60px;border-radius:50%;object-fit:cover;display:block;" onerror="this.style.display='none'" />
          </div>
          <div>
            <h1 class="yaye-hero-title">${L(lang,
              'የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን — ያዬ አጥቢያ',
              'Ethiopia Misgana Evangelical Church — Yaye Local Church',
              'Itiyophiyu Galatu Wongelawite Beetete Kiristaane — Yaye Axxibiya'
            )}</h1>
            <p class="yaye-hero-sub">${L(lang,
              'ባለ 10 ዳሽቦርድ ዘመናዊ የቤተክርስቲያን አስተዳደር ፖርታል',
              '10-Dashboard Digital Church Management & Ministry Portal',
              '10 Daashiboordete Yaye Axxibiya Beetete Kiristaane Poortaale'
            )}</p>
          </div>
        </div>
      </div>

      <div class="yaye-hero-actions no-print">
        <button type="button" class="yaye-glass-btn" onclick="toggleYayeTheme()">🌓 ${L(lang, 'ገጽታ ቀይር', 'Theme', 'Gara Soorri')}</button>
        <a href="/prayer-wall?lang=${lang}" class="yaye-glass-btn">🙏 ${L(lang, 'የጸሎት ግድግዳ', 'Prayer Wall', 'Huucatto Girgidda')}</a>
        <a href="/certificate?lang=${lang}" class="yaye-glass-btn">📜 ${L(lang, 'ሰርተፊኬት', 'Certificate', 'Sartifikeete')}</a>
        <a href="/member-card/YAYE-2026-001?lang=${lang}" class="yaye-glass-btn">🪪 ${L(lang, 'ዲጂታል ID', 'Digital ID', 'Dijitaale ID')}</a>
        <button id="yaye-pwa-install-btn" type="button" class="yaye-glass-btn yaye-gold-btn" style="display:none;">📲 ${L(lang, 'አፕ ጫን', 'Install App', 'Appi Qiniissi')}</button>
      </div>

      <div class="yaye-verse-glass">
        <div class="yaye-verse-tag">✝️ ${L(lang, 'የዕለቱ የመጽሐፍ ቅዱስ ጥቅስ', 'Verse of the Day', 'Techo Barra Qullaawu Maxaafi Qaale')}</div>
        <div style="font-size:0.96rem;line-height:1.5;color:#ffffff;">${verse}</div>
      </div>

      <div id="yaye-countdown" class="yaye-countdown-bar no-print">
        <div style="font-weight:700;font-size:0.84rem;color:#ffffff;">⏳ ${L(lang, 'እስከ መጪው የእሁድ ጠዋት አምልኮ የቀረው ጊዜ፦', 'Countdown to Next Sunday Worship:', 'Dagganno Sambata Magansi\'ra Geeshsha Gate:'))}</div>
        <div class="yaye-countdown-boxes">
          <div class="yaye-cd-unit"><span class="yaye-cd-num" id="cd-days">00</span><span class="yaye-cd-lbl">${L(lang, 'ቀን', 'Days', 'Barra')}</span></div>
          <div class="yaye-cd-unit"><span class="yaye-cd-num" id="cd-hours">00</span><span class="yaye-cd-lbl">${L(lang, 'ሰዓት', 'Hrs', 'Saate')}</span></div>
          <div class="yaye-cd-unit"><span class="yaye-cd-num" id="cd-mins">00</span><span class="yaye-cd-lbl">${L(lang, 'ደቂቃ', 'Min', 'Daqiqa')}</span></div>
          <div class="yaye-cd-unit"><span class="yaye-cd-num" id="cd-secs">00</span><span class="yaye-cd-lbl">${L(lang, 'ሰከንድ', 'Sec', 'Sakonde')}</span></div>
        </div>
      </div>

      <svg class="yaye-hero-wave" viewBox="0 0 1440 80" preserveAspectRatio="none" style="position:absolute;bottom:0;left:0;width:100%;height:36px;">
        <path fill="rgba(255,255,255,0.14)" d="M0,40 C360,90 1080,-10 1440,40 L1440,80 L0,80 Z"></path>
      </svg>
    </section>

    ${statsHtml}
    <div class="yaye-cross-divider"><span class="yaye-cross-icon">✝</span></div>
    <script>${PREMIUM_JS}</script>
  `;
}

function attachUpgradeRoutes(app, ctx = {}) {
  const { q, qOne } = ctx;

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    const origSend = res.send.bind(res);
    res.send = function (body) {
      if (typeof body === 'string' && body.includes('</head>') && !body.includes('yaye-premium-injected')) {
        body = body.replace('</head>', `${getPwaHeadTags()}\n</head>`);
      }
      return origSend(body);
    };
    next();
  });

  app.get('/premium-design.css', (req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.type('text/css; charset=utf-8').send(PREMIUM_CSS); });
  app.get('/premium-app.js', (req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.type('application/javascript; charset=utf-8').send(PREMIUM_JS); });
  app.get('/manifest.json', (req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.type('application/manifest+json; charset=utf-8').send(MANIFEST_JSON); });
  app.get('/sw.js', (req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.type('application/javascript; charset=utf-8').send(SW_JS); });

  app.get('/health', (req, res) => {
    const now = getEthiopianNow();
    res.status(200).json({ status: 'ok', service: 'yaye-church-portal', ethDate: now.dateEn, ethTime: now.timeEn, version: 'eth-3lang-v3', timestamp: new Date().toISOString() });
  });

  // Interactive Prayer Wall (Trilingual)
  app.get('/prayer-wall', async (req, res) => {
    const lang = getActiveLang(req);
    let items = [];
    if (q) {
      try {
        await q('ALTER TABLE elders_requests ADD COLUMN IF NOT EXISTS prayed_count INT DEFAULT 1');
        items = await q('SELECT id, requester_name, request_type, details, COALESCE(prayed_count, 1) AS prayed_count FROM elders_requests ORDER BY id DESC LIMIT 30');
      } catch (_) {}
    }
    const cards = items.length
      ? items.map(r => `
          <div class="yaye-glass-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <strong>🙏 ${String(r.requester_name || 'Member').replace(/</g, '&lt;')}</strong>
              <span class="yaye-pill yaye-pill-blue">${String(r.request_type || L(lang,'የጸሎት ጥያቄ','Prayer Request','Huucatto')).replace(/</g, '&lt;')}</span>
            </div>
            <p style="margin:10px 0 14px;line-height:1.6;">${String(r.details || '').replace(/</g, '&lt;')}</p>
            <button type="button" onclick="prayForRequest(${r.id}, this)" class="btn-primary" style="border-radius:999px;">
              🙏 ${L(lang, 'አብሬ ጸልያለሁ', 'I Prayed', 'Anino Huuccoommo')} (${r.prayed_count || 1})
            </button>
          </div>
        `).join('')
      : `<div class="yaye-glass-card" style="text-align:center;">${L(lang, 'እስካሁን የጸሎት ጥያቄ የለም።', 'No prayer requests yet.', 'Xa geeshsha huucatto xa\'mo dino.')} <a href="/elders-request?lang=${lang}">${L(lang, 'አዲስ ላክ', 'Submit one', 'Haaro soyi')}</a></div>`;

    res.send(`<!DOCTYPE html>
<html lang="${lang}">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>${L(lang, 'የጸሎት ግድግዳ', 'Prayer Wall', 'Huucatto Girgidda')}</title></head>
<body style="background:#0f2454;color:#fff;max-width:900px;margin:0 auto;padding:16px;">
  ${renderLangSwitcherBar(req, lang)}
  ${renderPublicHeroBanner({ lang })}
  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:8px;">
    <h2 style="margin:0;">🙏 ${L(lang, 'የምዕመናን የጸሎት ግድግዳ', 'Interactive Prayer Wall', 'Amma\'naanote Huucatto Girgidda')}</h2>
    <a href="/elders-request?lang=${lang}" class="yaye-pill yaye-pill-gold" style="text-decoration:none;">+ ${L(lang, 'የጸሎት ጥያቄ ላክ', 'Send Prayer Request', 'Huucatto Soyi')}</a>
  </div>
  ${cards}
  <div style="margin-top:18px;"><a href="/?lang=${lang}" style="color:#fef08a;font-weight:700;">&larr; ${L(lang, 'ወደ ዋናው ገጽ ተመለስ', 'Back to Home', 'Umi Qoolira Higi')}</a></div>
</body></html>`);
  });

  app.post('/api/pray/:id', async (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (!id || !qOne) return res.json({ prayed_count: 1 });
    try {
      await q('ALTER TABLE elders_requests ADD COLUMN IF NOT EXISTS prayed_count INT DEFAULT 1');
      const row = await qOne('UPDATE elders_requests SET prayed_count = COALESCE(prayed_count, 1) + 1 WHERE id = $1 RETURNING prayed_count', [id]);
      res.json({ prayed_count: row ? row.prayed_count : 1 });
    } catch (_) { res.json({ prayed_count: 1 }); }
  });

  // Digital Member ID Card (Trilingual)
  app.get('/member-card/:code', async (req, res) => {
    const lang = getActiveLang(req);
    const code = String(req.params.code || '').trim();
    let member = null;
    if (qOne && code) { try { member = await qOne('SELECT * FROM members WHERE member_code = $1', [code]); } catch (_) {} }
    const m = member || { member_code: code || 'YAYE-2026-001', full_name: L(lang, 'የቤተክርስቲያን አባል', 'Church Member', 'Beetete Kiristaane Miila'), ministry: 'Choir', cell_group: 'Ketena 1', photo_file: '' };
    const verifyUrl = `${req.protocol}://${req.get('host')}/verify-member/${encodeURIComponent(m.member_code)}`;

    res.send(`<!DOCTYPE html>
<html lang="${lang}">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>ID — ${m.member_code}</title></head>
<body style="background:#0f2454;padding:20px;text-align:center;">
  <div style="max-width:680px;margin:0 auto;">${renderLangSwitcherBar(req, lang)}</div>
  <div class="yaye-id-card">
    <div style="background:linear-gradient(135deg,#0b192c,#1e3a8a);color:#fff;padding:14px;border-bottom:3px solid #d4af37;">
      <img src="/logo.png" alt="Logo" style="width:48px;height:48px;border-radius:50%;border:2px solid #d4af37;background:#fff;object-fit:cover;" onerror="this.style.display='none'" />
      <div style="font-weight:800;font-size:0.95rem;margin-top:4px;">${L(lang, 'የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን', 'Ethiopia Misgana Evangelical Church', 'Itiyophiyu Galatu Wongelawite Beetete Kiristaane')}</div>
      <div style="font-size:0.78rem;color:#fef08a;">${L(lang, 'ያዬ አጥቢያ — የአባልነት መታወቂያ ካርድ', 'Yaye Local Church — Member ID Card', 'Yaye Axxibiya — Miilimmate Tawaqiyo Kaarde')}</div>
    </div>
    <div style="padding:18px;">
      ${m.photo_file ? `<img src="/files/${encodeURIComponent(m.photo_file)}" style="width:86px;height:86px;border-radius:50%;object-fit:cover;border:3px solid #1e3a8a;" />` : ''}
      <h3 style="margin:10px 0 4px;color:#0b192c;">${String(m.full_name).replace(/</g, '&lt;')}</h3>
      <span class="yaye-pill yaye-pill-blue">ID: ${String(m.member_code).replace(/</g, '&lt;')}</span>
      <p style="margin:10px 0 4px;font-size:0.88rem;"><strong>${L(lang, 'አገልግሎት', 'Ministry', 'Soqqansho')}:</strong> ${String(m.ministry || '-').replace(/</g, '&lt;')}</p>
      <p style="margin:0 0 12px;font-size:0.88rem;"><strong>${L(lang, 'ህብረት', 'Cell Group', 'Qaxana')}:</strong> ${String(m.cell_group || '-').replace(/</g, '&lt;')}</p>
      <img src="/qr.png?d=${encodeURIComponent(verifyUrl)}" alt="QR" style="width:110px;height:110px;border:1px solid #cbd5e1;padding:4px;border-radius:8px;background:#fff;" />
      <div style="font-size:0.72rem;color:#475569;margin-top:4px;">${L(lang, 'ትክክለኛነቱን ለማረጋገጥ QR ኮዱን ስካን ያድርጉ', 'Scan QR code to verify membership', 'Buuxate QR koode iskaani assi')}</div>
    </div>
  </div>
  <div class="no-print" style="margin-top:16px;">
    <button onclick="window.print()" class="btn-success" style="border-radius:999px;">🖨️ ${L(lang, 'አትም (Print / PDF)', 'Print / Save PDF', 'Attami (Print / PDF)')}</button>
    <div style="margin-top:12px;"><a href="/?lang=${lang}" style="color:#fef08a;font-weight:700;">&larr; ${L(lang, 'ወደ መነሻ', 'Home', 'Umi Qoola')}</a></div>
  </div>
</body></html>`);
  });

  // Certificate Generator (Trilingual + Ethiopian Calendar Date)
  app.get('/certificate', (req, res) => {
    const lang = getActiveLang(req);
    const nowEth = getEthiopianNow();
    const name = String(req.query.name || L(lang, 'የተከበሩ አገልጋይ / አባል', 'Honored Member / Servant', 'Ayirrissino Soqqamaanchu')).replace(/</g, '&lt;');
    const type = String(req.query.type || L(lang, 'የአገልግሎት ምስጋና የምስክር ወረቀት', 'Certificate of Ministry Appreciation', 'Soqqanshote Galatu Sartifikeete')).replace(/</g, '&lt;');
    const date = String(req.query.date || L(lang, nowEth.ethDateShort, nowEth.ethDateEnShort, nowEth.ethDateSidShort)).replace(/</g, '&lt;');

    res.send(`<!DOCTYPE html>
<html lang="${lang}">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>Certificate — ${name}</title></head>
<body style="background:#0f2454;padding:18px;">
  <div style="max-width:780px;margin:0 auto;">${renderLangSwitcherBar(req, lang)}</div>
  <form method="GET" action="/certificate" class="no-print" style="max-width:780px;margin:0 auto 16px;display:flex;gap:8px;flex-wrap:wrap;">
    <input type="hidden" name="lang" value="${lang}" />
    <input name="name" placeholder="${L(lang, 'ሙሉ ስም...', 'Full Name...', 'Wo\'ma Su\'ma...')}" value="${name}" style="flex:1;padding:9px;border-radius:8px;border:1px solid #cbd5e1;" />
    <select name="type" style="padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
      <option value="${L(lang,'የአገልግሎት ምስጋና የምስክር ወረቀት','Certificate of Ministry Appreciation','Soqqanshote Galatu Sartifikeete')}">${L(lang,'የአገልግሎት ምስጋና','Ministry Appreciation','Soqqanshote Galata')}</option>
      <option value="${L(lang,'የቅዱስ ጥምቀት የምስክር ወረቀት','Certificate of Holy Baptism','Qullaawu Cuu\'mate Sartifikeete')}">${L(lang,'የጥምቀት ሰርተፊኬት','Baptism Certificate','Cuu\'mate Sartifikeete')}</option>
      <option value="${L(lang,'የቅዱስ ጋብቻ የምስክር ወረቀት','Certificate of Holy Marriage','Qullaawu Adhamate Sartifikeete')}">${L(lang,'የጋብቻ ሰርተፊኬት','Marriage Certificate','Adhamate Sartifikeete')}</option>
    </select>
    <input name="date" value="${date}" style="padding:9px;border-radius:8px;border:1px solid #cbd5e1;" />
    <button type="submit" class="btn-primary">${L(lang, 'አዘጋጅ', 'Generate', 'Qixxeessi')}</button>
    <button type="button" onclick="window.print()" class="btn-success">🖨️ Print / PDF</button>
  </form>

  <div class="yaye-cert-frame">
    <img src="/logo.png" alt="Church Logo" style="width:72px;height:72px;border-radius:50%;border:3px solid #d4af37;object-fit:cover;" onerror="this.style.display='none'" />
    <h2 style="margin:10px 0 4px;color:#0b192c;">${L(lang, 'የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን — ያዬ አጥቢያ', 'Ethiopia Misgana Evangelical Church — Yaye Local Church', 'Itiyophiyu Galatu Wongelawite Beetete Kiristaane — Yaye Axxibiya')}</h2>
    <div class="yaye-cross-divider"><span class="yaye-cross-icon">✝</span></div>
    <h1 style="color:#1e3a8a;font-size:1.6rem;margin:8px 0;">${type}</h1>
    <p style="font-size:1.05rem;margin:14px 0 6px;">${L(lang, 'ይህ የምስክር ወረቀት ለተከበሩ', 'This certificate is proudly presented to', 'Kuni naqaashu woraqati uyinoonnihu')}</p>
    <div style="font-size:1.8rem;font-weight:800;color:#0b192c;border-bottom:2px solid #d4af37;display:inline-block;padding:4px 28px;margin:6px 0 14px;">${name}</div>
    <p style="max-width:580px;margin:0 auto 28px;line-height:1.7;">${L(lang,
      'በያዬ አጥቢያ ቤተክርስቲያን በታማኝነትና በትጋት ላበረከቱት መንፈሳዊ አገልግሎትና ምስክርነት በቤተክርስቲያኒቱ ስም ተሰጥቷል።',
      'In recognition of faithful Christian witness and dedicated spiritual service at Yaye Local Church.',
      'Yaye Axxibiya Beetete Kiristaanera ammanammatenninna diinaggaawimmatenni assinohu ayyaanaamittete soqqanshora uyinoonni.'
    )}</p>
    <div style="display:flex;justify-content:space-around;margin-top:34px;flex-wrap:wrap;gap:20px;">
      <div>_______________________<br/><strong>${L(lang, 'የአጥቢያው ሊቀመንበር', 'Church Chairperson', 'Axxibiyu Umo')}</strong></div>
      <div>${L(lang, 'ቀን', 'Date', 'Barra')}: <strong>${date}</strong><br/><span style="color:#b45309;font-size:0.82rem;">[${L(lang, 'የቤተክርስቲያኑ ማህተም', 'Official Church Seal', 'Beetete Kiristaane Maahatame')}]</span></div>
      <div>_______________________<br/><strong>${L(lang, 'የአጥቢያው ጸሐፊ', 'Church Secretary', 'Axxibiyu Borreessaanchu')}</strong></div>
    </div>
  </div>
  <div class="no-print" style="text-align:center;margin-top:14px;"><a href="/?lang=${lang}" style="color:#fef08a;font-weight:700;">&larr; ${L(lang, 'ወደ መነሻ', 'Home', 'Umi Qoola')}</a></div>
</body></html>`);
  });

  app.get('/api/finance-summary', async (req, res) => {
    if (!q) return res.json({ income: 0, expense: 0, balance: 0 });
    try {
      const rows = await q('SELECT tx_type, COALESCE(SUM(amount), 0) AS total FROM finance_records GROUP BY tx_type');
      let income = 0, expense = 0;
      for (const r of rows) {
        if (String(r.tx_type).toLowerCase().includes('in')) income += Number(r.total);
        else expense += Number(r.total);
      }
      res.json({ income, expense, balance: income - expense });
    } catch (_) { res.json({ income: 0, expense: 0, balance: 0 }); }
  });

  app.get('/export/members.csv', async (req, res) => {
    if (!q) return res.status(503).send('Database unavailable');
    const rows = await q('SELECT member_code, full_name, gender, phone, ministry, cell_group, status, created_at FROM members ORDER BY id DESC');
    const header = 'Member Code,Full Name,Gender,Phone,Ministry,Cell Group,Status,Registered At\n';
    const csv = header + rows.map(r =>
      [r.member_code, r.full_name, r.gender, r.phone, r.ministry, r.cell_group, r.status, r.created_at]
        .map(v => `"${String(v || '').replace(/"/g, '""')}"`).join(',')
    ).join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="yaye-church-members.csv"');
    res.send('\uFEFF' + csv);
  });

  app.get('/export/finance.csv', async (req, res) => {
    if (!q) return res.status(503).send('Database unavailable');
    const rows = await q('SELECT tx_date, eth_date, eth_time, tx_type, category, amount, payer_or_payee, reference_no, verified_by_auditor, created_at FROM finance_records ORDER BY id DESC');
    const header = 'Gregorian Date,Ethiopian Date,Ethiopian Time (EAT),Type,Category,Amount (ETB),Payer/Payee,Reference,Auditor Verified\n';
    const csv = header + rows.map(r => {
      const eth = formatRecordEthDateTime(r, 'am');
      return [String(r.tx_date || '').slice(0, 10), r.eth_date || eth.date, r.eth_time || eth.time, r.tx_type, r.category, r.amount, r.payer_or_payee, r.reference_no, r.verified_by_auditor ? 'Yes' : 'Pending']
        .map(v => `"${String(v || '').replace(/"/g, '""')}"`).join(',');
    }).join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="yaye-church-finance.csv"');
    res.send('\uFEFF' + csv);
  });
}

module.exports = {
  attachUpgradeRoutes,
  getPwaHeadTags,
  renderPublicHeroBanner,
  sendTelegramAlert
};
