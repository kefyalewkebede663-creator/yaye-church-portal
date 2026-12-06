/**
 * upgrade-middleware.js — 100% INLINE & AUTO-INJECTING 20-FEATURE ENGINE (FINAL)
 * Embeds CSS & JS directly into HTML so it ALWAYS renders cleanly on mobile & desktop,
 * even if ui-theme.js was not edited or browser cache is old!
 */
const PREMIUM_CSS = "@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Ethiopic:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');\n\nbody {\n  font-family: 'Noto Sans Ethiopic', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif !important;\n  padding-bottom: 86px !important;\n}\n\n/* Feature #6: Dark / Light Mode Overrides */\nhtml.yaye-dark body {\n  background: #060b16 !important;\n  background-image: none !important;\n  color: #f8fafc !important;\n}\nhtml.yaye-light body {\n  background: #eef2f7 !important;\n  background-image: none !important;\n  color: #0f172a !important;\n}\n\n/* Feature #9: Live Announcement Ticker Marquee */\n.yaye-ticker-bar {\n  background: linear-gradient(90deg, #0b192c, #1e3a8a, #0b192c) !important;\n  color: #fef9c3 !important;\n  border: 1px solid rgba(212, 175, 55, 0.6) !important;\n  font-size: 0.84rem !important;\n  font-weight: 600 !important;\n  padding: 8px 12px !important;\n  display: flex !important;\n  align-items: center !important;\n  gap: 10px !important;\n  overflow: hidden !important;\n  border-radius: 14px !important;\n  margin: 10px 0 14px !important;\n  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.28) !important;\n}\n.yaye-ticker-badge {\n  background: linear-gradient(135deg, #d4af37, #f59e0b) !important;\n  color: #0b192c !important;\n  font-weight: 800 !important;\n  padding: 3px 10px !important;\n  border-radius: 999px !important;\n  font-size: 0.72rem !important;\n  white-space: nowrap !important;\n  flex-shrink: 0 !important;\n}\n.yaye-ticker-track {\n  overflow: hidden !important;\n  white-space: nowrap !important;\n  flex: 1 !important;\n}\n.yaye-ticker-text {\n  display: inline-block !important;\n  padding-left: 100% !important;\n  color: #fef9c3 !important;\n  animation: yaye-marquee 24s linear infinite !important;\n}\n.yaye-ticker-bar:hover .yaye-ticker-text { animation-play-state: paused !important; }\n@keyframes yaye-marquee {\n  0% { transform: translateX(0); }\n  100% { transform: translateX(-100%); }\n}\n\n/* Feature #2: Curved SVG Wave Hero Banner */\n.yaye-hero-wrap {\n  position: relative !important;\n  background: linear-gradient(135deg, #0b192c 0%, #1e3a8a 55%, #14532d 100%) !important;\n  color: #ffffff !important;\n  border: 1px solid rgba(212, 175, 55, 0.55) !important;\n  border-radius: 22px !important;\n  padding: 20px 18px 52px !important;\n  margin-bottom: 16px !important;\n  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.35) !important;\n  overflow: hidden !important;\n}\n.yaye-hero-wave {\n  position: absolute !important;\n  bottom: 0 !important;\n  left: 0 !important;\n  width: 100% !important;\n  height: 36px !important;\n  pointer-events: none !important;\n  display: block !important;\n}\n.yaye-hero-wave path { fill: rgba(255, 255, 255, 0.14) !important; }\n\n.yaye-hero-top {\n  display: flex !important;\n  align-items: center !important;\n  justify-content: space-between !important;\n  gap: 12px !important;\n  flex-wrap: wrap !important;\n}\n.yaye-hero-brand {\n  display: flex !important;\n  align-items: center !important;\n  gap: 12px !important;\n}\n\n/* Feature #4: Circular Gold Ring Crest Frame */\n.yaye-crest-ring {\n  width: 66px !important;\n  height: 66px !important;\n  min-width: 66px !important;\n  max-width: 66px !important;\n  border-radius: 50% !important;\n  padding: 3px !important;\n  background: conic-gradient(from 0deg, #d4af37, #fef08a, #b45309, #d4af37) !important;\n  box-shadow: 0 0 18px rgba(212, 175, 55, 0.65) !important;\n  display: flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  overflow: hidden !important;\n  flex-shrink: 0 !important;\n}\n.yaye-crest-ring img {\n  width: 60px !important;\n  height: 60px !important;\n  max-width: 60px !important;\n  max-height: 60px !important;\n  border-radius: 50% !important;\n  object-fit: cover !important;\n  background: #ffffff !important;\n  display: block !important;\n}\n\n.yaye-hero-title {\n  margin: 0 !important;\n  font-size: 1.18rem !important;\n  font-weight: 800 !important;\n  color: #ffffff !important;\n  line-height: 1.35 !important;\n}\n.yaye-hero-sub {\n  margin: 3px 0 0 !important;\n  color: #fde68a !important;\n  font-size: 0.8rem !important;\n}\n\n/* Quick Glass Action Buttons */\n.yaye-hero-actions {\n  display: flex !important;\n  align-items: center !important;\n  gap: 7px !important;\n  flex-wrap: wrap !important;\n  margin-top: 12px !important;\n}\n.yaye-glass-btn {\n  background: rgba(255, 255, 255, 0.16) !important;\n  backdrop-filter: blur(10px) !important;\n  -webkit-backdrop-filter: blur(10px) !important;\n  border: 1px solid rgba(255, 255, 255, 0.34) !important;\n  color: #ffffff !important;\n  padding: 7px 12px !important;\n  border-radius: 999px !important;\n  font-size: 0.78rem !important;\n  font-weight: 700 !important;\n  cursor: pointer !important;\n  display: inline-flex !important;\n  align-items: center !important;\n  gap: 5px !important;\n  text-decoration: none !important;\n  line-height: 1.2 !important;\n  transition: transform 0.2s ease, background 0.2s ease !important;\n}\n.yaye-glass-btn:hover {\n  background: rgba(255, 255, 255, 0.28) !important;\n  transform: translateY(-2px) !important;\n}\n.yaye-gold-btn {\n  background: linear-gradient(135deg, #d4af37, #f59e0b) !important;\n  color: #0b192c !important;\n  border: none !important;\n}\n\n/* Verse Frosted Glass Box */\n.yaye-verse-glass {\n  margin-top: 14px !important;\n  background: rgba(255, 255, 255, 0.12) !important;\n  border: 1px solid rgba(255, 255, 255, 0.22) !important;\n  border-left: 4px solid #d4af37 !important;\n  border-radius: 14px !important;\n  padding: 11px 14px !important;\n  color: #ffffff !important;\n}\n.yaye-verse-tag {\n  font-size: 0.7rem !important;\n  font-weight: 800 !important;\n  letter-spacing: 0.6px !important;\n  color: #fef08a !important;\n  text-transform: uppercase !important;\n  margin-bottom: 4px !important;\n}\n\n/* Feature #16: Live Countdown Timer */\n.yaye-countdown-bar {\n  margin-top: 12px !important;\n  display: flex !important;\n  align-items: center !important;\n  justify-content: space-between !important;\n  gap: 10px !important;\n  flex-wrap: wrap !important;\n  background: rgba(7, 17, 34, 0.62) !important;\n  border: 1px solid rgba(212, 175, 55, 0.45) !important;\n  border-radius: 14px !important;\n  padding: 10px 12px !important;\n  color: #ffffff !important;\n}\n.yaye-countdown-boxes {\n  display: flex !important;\n  gap: 7px !important;\n}\n.yaye-cd-unit {\n  background: rgba(255, 255, 255, 0.14) !important;\n  border: 1px solid rgba(255, 255, 255, 0.18) !important;\n  border-radius: 10px !important;\n  padding: 5px 9px !important;\n  text-align: center !important;\n  min-width: 48px !important;\n}\n.yaye-cd-num {\n  display: block !important;\n  font-size: 1rem !important;\n  font-weight: 800 !important;\n  color: #fef08a !important;\n  line-height: 1.1 !important;\n}\n.yaye-cd-lbl {\n  display: block !important;\n  font-size: 0.65rem !important;\n  color: #e2e8f0 !important;\n  margin-top: 2px !important;\n}\n\n/* Feature #10: Animated Stat Counters */\n.yaye-stats-row {\n  display: grid !important;\n  grid-template-columns: repeat(3, 1fr) !important;\n  gap: 10px !important;\n  margin-bottom: 16px !important;\n}\n.yaye-stat-card {\n  background: rgba(11, 25, 44, 0.82) !important;\n  backdrop-filter: blur(12px) !important;\n  -webkit-backdrop-filter: blur(12px) !important;\n  border: 1px solid rgba(212, 175, 55, 0.45) !important;\n  border-top: 3px solid #d4af37 !important;\n  border-radius: 15px !important;\n  padding: 12px 8px !important;\n  text-align: center !important;\n  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.25) !important;\n}\nhtml.yaye-light .yaye-stat-card { background: #ffffff !important; }\n.yaye-stat-val {\n  font-size: 1.45rem !important;\n  font-weight: 800 !important;\n  color: #fef08a !important;\n  line-height: 1.2 !important;\n}\nhtml.yaye-light .yaye-stat-val { color: #1e3a8a !important; }\n.yaye-stat-lbl {\n  font-size: 0.72rem !important;\n  color: #e2e8f0 !important;\n  margin-top: 3px !important;\n  font-weight: 600 !important;\n}\nhtml.yaye-light .yaye-stat-lbl { color: #475569 !important; }\n\n/* Feature #5: Subtle Cross Divider */\n.yaye-cross-divider {\n  display: flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  gap: 12px !important;\n  margin: 14px 0 18px !important;\n  color: #d4af37 !important;\n}\n.yaye-cross-divider::before,\n.yaye-cross-divider::after {\n  content: '' !important;\n  flex: 1 !important;\n  height: 1px !important;\n  background: linear-gradient(90deg, transparent, rgba(212, 175, 55, 0.8), transparent) !important;\n}\n.yaye-cross-icon {\n  font-size: 0.95rem !important;\n  font-weight: 800 !important;\n  padding: 3px 11px !important;\n  border-radius: 999px !important;\n  background: rgba(212, 175, 55, 0.22) !important;\n  border: 1px solid rgba(212, 175, 55, 0.55) !important;\n  color: #fef08a !important;\n}\n\n/* Feature #1 & #3: Glassmorphism Cards + 3D Hover Lift & Gold Glow */\n.hub-card {\n  border-radius: 18px !important;\n  border: 1px solid rgba(255, 255, 255, 0.28) !important;\n  box-shadow: 0 12px 26px rgba(0, 0, 0, 0.22) !important;\n  transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.25s ease !important;\n}\n.hub-card:hover {\n  transform: translateY(-6px) scale(1.015) !important;\n  box-shadow: 0 20px 38px rgba(0, 0, 0, 0.36), 0 0 0 2px rgba(212, 175, 55, 0.75) !important;\n}\n\n.yaye-glass-card {\n  background: rgba(255, 255, 255, 0.95) !important;\n  color: #0f172a !important;\n  border: 1px solid rgba(212, 175, 55, 0.38) !important;\n  border-radius: 18px !important;\n  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.2) !important;\n  padding: 18px !important;\n  margin-bottom: 16px !important;\n}\nhtml.yaye-dark .yaye-glass-card {\n  background: rgba(15, 23, 42, 0.94) !important;\n  color: #f8fafc !important;\n}\n\n/* Feature #7: Pill-Shaped Status Badges */\n.yaye-pill {\n  display: inline-flex !important;\n  align-items: center !important;\n  gap: 5px !important;\n  padding: 4px 12px !important;\n  border-radius: 999px !important;\n  font-size: 0.78rem !important;\n  font-weight: 700 !important;\n}\n.yaye-pill-green { background: #dcfce7 !important; color: #166534 !important; border: 1px solid #86efac !important; }\n.yaye-pill-gold  { background: #fef9c3 !important; color: #854d0e !important; border: 1px solid #fde047 !important; }\n.yaye-pill-blue  { background: #dbeafe !important; color: #1e40af !important; border: 1px solid #93c5fd !important; }\n.yaye-pill-red   { background: #fee2e2 !important; color: #991b1b !important; border: 1px solid #fca5a5 !important; }\n\n/* Feature #11: Skeleton Loading Shimmer */\n.yaye-skeleton {\n  background: linear-gradient(90deg, #e2e8f0 25%, #f8fafc 50%, #e2e8f0 75%) !important;\n  background-size: 200% 100% !important;\n  animation: yaye-shimmer 1.4s infinite !important;\n  border-radius: 10px !important;\n}\n@keyframes yaye-shimmer {\n  0% { background-position: 200% 0; }\n  100% { background-position: -200% 0; }\n}\n\n/* Feature #12: Floating Mobile Bottom Navigation Bar */\n.yaye-mobile-nav {\n  position: fixed !important;\n  bottom: 10px !important;\n  left: 10px !important;\n  right: 10px !important;\n  z-index: 9990 !important;\n  display: flex !important;\n  justify-content: space-around !important;\n  align-items: center !important;\n  background: rgba(11, 25, 44, 0.96) !important;\n  backdrop-filter: blur(14px) !important;\n  -webkit-backdrop-filter: blur(14px) !important;\n  border: 1px solid rgba(212, 175, 55, 0.6) !important;\n  border-radius: 999px !important;\n  padding: 7px 6px !important;\n  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.5) !important;\n}\n@media (min-width: 900px) { .yaye-mobile-nav { display: none !important; } }\n.yaye-mobile-nav a {\n  color: #e2e8f0 !important;\n  text-decoration: none !important;\n  font-size: 0.7rem !important;\n  font-weight: 700 !important;\n  display: flex !important;\n  flex-direction: column !important;\n  align-items: center !important;\n  gap: 2px !important;\n  padding: 4px 10px !important;\n  border-radius: 999px !important;\n}\n.yaye-mobile-nav a.active {\n  background: rgba(212, 175, 55, 0.28) !important;\n  color: #fef08a !important;\n}\n\n/* Lift existing Portal Style & Color button above bottom nav */\nbutton[onclick*=\"theme\"], button[id*=\"style\"], .theme-btn, .style-btn, #themeFab {\n  bottom: 76px !important;\n}\n\n/* Feature #13: Toast Notification */\n#yaye-toast-container {\n  position: fixed !important;\n  top: 16px !important;\n  right: 16px !important;\n  z-index: 99999 !important;\n  display: flex !important;\n  flex-direction: column !important;\n  gap: 8px !important;\n}\n.yaye-toast {\n  background: #0b192c !important;\n  color: #ffffff !important;\n  border: 1px solid rgba(212, 175, 55, 0.55) !important;\n  border-left: 4px solid #22c55e !important;\n  padding: 11px 16px !important;\n  border-radius: 12px !important;\n  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.35) !important;\n  font-size: 0.86rem !important;\n  font-weight: 600 !important;\n}\n\n/* Feature #14 & #15: Digital Member ID Card & Certificate */\n.yaye-id-card {\n  width: 340px !important;\n  max-width: 100% !important;\n  border-radius: 18px !important;\n  overflow: hidden !important;\n  border: 2px solid #d4af37 !important;\n  background: linear-gradient(155deg, #ffffff 65%, #eff6ff 100%) !important;\n  color: #0f172a !important;\n  box-shadow: 0 14px 32px rgba(15, 23, 42, 0.25) !important;\n  margin: 16px auto !important;\n}\n.yaye-cert-frame {\n  max-width: 780px !important;\n  margin: 20px auto !important;\n  padding: 32px !important;\n  background: #fffdf7 !important;\n  color: #1e293b !important;\n  border: 8px double #b45309 !important;\n  outline: 2px solid #d4af37 !important;\n  outline-offset: -14px !important;\n  border-radius: 8px !important;\n  text-align: center !important;\n}\n.btn-primary {\n  background: linear-gradient(135deg, #1e3a8a, #2563eb) !important;\n  color: #fff !important;\n  border: none !important;\n  padding: 9px 16px !important;\n  border-radius: 10px !important;\n  font-weight: 700 !important;\n  cursor: pointer !important;\n}\n.btn-success {\n  background: linear-gradient(135deg, #15803d, #16a34a) !important;\n  color: #fff !important;\n  border: none !important;\n  padding: 9px 16px !important;\n  border-radius: 10px !important;\n  font-weight: 700 !important;\n  cursor: pointer !important;\n}\n\n@media print {\n  @page { size: A4; margin: 12mm; }\n  body { background: #fff !important; color: #000 !important; padding-bottom: 0 !important; }\n  .no-print, .yaye-mobile-nav, #yaye-toast-container, .yaye-ticker-bar, button { display: none !important; }\n}\n";
const PREMIUM_JS = "(function () {\n  if (window.__yayePremiumLoaded) return;\n  window.__yayePremiumLoaded = true;\n\n  if ('serviceWorker' in navigator) {\n    window.addEventListener('load', function () {\n      navigator.serviceWorker.register('/sw.js').catch(function () {});\n    });\n  }\n\n  var deferredPrompt = null;\n  window.addEventListener('beforeinstallprompt', function (e) {\n    e.preventDefault();\n    deferredPrompt = e;\n    var btn = document.getElementById('yaye-pwa-install-btn');\n    if (btn) {\n      btn.style.display = 'inline-flex';\n      btn.onclick = function () {\n        if (!deferredPrompt) return;\n        deferredPrompt.prompt();\n        deferredPrompt.userChoice.then(function () {\n          deferredPrompt = null;\n          btn.style.display = 'none';\n        });\n      };\n    }\n  });\n\n  var savedTheme = localStorage.getItem('yaye-theme');\n  if (savedTheme === 'dark') document.documentElement.classList.add('yaye-dark');\n  if (savedTheme === 'light') document.documentElement.classList.add('yaye-light');\n\n  window.showYayeToast = function (msg, borderColor) {\n    var container = document.getElementById('yaye-toast-container');\n    if (!container) {\n      container = document.createElement('div');\n      container.id = 'yaye-toast-container';\n      document.body.appendChild(container);\n    }\n    var toast = document.createElement('div');\n    toast.className = 'yaye-toast';\n    toast.style.borderLeftColor = borderColor || '#22c55e';\n    toast.textContent = msg;\n    container.appendChild(toast);\n    setTimeout(function () { toast.remove(); }, 3400);\n  };\n\n  window.toggleYayeTheme = function () {\n    var html = document.documentElement;\n    if (html.classList.contains('yaye-dark')) {\n      html.classList.remove('yaye-dark');\n      html.classList.add('yaye-light');\n      localStorage.setItem('yaye-theme', 'light');\n      window.showYayeToast('\u2600\ufe0f \u1265\u122d\u1203\u1295 \u1308\u133d\u1273 (Light Mode) \u1260\u122d\u1277\u120d');\n    } else if (html.classList.contains('yaye-light')) {\n      html.classList.remove('yaye-light');\n      localStorage.removeItem('yaye-theme');\n      window.showYayeToast('\ud83d\udd35 \u1290\u1263\u122a \u1230\u121b\u12eb\u12ca \u1308\u133d\u1273 (Default Blue) \u1270\u1218\u120d\u1237\u120d');\n    } else {\n      html.classList.add('yaye-dark');\n      localStorage.setItem('yaye-theme', 'dark');\n      window.showYayeToast('\ud83c\udf19 \u1328\u1208\u121b \u1308\u133d\u1273 (Dark Mode) \u1260\u122d\u1277\u120d');\n    }\n  };\n\n  function runCounters() {\n    document.querySelectorAll('[data-count]').forEach(function (el) {\n      var target = parseInt(el.getAttribute('data-count'), 10) || 0;\n      var start = performance.now();\n      function step(now) {\n        var p = Math.min((now - start) / 850, 1);\n        el.textContent = Math.floor(p * target).toLocaleString();\n        if (p < 1) requestAnimationFrame(step);\n        else el.textContent = target.toLocaleString();\n      }\n      requestAnimationFrame(step);\n    });\n  }\n\n  function startCountdown() {\n    if (!document.getElementById('yaye-countdown')) return;\n    function update() {\n      var now = new Date();\n      var target = new Date(now);\n      var diffDays = (7 - now.getDay()) % 7;\n      target.setDate(now.getDate() + (diffDays === 0 && now.getHours() >= 9 ? 7 : diffDays));\n      target.setHours(9, 0, 0, 0);\n      var diff = Math.max(0, target - now);\n      var set = function (id, v) { var e = document.getElementById(id); if (e) e.textContent = String(v).padStart(2, '0'); };\n      set('cd-days', Math.floor(diff / 86400000));\n      set('cd-hours', Math.floor((diff % 86400000) / 3600000));\n      set('cd-mins', Math.floor((diff % 3600000) / 60000));\n      set('cd-secs', Math.floor((diff % 60000) / 1000));\n    }\n    update();\n    setInterval(update, 1000);\n  }\n\n  window.prayForRequest = async function (id, btn) {\n    try {\n      btn.disabled = true;\n      var res = await fetch('/api/pray/' + id, { method: 'POST' });\n      var data = await res.json();\n      if (data && typeof data.prayed_count !== 'undefined') {\n        btn.innerHTML = '\ud83d\ude4f \u12a0\u1265\u122c \u1338\u120d\u12eb\u1208\u1201 (' + data.prayed_count + ')';\n        window.showYayeToast('\ud83d\ude4f \u1338\u120e\u1275\u12ce \u1270\u1218\u12dd\u130d\u1267\u120d! \u12a5\u130d\u12da\u12a0\u1265\u1214\u122d \u12ed\u1263\u122d\u12ad\u12ce\u1362');\n      }\n    } catch (_) {\n      btn.disabled = false;\n    }\n  };\n\n  function injectMobileNav() {\n    if (document.querySelector('.yaye-mobile-nav')) return;\n    var p = window.location.pathname;\n    var nav = document.createElement('nav');\n    nav.className = 'yaye-mobile-nav no-print';\n    nav.innerHTML =\n      '<a href=\"/\" class=\"' + (p === '/' ? 'active' : '') + '\">\ud83c\udfe0<span>\u1218\u1290\u123b</span></a>' +\n      '<a href=\"/public-hub\" class=\"' + (p.startsWith('/public-hub') ? 'active' : '') + '\">\ud83d\udce2<span>\u121b\u1235\u1273\u12c8\u1242\u12eb</span></a>' +\n      '<a href=\"/prayer-wall\" class=\"' + (p.startsWith('/prayer-wall') ? 'active' : '') + '\">\ud83d\ude4f<span>\u1338\u120e\u1275</span></a>' +\n      '<a href=\"/special-gifts\" class=\"' + (p.startsWith('/special-gifts') ? 'active' : '') + '\">\ud83c\udf81<span>\u1235\u1326\u1273</span></a>' +\n      '<a href=\"/login\" class=\"' + (p.startsWith('/login') ? 'active' : '') + '\">\ud83d\udd10<span>\u1218\u122a\u12ce\u127d</span></a>';\n    document.body.appendChild(nav);\n  }\n\n  function initAll() {\n    runCounters();\n    startCountdown();\n    injectMobileNav();\n    var params = new URLSearchParams(window.location.search);\n    if (params.get('saved') || params.get('ok')) {\n      window.showYayeToast('\u2705 \u1218\u1228\u1303\u12ce \u1260\u1270\u1233\u12ab \u1201\u1294\u1273 \u1270\u1218\u12dd\u130d\u1267\u120d!');\n    }\n  }\n\n  if (document.readyState === 'loading') {\n    window.addEventListener('DOMContentLoaded', initAll);\n  } else {\n    initAll();\n  }\n})();\n";
const MANIFEST_JSON = "{\n  \"name\": \"Ethiopia Misgana Evangelical Church - Yaye Local Church Portal\",\n  \"short_name\": \"Yaye Church\",\n  \"description\": \"10-Dashboard Digital Church Management & Public Reading Hub\",\n  \"start_url\": \"/\",\n  \"scope\": \"/\",\n  \"display\": \"standalone\",\n  \"orientation\": \"portrait-primary\",\n  \"background_color\": \"#0b192c\",\n  \"theme_color\": \"#1e3a8a\",\n  \"icons\": [\n    { \"src\": \"/logo.png\", \"sizes\": \"192x192\", \"type\": \"image/png\", \"purpose\": \"any maskable\" },\n    { \"src\": \"/logo.png\", \"sizes\": \"512x512\", \"type\": \"image/png\", \"purpose\": \"any maskable\" }\n  ]\n}";
const SW_JS = "const CACHE_NAME = 'yaye-church-v25-clean';\nself.addEventListener('install', (e) => { self.skipWaiting(); });\nself.addEventListener('activate', (e) => {\n  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))));\n  self.clients.claim();\n});\nself.addEventListener('fetch', (e) => {\n  if (e.request.method !== 'GET') return;\n  e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));\n});\n";

async function sendTelegramAlert(message) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID;
  if (!token || !chatId) return false;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: `⛪ *Yaye Church Portal*\n${message}`,
        parse_mode: 'Markdown'
      })
    });
    return true;
  } catch (_) {
    return false;
  }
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
  const verse = options.verse || '«እግዚአብሔር እረኛዬ ነው፥ የሚያሳጣኝም የለም።» — መዝሙር 23:1';
  const ticker = options.ticker || 'እንኳን ወደ ያዬ አጥቢያ ቤተክርስቲያን ዲጂታል ፖርታል በደህና መጡ! እሁድ ጠዋት 3:00 ዋና አምልኮ • ረቡዕ ማታ 11:00 የጸሎት ፕሮግራም • ቅዳሜ ከሰዓት 8:00 የወጣቶች ህብረት';
  const stats = options.stats || null;

  const statsHtml = stats ? `
    <div class="yaye-stats-row">
      <div class="yaye-stat-card"><div class="yaye-stat-val" data-count="${stats.members || 0}">${stats.members || 0}</div><div class="yaye-stat-lbl">ጠቅላላ አባላት</div></div>
      <div class="yaye-stat-card"><div class="yaye-stat-val" data-count="${stats.prayers || 0}">${stats.prayers || 0}</div><div class="yaye-stat-lbl">የጸሎት ጥያቄዎች</div></div>
      <div class="yaye-stat-card"><div class="yaye-stat-val" data-count="${stats.announcements || 0}">${stats.announcements || 0}</div><div class="yaye-stat-lbl">ማስታወቂያዎች</div></div>
    </div>
  ` : '';

  return `
    <style>${PREMIUM_CSS}</style>

    <div class="yaye-ticker-bar no-print">
      <span class="yaye-ticker-badge">📢 መልዕክት</span>
      <div class="yaye-ticker-track"><span class="yaye-ticker-text">${ticker}</span></div>
    </div>

    <section class="yaye-hero-wrap">
      <div class="yaye-hero-top">
        <div class="yaye-hero-brand">
          <div class="yaye-crest-ring" style="width:66px;height:66px;border-radius:50%;overflow:hidden;flex-shrink:0;">
            <img src="/logo.png" alt="Yaye Church Logo" style="width:60px;height:60px;max-width:60px;max-height:60px;border-radius:50%;object-fit:cover;display:block;" onerror="this.style.display='none'" />
          </div>
          <div>
            <h1 class="yaye-hero-title">የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን — ያዬ አጥቢያ</h1>
            <p class="yaye-hero-sub">Ethiopia Misgana Evangelical Church • Yaye Local Church Portal</p>
          </div>
        </div>
      </div>

      <div class="yaye-hero-actions no-print">
        <button type="button" class="yaye-glass-btn" onclick="toggleYayeTheme()">🌓 ገጽታ ቀይር</button>
        <a href="/prayer-wall" class="yaye-glass-btn">🙏 የጸሎት ግድግዳ</a>
        <a href="/certificate" class="yaye-glass-btn">📜 ሰርተፊኬት</a>
        <a href="/member-card/YAYE-2026-001" class="yaye-glass-btn">🪪 ዲጂታል ID</a>
        <button id="yaye-pwa-install-btn" type="button" class="yaye-glass-btn yaye-gold-btn" style="display:none;">📲 አፕ ጫን</button>
      </div>

      <div class="yaye-verse-glass">
        <div class="yaye-verse-tag">✝️ የዕለቱ የመጽሐፍ ቅዱስ ጥቅስ / Verse of the Day</div>
        <div style="font-size:0.96rem;line-height:1.5;color:#ffffff;">${verse}</div>
      </div>

      <div id="yaye-countdown" class="yaye-countdown-bar no-print">
        <div style="font-weight:700;font-size:0.84rem;color:#ffffff;">⏳ እስከ መጪው የእሁድ ጠዋት አምልኮ የቀረው ጊዜ፦</div>
        <div class="yaye-countdown-boxes">
          <div class="yaye-cd-unit"><span class="yaye-cd-num" id="cd-days">00</span><span class="yaye-cd-lbl">ቀን</span></div>
          <div class="yaye-cd-unit"><span class="yaye-cd-num" id="cd-hours">00</span><span class="yaye-cd-lbl">ሰዓት</span></div>
          <div class="yaye-cd-unit"><span class="yaye-cd-num" id="cd-mins">00</span><span class="yaye-cd-lbl">ደቂቃ</span></div>
          <div class="yaye-cd-unit"><span class="yaye-cd-num" id="cd-secs">00</span><span class="yaye-cd-lbl">ሰከንድ</span></div>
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

  // Auto-inject inline CSS & JS into every HTML page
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

  app.get('/premium-design.css', (req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.type('text/css; charset=utf-8').send(PREMIUM_CSS);
  });

  app.get('/premium-app.js', (req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.type('application/javascript; charset=utf-8').send(PREMIUM_JS);
  });

  app.get('/manifest.json', (req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.type('application/manifest+json; charset=utf-8').send(MANIFEST_JSON);
  });

  app.get('/sw.js', (req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.type('application/javascript; charset=utf-8').send(SW_JS);
  });

  // UptimeRobot Health Check
  app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', service: 'yaye-church-portal', features: 20, version: 'final-inline', timestamp: new Date().toISOString() });
  });

  // Feature #17: Interactive Prayer Wall
  app.get('/prayer-wall', async (req, res) => {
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
              <strong>🙏 ${String(r.requester_name || 'አባል').replace(/</g, '&lt;')}</strong>
              <span class="yaye-pill yaye-pill-blue">${String(r.request_type || 'የጸሎት ጥያቄ').replace(/</g, '&lt;')}</span>
            </div>
            <p style="margin:10px 0 14px;line-height:1.6;">${String(r.details || '').replace(/</g, '&lt;')}</p>
            <button type="button" onclick="prayForRequest(${r.id}, this)" class="btn-primary" style="border-radius:999px;">
              🙏 አብሬ ጸልያለሁ (${r.prayed_count || 1})
            </button>
          </div>
        `).join('')
      : '<div class="yaye-glass-card" style="text-align:center;">እስካሁን የጸሎት ጥያቄ የለም። <a href="/elders-request">አዲስ የጸሎት ጥያቄ ያስገቡ</a></div>';

    res.send(`<!DOCTYPE html>
<html lang="am">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>የጸሎት ግድግዳ — Yaye Church</title></head>
<body style="background:#0f2454;color:#fff;max-width:900px;margin:0 auto;padding:16px;">
  ${renderPublicHeroBanner()}
  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:8px;">
    <h2 style="margin:0;">🙏 የምዕመናን የጸሎት ግድግዳ (Interactive Prayer Wall)</h2>
    <a href="/elders-request" class="yaye-pill yaye-pill-gold" style="text-decoration:none;">+ የጸሎት ጥያቄ ላክ</a>
  </div>
  ${cards}
  <div style="margin-top:18px;"><a href="/" style="color:#fef08a;font-weight:700;">&larr; ወደ ዋናው ገጽ ተመለስ</a></div>
</body></html>`);
  });

  app.post('/api/pray/:id', async (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (!id || !qOne) return res.json({ prayed_count: 1 });
    try {
      await q('ALTER TABLE elders_requests ADD COLUMN IF NOT EXISTS prayed_count INT DEFAULT 1');
      const row = await qOne('UPDATE elders_requests SET prayed_count = COALESCE(prayed_count, 1) + 1 WHERE id = $1 RETURNING prayed_count', [id]);
      res.json({ prayed_count: row ? row.prayed_count : 1 });
    } catch (_) {
      res.json({ prayed_count: 1 });
    }
  });

  // Feature #14: Digital Member ID Card with QR Verification
  app.get('/member-card/:code', async (req, res) => {
    const code = String(req.params.code || '').trim();
    let member = null;
    if (qOne && code) {
      try { member = await qOne('SELECT * FROM members WHERE member_code = $1', [code]); } catch (_) {}
    }
    const m = member || {
      member_code: code || 'YAYE-2026-001',
      full_name: 'የቤተክርስቲያን አባል (Sample Member)',
      ministry: 'መዘምራን / Choir',
      cell_group: 'ቀጠና 1',
      photo_file: ''
    };
    const host = `${req.protocol}://${req.get('host')}`;
    const verifyUrl = `${host}/verify-member/${encodeURIComponent(m.member_code)}`;

    res.send(`<!DOCTYPE html>
<html lang="am">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>Digital Member ID — ${m.member_code}</title></head>
<body style="background:#0f2454;padding:20px;text-align:center;">
  <div class="yaye-id-card">
    <div style="background:linear-gradient(135deg,#0b192c,#1e3a8a);color:#fff;padding:14px;border-bottom:3px solid #d4af37;">
      <img src="/logo.png" alt="Logo" style="width:48px;height:48px;border-radius:50%;border:2px solid #d4af37;background:#fff;object-fit:cover;" onerror="this.style.display='none'" />
      <div style="font-weight:800;font-size:0.95rem;margin-top:4px;">የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን</div>
      <div style="font-size:0.78rem;color:#fef08a;">ያዬ አጥቢያ — የአባልነት መታወቂያ ካርድ</div>
    </div>
    <div style="padding:18px;">
      ${m.photo_file ? `<img src="/files/${encodeURIComponent(m.photo_file)}" style="width:86px;height:86px;border-radius:50%;object-fit:cover;border:3px solid #1e3a8a;" />` : ''}
      <h3 style="margin:10px 0 4px;color:#0b192c;">${String(m.full_name).replace(/</g, '&lt;')}</h3>
      <span class="yaye-pill yaye-pill-blue">ID: ${String(m.member_code).replace(/</g, '&lt;')}</span>
      <p style="margin:10px 0 4px;font-size:0.88rem;"><strong>አገልግሎት:</strong> ${String(m.ministry || '-').replace(/</g, '&lt;')}</p>
      <p style="margin:0 0 12px;font-size:0.88rem;"><strong>ህብረት:</strong> ${String(m.cell_group || '-').replace(/</g, '&lt;')}</p>
      <img src="/qr.png?d=${encodeURIComponent(verifyUrl)}" alt="QR" style="width:110px;height:110px;border:1px solid #cbd5e1;padding:4px;border-radius:8px;background:#fff;" />
      <div style="font-size:0.72rem;color:#475569;margin-top:4px;">ትክክለኛነቱን ለማረጋገጥ QR ኮዱን ስካን ያድርጉ</div>
    </div>
  </div>
  <div class="no-print" style="margin-top:16px;">
    <button onclick="window.print()" class="btn-success" style="border-radius:999px;">🖨️ መታወቂያውን አትም (Print / Save PDF)</button>
    <div style="margin-top:12px;"><a href="/" style="color:#fef08a;font-weight:700;">&larr; ወደ መነሻ</a></div>
  </div>
</body></html>`);
  });

  // Feature #15: Auto-Certificate Generator
  app.get('/certificate', (req, res) => {
    const name = String(req.query.name || 'የተከበሩ አገልጋይ / አባል').replace(/</g, '&lt;');
    const type = String(req.query.type || 'የአገልግሎት ምስጋና የምስክር ወረቀት').replace(/</g, '&lt;');
    const date = String(req.query.date || new Date().toISOString().slice(0, 10)).replace(/</g, '&lt;');

    res.send(`<!DOCTYPE html>
<html lang="am">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>Certificate — ${name}</title></head>
<body style="background:#0f2454;padding:18px;">
  <form method="GET" action="/certificate" class="no-print" style="max-width:780px;margin:0 auto 16px;display:flex;gap:8px;flex-wrap:wrap;">
    <input name="name" placeholder="ሙሉ ስም ያስገቡ..." value="${name}" style="flex:1;padding:9px;border-radius:8px;border:1px solid #cbd5e1;" />
    <select name="type" style="padding:9px;border-radius:8px;border:1px solid #cbd5e1;">
      <option value="የአገልግሎት ምስጋና የምስክር ወረቀት">የአገልግሎት ምስጋና</option>
      <option value="የቅዱስ ጥምቀት የምስክር ወረቀት">የጥምቀት ሰርተፊኬት</option>
      <option value="የቅዱስ ጋብቻ የምስክር ወረቀት">የጋብቻ ሰርተፊኬት</option>
    </select>
    <input type="date" name="date" value="${date}" style="padding:9px;border-radius:8px;border:1px solid #cbd5e1;" />
    <button type="submit" class="btn-primary">አዘጋጅ</button>
    <button type="button" onclick="window.print()" class="btn-success">🖨️ Print / PDF</button>
  </form>

  <div class="yaye-cert-frame">
    <img src="/logo.png" alt="Church Logo" style="width:72px;height:72px;border-radius:50%;border:3px solid #d4af37;object-fit:cover;" onerror="this.style.display='none'" />
    <h2 style="margin:10px 0 4px;color:#0b192c;">የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን — ያዬ አጥቢያ</h2>
    <p style="margin:0;color:#b45309;font-weight:700;">ETHIOPIA MISGANA EVANGELICAL CHURCH — YAYE LOCAL CHURCH</p>
    <div class="yaye-cross-divider"><span class="yaye-cross-icon">✝</span></div>
    <h1 style="color:#1e3a8a;font-size:1.65rem;margin:8px 0;">${type}</h1>
    <p style="font-size:1.05rem;margin:14px 0 6px;">ይህ የምስክር ወረቀት ለተከበሩ</p>
    <div style="font-size:1.8rem;font-weight:800;color:#0b192c;border-bottom:2px solid #d4af37;display:inline-block;padding:4px 28px;margin:6px 0 14px;">
      ${name}
    </div>
    <p style="max-width:580px;margin:0 auto 28px;line-height:1.7;">
      በያዬ አጥቢያ ቤተክርስቲያን በታማኝነትና በትጋት ላበረከቱት መንፈሳዊ አገልግሎትና ምስክርነት በቤተክርስቲያኒቱ ስም ተሰጥቷል።
    </p>
    <div style="display:flex;justify-content:space-around;margin-top:34px;flex-wrap:wrap;gap:20px;">
      <div>_______________________<br/><strong>የአጥቢያው ሊቀመንበር</strong></div>
      <div>ቀን: <strong>${date}</strong><br/><span style="color:#b45309;font-size:0.82rem;">[የቤተክርስቲያኑ ማህተም]</span></div>
      <div>_______________________<br/><strong>የአጥቢያው ጸሐፊ</strong></div>
    </div>
  </div>
  <div class="no-print" style="text-align:center;margin-top:14px;"><a href="/" style="color:#fef08a;font-weight:700;">&larr; ወደ መነሻ</a></div>
</body></html>`);
  });

  // Feature #18: Finance Summary API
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
    } catch (_) {
      res.json({ income: 0, expense: 0, balance: 0 });
    }
  });

  // Feature #20: One-Click Excel/CSV Exports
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
    const rows = await q('SELECT tx_date, tx_type, category, amount, payer_or_payee, reference_no, verified_by_auditor FROM finance_records ORDER BY id DESC');
    const header = 'Date,Type,Category,Amount (ETB),Payer/Payee,Reference,Auditor Verified\n';
    const csv = header + rows.map(r =>
      [r.tx_date, r.tx_type, r.category, r.amount, r.payer_or_payee, r.reference_no, r.verified_by_auditor ? 'Yes' : 'Pending']
        .map(v => `"${String(v || '').replace(/"/g, '""')}"`).join(',')
    ).join('\n');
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
