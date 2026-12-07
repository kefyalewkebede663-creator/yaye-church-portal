/**
 * upgrade-middleware.js — 10-Dashboard Signature Luxury Theme Engine
 * Automatically applies a UNIQUE high-end background palette, geometric SVG pattern,
 * animated light orbs, custom card shapes, button gradients & table styling to EVERY single dashboard!
 */
let getActiveLang = (req) => (req && req.query && req.query.lang) || 'am';
let L = (lang, am, en, sid) => (lang === 'en' ? (en || am) : (lang === 'sid' ? (sid || en || am) : am));
let getEthiopianNow = () => ({ dateAm: '', dateEn: '', dateSid: '', ethDateShort: '', ethDateEnShort: '', ethDateSidShort: '', timeAm: '', timeEn: '' });
let formatRecordEthDateTime = (r) => ({ date: String((r && (r.eth_date || r.tx_date)) || '').slice(0, 10), time: (r && r.eth_time) || '' });
let renderLangSwitcherBar = () => '';

try {
  const tri = require('./trilingual-ethiopian');
  if (tri.getActiveLang) getActiveLang = tri.getActiveLang;
  if (tri.L) L = tri.L;
  if (tri.getEthiopianNow) getEthiopianNow = tri.getEthiopianNow;
  if (tri.formatRecordEthDateTime) formatRecordEthDateTime = tri.formatRecordEthDateTime;
  if (tri.renderLangSwitcherBar) renderLangSwitcherBar = tri.renderLangSwitcherBar;
} catch (_) {}

const MASTER_CSS = "@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Ethiopic:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');\n\n/* ==========================================================================\n   BASE DESIGN TOKENS & DEFAULT (HOME \u2014 ROYAL SAPPHIRE & CELESTIAL GOLD)\n   ========================================================================== */\n:root {\n  --p-bg: linear-gradient(135deg, #0d2149 0%, #1d4ed8 48%, #0f766e 100%);\n  --p-accent: #d4af37;\n  --p-accent-2: #2563eb;\n  --p-btn: linear-gradient(135deg, #1d4ed8 0%, #0284c7 100%);\n  --p-btn-glow: rgba(37, 99, 235, 0.38);\n  --p-card-bg: rgba(255, 255, 255, 0.93);\n  --p-card-border: rgba(212, 175, 55, 0.45);\n  --p-card-radius: 22px;\n  --p-card-top: linear-gradient(90deg, #1d4ed8, #d4af37, #0f766e);\n  --p-th-bg: rgba(29, 78, 216, 0.11);\n  --p-th-color: #1e3a8a;\n  --p-nav-bg: rgba(13, 33, 73, 0.84);\n  --p-orb-1: #38bdf8;\n  --p-orb-2: #facc15;\n  --p-orb-3: #34d399;\n  --p-pattern: radial-gradient(rgba(255,255,255,0.16) 1.2px, transparent 1.2px);\n  --p-pattern-size: 24px 24px;\n  --p-badge-name: '\u26ea Yaye Royal Portal';\n}\n\n/* ==========================================================================\n   1. CHAIRPERSON (/chairperson) \u2014 IMPERIAL INDIGO, ROYAL COBALT & CROWN GOLD\n      Shape: Executive Sculpted Bevel Corners + Double Crown Gold Top Ribbon\n   ========================================================================== */\nhtml[data-portal=\"chairperson\"] {\n  --p-bg: linear-gradient(135deg, #131c4e 0%, #2b2d8a 45%, #7c4a03 100%);\n  --p-accent: #f59e0b;\n  --p-accent-2: #4338ca;\n  --p-btn: linear-gradient(135deg, #312e81 0%, #b45309 100%);\n  --p-btn-glow: rgba(245, 158, 11, 0.42);\n  --p-card-bg: rgba(255, 253, 248, 0.95);\n  --p-card-border: rgba(245, 158, 11, 0.55);\n  --p-card-radius: 26px 8px 26px 8px;\n  --p-card-top: linear-gradient(90deg, #312e81, #f59e0b, #fef08a, #312e81);\n  --p-th-bg: rgba(49, 46, 129, 0.12);\n  --p-th-color: #1e1b4b;\n  --p-nav-bg: rgba(19, 28, 78, 0.88);\n  --p-orb-1: #fbbf24;\n  --p-orb-2: #818cf8;\n  --p-orb-3: #f59e0b;\n  --p-pattern: linear-gradient(45deg, rgba(255,255,255,0.06) 25%, transparent 25%, transparent 75%, rgba(255,255,255,0.06) 75%),\n               linear-gradient(45deg, rgba(255,255,255,0.06) 25%, transparent 25%, transparent 75%, rgba(255,255,255,0.06) 75%);\n  --p-pattern-size: 36px 36px;\n}\n\n/* ==========================================================================\n   2. SECRETARY (/secretary) \u2014 CERULEAN SKY, OCEAN AZURE & PEARL FROST\n      Shape: Editorial Folio Leaf Corners (28px 10px 28px 10px) + Crisp Left Bar\n   ========================================================================== */\nhtml[data-portal=\"secretary\"] {\n  --p-bg: linear-gradient(135deg, #0c4a6e 0%, #0284c7 50%, #06b6d4 100%);\n  --p-accent: #0284c7;\n  --p-accent-2: #0891b2;\n  --p-btn: linear-gradient(135deg, #0369a1 0%, #06b6d4 100%);\n  --p-btn-glow: rgba(6, 182, 212, 0.4);\n  --p-card-bg: rgba(248, 253, 255, 0.95);\n  --p-card-border: rgba(56, 189, 248, 0.52);\n  --p-card-radius: 28px 10px 28px 10px;\n  --p-card-top: linear-gradient(90deg, #0369a1, #38bdf8, #22d3ee);\n  --p-th-bg: rgba(2, 132, 199, 0.12);\n  --p-th-color: #0c4a6e;\n  --p-nav-bg: rgba(12, 74, 110, 0.88);\n  --p-orb-1: #7dd3fc;\n  --p-orb-2: #22d3ee;\n  --p-orb-3: #bae6fd;\n  --p-pattern: linear-gradient(rgba(255,255,255,0.08) 1px, transparent 1px),\n               linear-gradient(90deg, rgba(255,255,255,0.08) 1px, transparent 1px);\n  --p-pattern-size: 28px 28px;\n}\n\n/* ==========================================================================\n   3. TREASURER (/treasurer) \u2014 EMERALD JADE, MINT & BULLION GOLD\n      Shape: Vault Shield Cards (18px 18px 28px 28px) + Metallic Gold Trim\n   ========================================================================== */\nhtml[data-portal=\"treasurer\"] {\n  --p-bg: linear-gradient(135deg, #064e3b 0%, #047857 48%, #b45309 100%);\n  --p-accent: #10b981;\n  --p-accent-2: #d97706;\n  --p-btn: linear-gradient(135deg, #059669 0%, #d97706 100%);\n  --p-btn-glow: rgba(16, 185, 129, 0.42);\n  --p-card-bg: rgba(250, 255, 252, 0.95);\n  --p-card-border: rgba(16, 185, 129, 0.48);\n  --p-card-radius: 16px 16px 30px 30px;\n  --p-card-top: linear-gradient(90deg, #059669, #34d399, #fbbf24);\n  --p-th-bg: rgba(5, 150, 105, 0.12);\n  --p-th-color: #064e3b;\n  --p-nav-bg: rgba(6, 78, 59, 0.88);\n  --p-orb-1: #34d399;\n  --p-orb-2: #fcd34d;\n  --p-orb-3: #6ee7b7;\n  --p-pattern: repeating-linear-gradient(-45deg, rgba(255,255,255,0.06) 0, rgba(255,255,255,0.06) 2px, transparent 2px, transparent 18px);\n  --p-pattern-size: 26px 26px;\n}\n\n/* ==========================================================================\n   4. AUDITOR (/auditor) \u2014 AMETHYST VIOLET, ROYAL PLUM & CRYSTAL SILVER\n      Shape: Precision Architectural Cards (12px sharp + Dual Accent Border)\n   ========================================================================== */\nhtml[data-portal=\"auditor\"] {\n  --p-bg: linear-gradient(135deg, #3b0764 0%, #6d28d9 52%, #2563eb 100%);\n  --p-accent: #8b5cf6;\n  --p-accent-2: #3b82f6;\n  --p-btn: linear-gradient(135deg, #6d28d9 0%, #2563eb 100%);\n  --p-btn-glow: rgba(139, 92, 246, 0.44);\n  --p-card-bg: rgba(252, 250, 255, 0.95);\n  --p-card-border: rgba(139, 92, 246, 0.5);\n  --p-card-radius: 14px 26px 14px 26px;\n  --p-card-top: linear-gradient(90deg, #6d28d9, #a78bfa, #38bdf8);\n  --p-th-bg: rgba(109, 40, 217, 0.11);\n  --p-th-color: #4c1d95;\n  --p-nav-bg: rgba(59, 7, 100, 0.88);\n  --p-orb-1: #c084fc;\n  --p-orb-2: #60a5fa;\n  --p-orb-3: #e879f9;\n  --p-pattern: radial-gradient(circle at 12px 12px, rgba(255,255,255,0.12) 1.5px, transparent 0),\n               radial-gradient(circle at 24px 24px, rgba(255,255,255,0.08) 1.5px, transparent 0);\n  --p-pattern-size: 28px 28px;\n}\n\n/* ==========================================================================\n   5. DEACON (/deacon) \u2014 WARM TERRACOTTA, SUNSET AMBER & HONEY GOLD\n      Shape: Warm Scalloped Service Cards (28px rounded + Honey-Orange Glow)\n   ========================================================================== */\nhtml[data-portal=\"deacon\"] {\n  --p-bg: linear-gradient(135deg, #7c2d12 0%, #c2410c 46%, #eab308 100%);\n  --p-accent: #ea580c;\n  --p-accent-2: #eab308;\n  --p-btn: linear-gradient(135deg, #c2410c 0%, #f59e0b 100%);\n  --p-btn-glow: rgba(234, 88, 12, 0.42);\n  --p-card-bg: rgba(255, 252, 245, 0.95);\n  --p-card-border: rgba(249, 115, 22, 0.52);\n  --p-card-radius: 28px;\n  --p-card-top: linear-gradient(90deg, #c2410c, #fb923c, #facc15);\n  --p-th-bg: rgba(234, 88, 12, 0.11);\n  --p-th-color: #7c2d12;\n  --p-nav-bg: rgba(124, 45, 18, 0.88);\n  --p-orb-1: #fde047;\n  --p-orb-2: #fb923c;\n  --p-orb-3: #fed7aa;\n  --p-pattern: repeating-linear-gradient(60deg, rgba(255,255,255,0.06) 0, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 20px),\n               repeating-linear-gradient(-60deg, rgba(255,255,255,0.06) 0, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 20px);\n  --p-pattern-size: 32px 32px;\n}\n\n/* ==========================================================================\n   6. SPECIAL GIFTS (/special-gifts) \u2014 RUBY ROSE, CORAL SUNSET & CHAMPAGNE\n      Shape: Heart-Warmth Soft Pillowed Cards (30px) + Shimmering Rose-Gold\n   ========================================================================== */\nhtml[data-portal=\"gifts\"] {\n  --p-bg: linear-gradient(135deg, #881337 0%, #e11d48 48%, #f59e0b 100%);\n  --p-accent: #e11d48;\n  --p-accent-2: #f59e0b;\n  --p-btn: linear-gradient(135deg, #be123c 0%, #f59e0b 100%);\n  --p-btn-glow: rgba(225, 29, 72, 0.42);\n  --p-card-bg: rgba(255, 250, 252, 0.95);\n  --p-card-border: rgba(244, 63, 94, 0.48);\n  --p-card-radius: 30px 30px 18px 18px;\n  --p-card-top: linear-gradient(90deg, #be123c, #fb7185, #fbbf24);\n  --p-th-bg: rgba(225, 29, 72, 0.1);\n  --p-th-color: #881337;\n  --p-nav-bg: rgba(136, 19, 55, 0.88);\n  --p-orb-1: #fda4af;\n  --p-orb-2: #fde047;\n  --p-orb-3: #fb7185;\n  --p-pattern: radial-gradient(circle, rgba(255,255,255,0.14) 2px, transparent 2px);\n  --p-pattern-size: 30px 30px;\n}\n\n/* ==========================================================================\n   7. SUGGESTIONS & POLLS (/suggestions) \u2014 TURQUOISE TEAL, AQUA & SEAFOAM\n      Shape: Speech-Bubble Asymmetric Cards (26px 26px 26px 6px)\n   ========================================================================== */\nhtml[data-portal=\"suggestions\"] {\n  --p-bg: linear-gradient(135deg, #115e59 0%, #0d9488 48%, #0284c7 100%);\n  --p-accent: #0d9488;\n  --p-accent-2: #0284c7;\n  --p-btn: linear-gradient(135deg, #0f766e 0%, #0284c7 100%);\n  --p-btn-glow: rgba(13, 148, 136, 0.42);\n  --p-card-bg: rgba(247, 255, 254, 0.95);\n  --p-card-border: rgba(20, 184, 166, 0.5);\n  --p-card-radius: 26px 26px 26px 6px;\n  --p-card-top: linear-gradient(90deg, #0f766e, #2dd4bf, #38bdf8);\n  --p-th-bg: rgba(13, 148, 136, 0.11);\n  --p-th-color: #115e59;\n  --p-nav-bg: rgba(17, 94, 89, 0.88);\n  --p-orb-1: #5eead4;\n  --p-orb-2: #38bdf8;\n  --p-orb-3: #99f6e4;\n  --p-pattern: repeating-radial-gradient(circle at 0 0, rgba(255,255,255,0.06) 0, rgba(255,255,255,0.06) 2px, transparent 2px, transparent 22px);\n  --p-pattern-size: 44px 44px;\n}\n\n/* ==========================================================================\n   8. ELDERS & PRAYER (/elders, /elders-request, /prayer-wall)\n      Theme: Royal Orchid, Serene Lavender & Rose-Gold Sanctuary\n      Shape: Cathedral Sanctuary Arch Cards (32px 32px 16px 16px)\n   ========================================================================== */\nhtml[data-portal=\"elders\"] {\n  --p-bg: linear-gradient(135deg, #4a044e 0%, #7e22ce 48%, #db2777 100%);\n  --p-accent: #9333ea;\n  --p-accent-2: #ec4899;\n  --p-btn: linear-gradient(135deg, #7e22ce 0%, #db2777 100%);\n  --p-btn-glow: rgba(147, 51, 234, 0.44);\n  --p-card-bg: rgba(253, 249, 255, 0.95);\n  --p-card-border: rgba(192, 132, 252, 0.55);\n  --p-card-radius: 32px 32px 16px 16px;\n  --p-card-top: linear-gradient(90deg, #7e22ce, #e879f9, #f472b6);\n  --p-th-bg: rgba(126, 34, 206, 0.11);\n  --p-th-color: #581c87;\n  --p-nav-bg: rgba(74, 4, 78, 0.88);\n  --p-orb-1: #f0abfc;\n  --p-orb-2: #f472b6;\n  --p-orb-3: #c084fc;\n  --p-pattern: radial-gradient(ellipse at center, rgba(255,255,255,0.12) 1px, transparent 1px);\n  --p-pattern-size: 26px 26px;\n}\n\n/* ==========================================================================\n   9. MEMBERSHIP & FAMILY (/membership-form, /member-card)\n      Theme: Lush Botanical Emerald, Spring Green & Fresh Teal\n      Shape: Organic Botanical Petal Cards (30px 10px 30px 10px)\n   ========================================================================== */\nhtml[data-portal=\"membership\"] {\n  --p-bg: linear-gradient(135deg, #14532d 0%, #16a34a 48%, #0d9488 100%);\n  --p-accent: #16a34a;\n  --p-accent-2: #0d9488;\n  --p-btn: linear-gradient(135deg, #15803d 0%, #0d9488 100%);\n  --p-btn-glow: rgba(22, 163, 74, 0.42);\n  --p-card-bg: rgba(248, 255, 250, 0.95);\n  --p-card-border: rgba(74, 222, 128, 0.55);\n  --p-card-radius: 30px 10px 30px 10px;\n  --p-card-top: linear-gradient(90deg, #15803d, #4ade80, #2dd4bf);\n  --p-th-bg: rgba(22, 163, 74, 0.11);\n  --p-th-color: #14532d;\n  --p-nav-bg: rgba(20, 83, 45, 0.88);\n  --p-orb-1: #86efac;\n  --p-orb-2: #2dd4bf;\n  --p-orb-3: #fde047;\n  --p-pattern: radial-gradient(circle at 14px 14px, rgba(255,255,255,0.12) 2px, transparent 2px);\n  --p-pattern-size: 32px 32px;\n}\n\n/* ==========================================================================\n   10. PUBLIC CHURCH READING HUB (/public-hub)\n       Theme: Sunrise Glory \u2014 Deep Royal Blue, Crimson Dawn & Warm Sun Gold\n       Shape: Editorial Magazine Cards (24px 24px 8px 24px)\n   ========================================================================== */\nhtml[data-portal=\"hub\"] {\n  --p-bg: linear-gradient(135deg, #7f1d1d 0%, #b45309 42%, #1d4ed8 100%);\n  --p-accent: #d97706;\n  --p-accent-2: #1d4ed8;\n  --p-btn: linear-gradient(135deg, #b45309 0%, #1d4ed8 100%);\n  --p-btn-glow: rgba(217, 119, 6, 0.42);\n  --p-card-bg: rgba(255, 253, 250, 0.95);\n  --p-card-border: rgba(251, 191, 36, 0.55);\n  --p-card-radius: 24px 24px 8px 24px;\n  --p-card-top: linear-gradient(90deg, #b91c1c, #f59e0b, #2563eb);\n  --p-th-bg: rgba(180, 83, 9, 0.11);\n  --p-th-color: #7c2d12;\n  --p-nav-bg: rgba(127, 29, 29, 0.86);\n  --p-orb-1: #fcd34d;\n  --p-orb-2: #f87171;\n  --p-orb-3: #60a5fa;\n  --p-pattern: repeating-linear-gradient(135deg, rgba(255,255,255,0.06) 0, rgba(255,255,255,0.06) 2px, transparent 2px, transparent 22px);\n  --p-pattern-size: 30px 30px;\n}\n\n/* ==========================================================================\n   LOGIN & CERTIFICATE SPECIAL PORTALS\n   ========================================================================== */\nhtml[data-portal=\"login\"] {\n  --p-bg: linear-gradient(135deg, #1e3a8a 0%, #4338ca 50%, #0f766e 100%);\n  --p-card-radius: 28px;\n  --p-card-top: linear-gradient(90deg, #2563eb, #d4af37, #14b8a6);\n  --p-orb-1: #60a5fa;\n  --p-orb-2: #fcd34d;\n  --p-orb-3: #2dd4bf;\n}\nhtml[data-portal=\"certificate\"] {\n  --p-bg: linear-gradient(135deg, #451a03 0%, #92400e 45%, #1e3a8a 100%);\n  --p-card-radius: 18px;\n  --p-orb-1: #fde047;\n  --p-orb-2: #f59e0b;\n  --p-orb-3: #93c5fd;\n}\n\n/* ==========================================================================\n   UNIVERSAL LAYOUT, ANIMATED AMBIENT BACKDROP & HIGH-END GLASSMORPHISM\n   ========================================================================== */\nhtml {\n  min-height: 100%;\n  background: var(--p-bg) !important;\n  background-attachment: fixed !important;\n}\n\nhtml[data-portal] body {\n  font-family: 'Noto Sans Ethiopic', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif !important;\n  background: transparent !important;\n  background-image: none !important;\n  padding-bottom: 88px !important;\n  position: relative;\n  min-height: 100vh;\n}\n\n/* Vibrant Non-Black Ambient Floating Orbs & Unique Geometric Pattern per Portal */\n.yaye-ambient-bg {\n  position: fixed !important;\n  inset: 0 !important;\n  z-index: -1 !important;\n  pointer-events: none !important;\n  overflow: hidden !important;\n  background: var(--p-bg) !important;\n}\n\n.yaye-geo-pattern {\n  position: absolute !important;\n  inset: 0 !important;\n  background-image: var(--p-pattern) !important;\n  background-size: var(--p-pattern-size) !important;\n  opacity: 0.9 !important;\n}\n\n.yaye-ambient-bg .orb {\n  position: absolute !important;\n  border-radius: 50% !important;\n  filter: blur(68px) !important;\n  opacity: 0.42 !important;\n  animation: yaye-orb-float 16s ease-in-out infinite alternate !important;\n}\n.yaye-ambient-bg .orb-1 {\n  width: 340px; height: 340px; top: -80px; left: -70px;\n  background: var(--p-orb-1);\n}\n.yaye-ambient-bg .orb-2 {\n  width: 300px; height: 300px; bottom: 8%; right: -60px;\n  background: var(--p-orb-2);\n  animation-delay: -5s !important;\n}\n.yaye-ambient-bg .orb-3 {\n  width: 220px; height: 220px; top: 42%; left: 38%;\n  background: var(--p-orb-3);\n  opacity: 0.25 !important;\n  animation-delay: -10s !important;\n}\n\n@keyframes yaye-orb-float {\n  0% { transform: translate(0, 0) scale(1); }\n  50% { transform: translate(28px, -22px) scale(1.08); }\n  100% { transform: translate(-18px, 24px) scale(0.96); }\n}\n\n/* Optional User Daylight / Twilight Mode Toggles */\nhtml.yaye-light .yaye-ambient-bg {\n  background: linear-gradient(135deg, #f8fafc 0%, #e0f2fe 50%, #fef3c7 100%) !important;\n}\nhtml.yaye-light body { color: #0f172a !important; }\nhtml.yaye-dark .yaye-ambient-bg {\n  filter: brightness(0.68) saturate(1.18) !important;\n}\nhtml.yaye-dark .adm-card,\nhtml.yaye-dark .p-card,\nhtml.yaye-dark .card,\nhtml.yaye-dark .yaye-glass-card {\n  background: rgba(15, 23, 42, 0.9) !important;\n  color: #f8fafc !important;\n  border-color: rgba(212, 175, 55, 0.45) !important;\n}\nhtml.yaye-dark input, html.yaye-dark select, html.yaye-dark textarea {\n  background: rgba(30, 41, 59, 0.92) !important;\n  color: #f8fafc !important;\n  border-color: rgba(148, 163, 184, 0.35) !important;\n}\n\n/* ==========================================================================\n   SIGNATURE PORTAL CARDS \u2014 UNIQUE SHAPE, TOP GRADIENT RIBBON & 3D LIFT\n   ========================================================================== */\n.adm-card,\n.p-card,\n.card,\n.yaye-glass-card {\n  position: relative !important;\n  background: var(--p-card-bg) !important;\n  color: #0f172a !important;\n  backdrop-filter: blur(16px) !important;\n  -webkit-backdrop-filter: blur(16px) !important;\n  border: 1px solid var(--p-card-border) !important;\n  border-radius: var(--p-card-radius) !important;\n  box-shadow: 0 16px 38px rgba(15, 23, 42, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.85) !important;\n  padding: 18px !important;\n  margin-bottom: 18px !important;\n  max-width: 100% !important;\n  box-sizing: border-box !important;\n  overflow-x: auto !important;\n  overflow-y: visible !important;\n  -webkit-overflow-scrolling: touch !important;\n  touch-action: pan-x pan-y !important;\n  border-top: 5px solid var(--p-accent) !important;\n  transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.25s ease !important;\n}\n\n.adm-card:hover,\n.p-card:hover {\n  box-shadow: 0 22px 44px rgba(15, 23, 42, 0.24), 0 0 0 1.5px var(--p-card-border) !important;\n}\n\n/* Portal Sub-Navigation & Language Bar Styled to Match Each Dashboard */\n.yaye-lang-bar {\n  background: var(--p-nav-bg) !important;\n  backdrop-filter: blur(14px) !important;\n  -webkit-backdrop-filter: blur(14px) !important;\n  border: 1px solid rgba(255, 255, 255, 0.28) !important;\n  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.22) !important;\n}\n\n.p-nav {\n  background: var(--p-nav-bg) !important;\n  backdrop-filter: blur(14px) !important;\n  border: 1px solid rgba(255, 255, 255, 0.26) !important;\n  border-radius: 18px !important;\n  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.2) !important;\n}\n\n.adm-subnav a {\n  background: rgba(255, 255, 255, 0.88) !important;\n  color: var(--p-th-color) !important;\n  border: 1px solid var(--p-card-border) !important;\n  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1) !important;\n  padding: 6px 13px !important;\n  transition: transform 0.18s ease, background 0.18s ease !important;\n}\n.adm-subnav a:hover {\n  background: var(--p-accent) !important;\n  color: #ffffff !important;\n  transform: translateY(-2px) !important;\n}\n\n/* ==========================================================================\n   HOME HUB 10-DASHBOARD CARDS \u2014 3D GLASS BEVEL + SHINE SWEEP\n   ========================================================================== */\n.hub-grid {\n  display: grid !important;\n  grid-template-columns: repeat(auto-fit, minmax(265px, 1fr)) !important;\n  gap: 18px !important;\n}\n\n.hub-card {\n  position: relative !important;\n  overflow: hidden !important;\n  border-radius: 24px 10px 24px 10px !important;\n  border: 1.5px solid rgba(255, 255, 255, 0.34) !important;\n  box-shadow: 0 16px 32px rgba(10, 20, 45, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.35) !important;\n  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.28s ease !important;\n}\n\n.hub-card::after {\n  content: '' !important;\n  position: absolute !important;\n  top: -40px; right: -40px;\n  width: 120px; height: 120px;\n  border-radius: 50% !important;\n  background: radial-gradient(circle, rgba(255,255,255,0.22), transparent 70%) !important;\n  pointer-events: none !important;\n}\n\n.hub-card:hover {\n  transform: translateY(-8px) scale(1.018) !important;\n  box-shadow: 0 26px 46px rgba(10, 20, 45, 0.42), 0 0 0 2px rgba(254, 240, 138, 0.85) !important;\n}\n\n.hub-card .ic {\n  display: inline-flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  width: 52px !important;\n  height: 52px !important;\n  border-radius: 16px !important;\n  background: rgba(255, 255, 255, 0.18) !important;\n  border: 1px solid rgba(255, 255, 255, 0.3) !important;\n  font-size: 1.7rem !important;\n  margin-bottom: 10px !important;\n  box-shadow: 0 6px 14px rgba(0, 0, 0, 0.16) !important;\n}\n\n/* ==========================================================================\n   TABLES, FORM INPUTS & 3D TACTILE BUTTONS (MATCHING EACH PORTAL PALETTE)\n   ========================================================================== */\n.adm-table th, table th {\n  background: var(--p-th-bg) !important;\n  color: var(--p-th-color) !important;\n  font-weight: 800 !important;\n  border-bottom: 2px solid var(--p-card-border) !important;\n}\n\n.adm-table tr:hover td, table tr:hover td {\n  background: rgba(255, 255, 255, 0.45) !important;\n}\n\ninput, select, textarea, .adm-input {\n  border-radius: 12px !important;\n  border: 1.5px solid rgba(148, 163, 184, 0.45) !important;\n  background: rgba(255, 255, 255, 0.96) !important;\n  color: #0f172a !important;\n  transition: border-color 0.2s ease, box-shadow 0.2s ease !important;\n}\n\ninput:focus, select:focus, textarea:focus, .adm-input:focus {\n  outline: none !important;\n  border-color: var(--p-accent) !important;\n  box-shadow: 0 0 0 3px var(--p-btn-glow) !important;\n}\n\n.btn-primary {\n  background: var(--p-btn) !important;\n  color: #ffffff !important;\n  border: none !important;\n  border-radius: 12px !important;\n  padding: 10px 18px !important;\n  font-weight: 800 !important;\n  cursor: pointer !important;\n  box-shadow: 0 8px 18px var(--p-btn-glow) !important;\n  transition: transform 0.18s ease, box-shadow 0.18s ease !important;\n}\n.btn-primary:hover {\n  transform: translateY(-2px) !important;\n  box-shadow: 0 12px 24px var(--p-btn-glow) !important;\n}\n\n.btn-success {\n  background: linear-gradient(135deg, #15803d, #10b981) !important;\n  color: #ffffff !important;\n  border: none !important;\n  border-radius: 12px !important;\n  padding: 10px 18px !important;\n  font-weight: 800 !important;\n  cursor: pointer !important;\n  box-shadow: 0 8px 18px rgba(16, 185, 129, 0.35) !important;\n  transition: transform 0.18s ease !important;\n}\n.btn-success:hover { transform: translateY(-2px) !important; }\n\n.adm-btn-sm {\n  border-radius: 10px !important;\n  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.14) !important;\n  transition: transform 0.16s ease !important;\n}\n.adm-btn-sm:hover { transform: translateY(-1.5px) !important; }\n\n/* Stat Cards \u2014 Sculpted Frosted Gems */\n.yaye-stats-row {\n  display: grid !important;\n  grid-template-columns: repeat(auto-fit, minmax(125px, 1fr)) !important;\n  gap: 12px !important;\n  margin-bottom: 18px !important;\n}\n.yaye-stat-card {\n  background: var(--p-nav-bg) !important;\n  backdrop-filter: blur(14px) !important;\n  -webkit-backdrop-filter: blur(14px) !important;\n  border: 1px solid rgba(255, 255, 255, 0.28) !important;\n  border-top: 4px solid var(--p-accent) !important;\n  border-radius: 20px 8px 20px 8px !important;\n  padding: 14px 10px !important;\n  text-align: center !important;\n  box-shadow: 0 12px 26px rgba(0, 0, 0, 0.24) !important;\n  transition: transform 0.22s ease !important;\n}\n.yaye-stat-card:hover { transform: translateY(-4px) !important; }\n.yaye-stat-val { font-size: 1.45rem !important; font-weight: 800 !important; color: #fef08a !important; line-height: 1.2 !important; }\n.yaye-stat-lbl { font-size: 0.74rem !important; color: #f1f5f9 !important; margin-top: 4px !important; font-weight: 600 !important; }\n\n/* ==========================================================================\n   HERO BANNER, TICKER, COUNTDOWN, CREST RING, DIVIDERS, PILLS & MOBILE NAV\n   ========================================================================== */\n.yaye-ticker-bar {\n  background: var(--p-nav-bg) !important;\n  color: #fef9c3 !important;\n  border: 1px solid rgba(254, 240, 138, 0.5) !important;\n  font-size: 0.84rem !important; font-weight: 600 !important;\n  padding: 8px 12px !important; display: flex !important; align-items: center !important; gap: 10px !important;\n  overflow: hidden !important; border-radius: 999px !important; margin: 10px 0 14px !important;\n  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.24) !important;\n}\n.yaye-ticker-badge {\n  background: linear-gradient(135deg, #f59e0b, #fde047) !important; color: #0b192c !important;\n  font-weight: 800 !important; padding: 3px 11px !important; border-radius: 999px !important;\n  font-size: 0.72rem !important; white-space: nowrap !important; flex-shrink: 0 !important;\n}\n.yaye-ticker-track { overflow: hidden !important; white-space: nowrap !important; flex: 1 !important; }\n.yaye-ticker-text { display: inline-block !important; padding-left: 100% !important; color: #fef9c3 !important; animation: yaye-marquee 24s linear infinite !important; }\n.yaye-ticker-bar:hover .yaye-ticker-text { animation-play-state: paused !important; }\n@keyframes yaye-marquee { 0% { transform: translateX(0); } 100% { transform: translateX(-100%); } }\n\n.yaye-hero-wrap {\n  position: relative !important;\n  background: var(--p-nav-bg) !important;\n  backdrop-filter: blur(16px) !important;\n  color: #ffffff !important;\n  border: 1.5px solid rgba(254, 240, 138, 0.45) !important;\n  border-radius: 28px !important;\n  padding: 22px 18px 54px !important;\n  margin-bottom: 18px !important;\n  box-shadow: 0 20px 44px rgba(0, 0, 0, 0.32) !important;\n  overflow: hidden !important;\n}\n.yaye-hero-wave { position: absolute !important; bottom: 0 !important; left: 0 !important; width: 100% !important; height: 38px !important; pointer-events: none !important; display: block !important; }\n.yaye-hero-wave path { fill: rgba(255, 255, 255, 0.14) !important; }\n.yaye-hero-top { display: flex !important; align-items: center !important; justify-content: space-between !important; gap: 12px !important; flex-wrap: wrap !important; }\n.yaye-hero-brand { display: flex !important; align-items: center !important; gap: 14px !important; }\n.yaye-crest-ring {\n  width: 68px !important; height: 68px !important; min-width: 68px !important; max-width: 68px !important;\n  border-radius: 50% !important; padding: 3px !important;\n  background: conic-gradient(from 0deg, #d4af37, #fef08a, #f59e0b, #d4af37) !important;\n  box-shadow: 0 0 22px rgba(250, 204, 21, 0.65) !important;\n  display: flex !important; align-items: center !important; justify-content: center !important; overflow: hidden !important; flex-shrink: 0 !important;\n}\n.yaye-crest-ring img { width: 62px !important; height: 62px !important; max-width: 62px !important; max-height: 62px !important; border-radius: 50% !important; object-fit: cover !important; background: #ffffff !important; display: block !important; }\n.yaye-hero-title { margin: 0 !important; font-size: 1.2rem !important; font-weight: 800 !important; color: #ffffff !important; line-height: 1.35 !important; }\n.yaye-hero-sub { margin: 3px 0 0 !important; color: #fde68a !important; font-size: 0.82rem !important; }\n.yaye-hero-actions { display: flex !important; align-items: center !important; gap: 8px !important; flex-wrap: wrap !important; margin-top: 12px !important; }\n.yaye-glass-btn {\n  background: rgba(255, 255, 255, 0.16) !important; backdrop-filter: blur(10px) !important;\n  border: 1px solid rgba(255, 255, 255, 0.36) !important; color: #ffffff !important;\n  padding: 7px 13px !important; border-radius: 999px !important; font-size: 0.78rem !important; font-weight: 700 !important;\n  cursor: pointer !important; display: inline-flex !important; align-items: center !important; gap: 5px !important;\n  text-decoration: none !important; transition: transform 0.2s ease, background 0.2s ease !important;\n}\n.yaye-glass-btn:hover { background: rgba(255, 255, 255, 0.28) !important; transform: translateY(-2px) !important; }\n.yaye-gold-btn { background: linear-gradient(135deg, #d4af37, #f59e0b) !important; color: #0b192c !important; border: none !important; }\n.yaye-verse-glass { margin-top: 14px !important; background: rgba(255, 255, 255, 0.12) !important; border: 1px solid rgba(255, 255, 255, 0.24) !important; border-left: 4px solid #fde047 !important; border-radius: 16px !important; padding: 12px 15px !important; color: #ffffff !important; }\n.yaye-verse-tag { font-size: 0.7rem !important; font-weight: 800 !important; letter-spacing: 0.6px !important; color: #fef08a !important; text-transform: uppercase !important; margin-bottom: 4px !important; }\n.yaye-countdown-bar { margin-top: 12px !important; display: flex !important; align-items: center !important; justify-content: space-between !important; gap: 10px !important; flex-wrap: wrap !important; background: rgba(0, 0, 0, 0.26) !important; border: 1px solid rgba(254, 240, 138, 0.38) !important; border-radius: 16px !important; padding: 10px 14px !important; color: #ffffff !important; }\n.yaye-countdown-boxes { display: flex !important; gap: 7px !important; }\n.yaye-cd-unit { background: rgba(255, 255, 255, 0.15) !important; border: 1px solid rgba(255, 255, 255, 0.22) !important; border-radius: 12px !important; padding: 5px 10px !important; text-align: center !important; min-width: 48px !important; }\n.yaye-cd-num { display: block !important; font-size: 1rem !important; font-weight: 800 !important; color: #fef08a !important; line-height: 1.1 !important; }\n.yaye-cd-lbl { display: block !important; font-size: 0.65rem !important; color: #e2e8f0 !important; margin-top: 2px !important; }\n\n.yaye-cross-divider { display: flex !important; align-items: center !important; justify-content: center !important; gap: 12px !important; margin: 16px 0 20px !important; color: #fde047 !important; }\n.yaye-cross-divider::before, .yaye-cross-divider::after { content: '' !important; flex: 1 !important; height: 1.5px !important; background: linear-gradient(90deg, transparent, rgba(254, 240, 138, 0.85), transparent) !important; }\n.yaye-cross-icon { font-size: 0.95rem !important; font-weight: 800 !important; padding: 4px 12px !important; border-radius: 999px !important; background: rgba(255, 255, 255, 0.16) !important; border: 1px solid rgba(254, 240, 138, 0.6) !important; color: #fef08a !important; }\n\n.yaye-pill { display: inline-flex !important; align-items: center !important; gap: 5px !important; padding: 4px 12px !important; border-radius: 999px !important; font-size: 0.78rem !important; font-weight: 700 !important; }\n.yaye-pill-green { background: #dcfce7 !important; color: #166534 !important; border: 1px solid #86efac !important; }\n.yaye-pill-gold  { background: #fef9c3 !important; color: #854d0e !important; border: 1px solid #fde047 !important; }\n.yaye-pill-blue  { background: #dbeafe !important; color: #1e40af !important; border: 1px solid #93c5fd !important; }\n.yaye-pill-red   { background: #fee2e2 !important; color: #991b1b !important; border: 1px solid #fca5a5 !important; }\n\n.yaye-mobile-nav {\n  position: fixed !important; bottom: 10px !important; left: 10px !important; right: 10px !important; z-index: 9990 !important;\n  display: flex !important; justify-content: space-around !important; align-items: center !important;\n  background: var(--p-nav-bg) !important; backdrop-filter: blur(16px) !important;\n  -webkit-backdrop-filter: blur(16px) !important;\n  border: 1.5px solid rgba(254, 240, 138, 0.55) !important; border-radius: 999px !important; padding: 7px 6px !important;\n  box-shadow: 0 14px 32px rgba(0, 0, 0, 0.42) !important;\n}\n@media (min-width: 900px) { .yaye-mobile-nav { display: none !important; } }\n.yaye-mobile-nav a { color: #f1f5f9 !important; text-decoration: none !important; font-size: 0.7rem !important; font-weight: 700 !important; display: flex !important; flex-direction: column !important; align-items: center !important; gap: 2px !important; padding: 4px 10px !important; border-radius: 999px !important; }\n.yaye-mobile-nav a.active { background: rgba(254, 240, 138, 0.25) !important; color: #fef08a !important; }\n\nbutton[onclick*=\"theme\"], button[id*=\"style\"], .theme-btn, .style-btn, #themeFab { bottom: 76px !important; }\n\n#yaye-toast-container { position: fixed !important; top: 16px !important; right: 16px !important; z-index: 99999 !important; display: flex !important; flex-direction: column !important; gap: 8px !important; }\n.yaye-toast { background: var(--p-nav-bg) !important; color: #ffffff !important; border: 1px solid rgba(254, 240, 138, 0.55) !important; border-left: 4px solid #22c55e !important; padding: 11px 16px !important; border-radius: 14px !important; box-shadow: 0 12px 28px rgba(0, 0, 0, 0.35) !important; font-size: 0.86rem !important; font-weight: 600 !important; }\n\n.yaye-id-card { width: 340px !important; max-width: 100% !important; border-radius: 22px !important; overflow: hidden !important; border: 2.5px solid #d4af37 !important; background: linear-gradient(155deg, #ffffff 65%, #eff6ff 100%) !important; color: #0f172a !important; box-shadow: 0 18px 36px rgba(15, 23, 42, 0.32) !important; margin: 16px auto !important; }\n.yaye-cert-frame { max-width: 780px !important; margin: 20px auto !important; padding: 32px !important; background: #fffdf7 !important; color: #1e293b !important; border: 8px double #b45309 !important; outline: 2px solid #d4af37 !important; outline-offset: -14px !important; border-radius: 10px !important; text-align: center !important; }\n\n@media print {\n  @page { size: A4; margin: 12mm; }\n  html, body { background: #fff !important; color: #000 !important; padding-bottom: 0 !important; }\n  .no-print, .yaye-ambient-bg, .yaye-mobile-nav, #yaye-toast-container, .yaye-ticker-bar, .yaye-lang-bar, button { display: none !important; }\n}\n\n\n/* ==========================================================================\n   MOBILE HORIZONTAL SWIPE / ANTI-CLIPPING FIX (ALL 10 DASHBOARDS)\n   Fixes cut-off tables, wide cards, forms & nav bars when swiping left/right!\n   ========================================================================== */\nhtml, body {\n  max-width: 100% !important;\n  overflow-x: hidden !important;\n  box-sizing: border-box !important;\n}\n\nmain, .container, .wrap, .page-wrap, section {\n  max-width: 100% !important;\n  box-sizing: border-box !important;\n}\n\n/* Smooth Touch Horizontal Scroll Wrappers for ALL Tables */\n.yaye-scroll-x,\n.adm-table-wrap,\n.f22-tbl-wrap,\n.table-wrap {\n  display: block !important;\n  width: 100% !important;\n  max-width: 100% !important;\n  overflow-x: auto !important;\n  overflow-y: visible !important;\n  -webkit-overflow-scrolling: touch !important;\n  touch-action: pan-x pan-y !important;\n  padding-bottom: 8px !important;\n}\n\n.yaye-scroll-x::-webkit-scrollbar,\n.adm-table-wrap::-webkit-scrollbar,\n.f22-tbl-wrap::-webkit-scrollbar {\n  height: 7px;\n}\n.yaye-scroll-x::-webkit-scrollbar-thumb,\n.adm-table-wrap::-webkit-scrollbar-thumb,\n.f22-tbl-wrap::-webkit-scrollbar-thumb {\n  background: rgba(29, 78, 216, 0.45);\n  border-radius: 999px;\n}\n\n.yaye-scroll-x > table,\n.adm-table-wrap > table,\n.f22-tbl-wrap > table {\n  width: 100% !important;\n  min-width: 540px;\n  border-collapse: collapse;\n}\n\n/* Prevent CSS Grid / Flex children from blowing past mobile screen width */\n.adm-grid-2 > *,\n.adm-form-row > *,\n.p-grid > *,\n.p-row > *,\n.f22-grid > *,\n.f22-row > *,\n.hub-grid > * {\n  min-width: 0 !important;\n  max-width: 100% !important;\n}\n\n/* Mobile-first responsive adjustments */\n@media (max-width: 720px) {\n  .adm-grid-2,\n  .p-grid,\n  .f22-grid {\n    grid-template-columns: 1fr !important;\n  }\n  .adm-card,\n  .p-card,\n  .card,\n  .yaye-glass-card {\n    padding: 14px 12px !important;\n  }\n  .adm-subnav,\n  .p-nav {\n    flex-wrap: nowrap !important;\n    overflow-x: auto !important;\n    -webkit-overflow-scrolling: touch !important;\n    touch-action: pan-x pan-y !important;\n    white-space: nowrap !important;\n    padding-bottom: 10px !important;\n  }\n  .adm-subnav a,\n  .p-nav a {\n    flex-shrink: 0 !important;\n    white-space: nowrap !important;\n  }\n}\n\n\n/* ==========================================================================\n   ULTRA-LUXURY 2026 OUTER HOME DASHBOARD CARDS (1\u201310 \u2014 EVERY CARD 100% UNIQUE!)\n   Unique Shape + Unique Multi-Layer Background + Unique Pattern + Unique Icon Emblem + Unique CTA\n   ========================================================================== */\n.hub-grid {\n  display: grid !important;\n  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)) !important;\n  gap: 20px !important;\n  padding: 4px 2px 18px !important;\n}\n\n.hub-grid .hub-card {\n  position: relative !important;\n  overflow: hidden !important;\n  padding: 22px 20px 18px !important;\n  min-height: 215px !important;\n  display: flex !important;\n  flex-direction: column !important;\n  justify-content: space-between !important;\n  color: #ffffff !important;\n  text-decoration: none !important;\n  isolation: isolate !important;\n  transition: transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.32s ease, filter 0.32s ease !important;\n}\n\n/* Crisp typography inside all 10 outer cards */\n.hub-grid .hub-card > div:first-child {\n  position: relative !important;\n  z-index: 3 !important;\n}\n.hub-grid .hub-card h3 {\n  font-size: 1.15rem !important;\n  font-weight: 800 !important;\n  letter-spacing: -0.01em !important;\n  margin: 0 0 8px !important;\n  color: #ffffff !important;\n  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.28) !important;\n}\n.hub-grid .hub-card p {\n  font-size: 0.86rem !important;\n  line-height: 1.52 !important;\n  color: rgba(255, 255, 255, 0.93) !important;\n  margin: 0 0 16px !important;\n  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.2) !important;\n}\n.hub-grid .hub-card .foot {\n  position: relative !important;\n  z-index: 3 !important;\n  display: flex !important;\n  justify-content: space-between !important;\n  align-items: center !important;\n  gap: 10px !important;\n  padding-top: 10px !important;\n  border-top: 1px solid rgba(255, 255, 255, 0.2) !important;\n}\n\n.hub-grid .hub-card .tag-pill {\n  background: rgba(0, 0, 0, 0.24) !important;\n  backdrop-filter: blur(8px) !important;\n  -webkit-backdrop-filter: blur(8px) !important;\n  border: 1px solid rgba(255, 255, 255, 0.32) !important;\n  color: #ffffff !important;\n  padding: 5px 12px !important;\n  border-radius: 999px !important;\n  font-size: 0.74rem !important;\n  font-weight: 700 !important;\n}\n\n/* Upgraded \"Open ->\" CTA Pill */\n.hub-grid .hub-card .foot > span:last-child {\n  display: inline-flex !important;\n  align-items: center !important;\n  gap: 4px !important;\n  padding: 6px 14px !important;\n  border-radius: 999px !important;\n  background: rgba(255, 255, 255, 0.22) !important;\n  border: 1px solid rgba(255, 255, 255, 0.45) !important;\n  color: #ffffff !important;\n  font-size: 0.78rem !important;\n  font-weight: 800 !important;\n  backdrop-filter: blur(6px) !important;\n  transition: transform 0.22s ease, background 0.22s ease !important;\n}\n.hub-grid .hub-card:hover .foot > span:last-child {\n  transform: translateX(4px) !important;\n  background: rgba(255, 255, 255, 0.34) !important;\n}\n\n/* Watermark number + decorative SVG art layer injected by JS */\n.ycard-num-wm {\n  position: absolute !important;\n  top: 10px !important;\n  right: 16px !important;\n  font-size: 2.85rem !important;\n  font-weight: 900 !important;\n  line-height: 1 !important;\n  color: rgba(255, 255, 255, 0.14) !important;\n  letter-spacing: -0.04em !important;\n  pointer-events: none !important;\n  z-index: 1 !important;\n  font-family: 'Plus Jakarta Sans', sans-serif !important;\n}\n.ycard-svg-art {\n  position: absolute !important;\n  inset: 0 !important;\n  width: 100% !important;\n  height: 100% !important;\n  pointer-events: none !important;\n  z-index: 1 !important;\n  opacity: 0.85 !important;\n}\n\n/* Animated diagonal glass light sheen on hover */\n.hub-grid .hub-card::before {\n  content: '' !important;\n  position: absolute !important;\n  inset: 0 !important;\n  z-index: 2 !important;\n  pointer-events: none !important;\n  background: linear-gradient(125deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 36%, transparent 62%) !important;\n}\n\n/* --------------------------------------------------------------------------\n   CARD 1: CHAIRPERSON \u2014 IMPERIAL CROWN ROYALTY (Beveled Sculpted Cut + Gold Halo)\n   -------------------------------------------------------------------------- */\n.hub-grid .hub-card:nth-child(1) {\n  border-radius: 34px 8px 34px 8px !important;\n  background:\n    radial-gradient(circle at 92% 14%, rgba(250, 204, 21, 0.42), transparent 46%),\n    radial-gradient(circle at 8% 92%, rgba(56, 189, 248, 0.28), transparent 50%),\n    repeating-linear-gradient(45deg, rgba(254, 240, 138, 0.06) 0, rgba(254, 240, 138, 0.06) 1px, transparent 1px, transparent 18px),\n    linear-gradient(135deg, #0b1437 0%, #1e3a8a 48%, #92400e 100%) !important;\n  border: 2px solid rgba(250, 204, 21, 0.72) !important;\n  box-shadow: 0 18px 38px rgba(11, 20, 55, 0.4), inset 0 0 0 1px rgba(254, 240, 138, 0.24) !important;\n}\n.hub-grid .hub-card:nth-child(1) .ic {\n  border-radius: 50% !important;\n  width: 58px !important; height: 58px !important;\n  background: conic-gradient(from 0deg, #b45309, #fef08a, #d97706, #fde047, #b45309) !important;\n  padding: 3px !important;\n  border: 2px solid #fef08a !important;\n  box-shadow: 0 0 22px rgba(250, 204, 21, 0.58) !important;\n}\n.hub-grid .hub-card:nth-child(1) .foot > span:last-child {\n  background: linear-gradient(135deg, #fde047, #f59e0b) !important;\n  color: #0b1437 !important;\n  border: none !important;\n  box-shadow: 0 4px 14px rgba(245, 158, 11, 0.45) !important;\n}\n\n/* --------------------------------------------------------------------------\n   CARD 2: SECRETARY \u2014 ARCTIC FOLIO EDITORIAL (Open-Book Leaf + Blueprint Grid)\n   -------------------------------------------------------------------------- */\n.hub-grid .hub-card:nth-child(2) {\n  border-radius: 8px 36px 8px 36px !important;\n  border-left: 6px solid #7dd3fc !important;\n  border-top: 1.5px solid rgba(186, 230, 253, 0.55) !important;\n  border-right: 1.5px solid rgba(186, 230, 253, 0.45) !important;\n  border-bottom: 1.5px solid rgba(186, 230, 253, 0.45) !important;\n  background:\n    radial-gradient(circle at 86% 85%, rgba(34, 211, 238, 0.42), transparent 50%),\n    linear-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px),\n    linear-gradient(90deg, rgba(255, 255, 255, 0.08) 1px, transparent 1px),\n    linear-gradient(135deg, #0c4a6e 0%, #0284c7 52%, #06b6d4 100%) !important;\n  background-size: auto, 22px 22px, 22px 22px, auto !important;\n  box-shadow: 0 18px 36px rgba(2, 132, 199, 0.34) !important;\n}\n.hub-grid .hub-card:nth-child(2) .ic {\n  border-radius: 6px 20px 6px 20px !important;\n  background: rgba(186, 230, 253, 0.24) !important;\n  border: 2px solid #bae6fd !important;\n  box-shadow: 0 8px 18px rgba(6, 182, 212, 0.38) !important;\n}\n.hub-grid .hub-card:nth-child(2) .foot > span:last-child {\n  border-radius: 6px 16px 6px 16px !important;\n  background: rgba(186, 230, 253, 0.28) !important;\n}\n\n/* --------------------------------------------------------------------------\n   CARD 3: TREASURER \u2014 EMERALD VAULT SHIELD (Shield Bottom Curve + Bullion Stripes)\n   -------------------------------------------------------------------------- */\n.hub-grid .hub-card:nth-child(3) {\n  border-radius: 16px 16px 42px 42px !important;\n  border: 2px solid rgba(110, 231, 183, 0.65) !important;\n  border-bottom: 5px solid #fbbf24 !important;\n  background:\n    radial-gradient(circle at 90% 18%, rgba(251, 191, 36, 0.45), transparent 46%),\n    repeating-linear-gradient(-45deg, rgba(255, 255, 255, 0.06) 0, rgba(255, 255, 255, 0.06) 2px, transparent 2px, transparent 14px),\n    linear-gradient(135deg, #052e16 0%, #047857 52%, #b45309 100%) !important;\n  box-shadow: 0 18px 38px rgba(4, 120, 87, 0.38) !important;\n}\n.hub-grid .hub-card:nth-child(3) .ic {\n  border-radius: 14px 14px 28px 28px !important;\n  background: linear-gradient(145deg, rgba(16, 185, 129, 0.42), rgba(245, 158, 11, 0.35)) !important;\n  border: 2px solid #fcd34d !important;\n}\n.hub-grid .hub-card:nth-child(3) .foot > span:last-child {\n  background: linear-gradient(135deg, #10b981, #fbbf24) !important;\n  color: #052e16 !important;\n  border: none !important;\n}\n\n/* --------------------------------------------------------------------------\n   CARD 4: AUDITOR \u2014 CRYSTAL PRISM ARCHITECT (Sharp Asymmetric Cut + Crystal Dots)\n   -------------------------------------------------------------------------- */\n.hub-grid .hub-card:nth-child(4) {\n  border-radius: 10px 38px 10px 38px !important;\n  border: 2px solid rgba(196, 181, 253, 0.72) !important;\n  background:\n    radial-gradient(circle at 12% 16%, rgba(232, 121, 249, 0.38), transparent 44%),\n    radial-gradient(circle at 88% 88%, rgba(56, 189, 248, 0.38), transparent 48%),\n    radial-gradient(rgba(255, 255, 255, 0.16) 1.5px, transparent 1.5px),\n    linear-gradient(135deg, #2e1065 0%, #6d28d9 52%, #2563eb 100%) !important;\n  background-size: auto, auto, 18px 18px, auto !important;\n  box-shadow: 0 18px 38px rgba(109, 40, 217, 0.38) !important;\n}\n.hub-grid .hub-card:nth-child(4) .ic {\n  border-radius: 14px !important;\n  transform: rotate(-6deg) !important;\n  background: rgba(233, 213, 255, 0.24) !important;\n  border: 2px solid #e9d5ff !important;\n  box-shadow: 0 0 20px rgba(192, 132, 252, 0.5) !important;\n}\n.hub-grid .hub-card:nth-child(4) .foot > span:last-child {\n  border-radius: 8px !important;\n  background: rgba(255, 255, 255, 0.24) !important;\n}\n\n/* --------------------------------------------------------------------------\n   CARD 5: DEACON \u2014 SUNSET TERRACOTTA ARCH (Warm Scalloped Top + Cross-Hatch)\n   -------------------------------------------------------------------------- */\n.hub-grid .hub-card:nth-child(5) {\n  border-radius: 38px 38px 14px 14px !important;\n  border: 2px solid rgba(253, 224, 71, 0.65) !important;\n  background:\n    radial-gradient(circle at 84% 16%, rgba(254, 240, 138, 0.45), transparent 45%),\n    repeating-linear-gradient(60deg, rgba(255, 255, 255, 0.06) 0, rgba(255, 255, 255, 0.06) 1px, transparent 1px, transparent 16px),\n    repeating-linear-gradient(-60deg, rgba(255, 255, 255, 0.06) 0, rgba(255, 255, 255, 0.06) 1px, transparent 1px, transparent 16px),\n    linear-gradient(135deg, #7c2d12 0%, #ea580c 52%, #eab308 100%) !important;\n  box-shadow: 0 18px 38px rgba(234, 88, 12, 0.36) !important;\n}\n.hub-grid .hub-card:nth-child(5) .ic {\n  border-radius: 60% 40% 45% 55% / 55% 45% 55% 45% !important;\n  background: rgba(254, 240, 138, 0.26) !important;\n  border: 2px solid #fef08a !important;\n}\n\n/* --------------------------------------------------------------------------\n   CARD 6: SPECIAL GIFTS \u2014 RUBY SATIN GIFT BOX (Plush Pillowed + Champagne Ribbon)\n   -------------------------------------------------------------------------- */\n.hub-grid .hub-card:nth-child(6) {\n  border-radius: 30px !important;\n  border: 2px solid rgba(253, 164, 175, 0.72) !important;\n  background:\n    linear-gradient(90deg, transparent 74%, rgba(254, 240, 138, 0.14) 74%, rgba(254, 240, 138, 0.14) 80%, transparent 80%),\n    radial-gradient(circle at 18% 82%, rgba(251, 191, 36, 0.42), transparent 48%),\n    radial-gradient(rgba(255, 255, 255, 0.18) 1.5px, transparent 1.5px),\n    linear-gradient(135deg, #881337 0%, #e11d48 52%, #f59e0b 100%) !important;\n  background-size: auto, auto, 24px 24px, auto !important;\n  box-shadow: 0 18px 38px rgba(225, 29, 72, 0.38) !important;\n}\n.hub-grid .hub-card:nth-child(6) .ic {\n  border-radius: 50% !important;\n  background: radial-gradient(circle, rgba(254, 240, 138, 0.45), rgba(225, 29, 72, 0.3)) !important;\n  border: 2.5px dashed #fef08a !important;\n}\n.hub-grid .hub-card:nth-child(6) .foot > span:last-child {\n  background: linear-gradient(135deg, #fff1f2, #fde68a) !important;\n  color: #881337 !important;\n  border: none !important;\n}\n\n/* --------------------------------------------------------------------------\n   CARD 7: SUGGESTIONS & POLLS \u2014 TURQUOISE SPEECH-BUBBLE (Signature Dialogue Corner!)\n   -------------------------------------------------------------------------- */\n.hub-grid .hub-card:nth-child(7) {\n  border-radius: 34px 34px 34px 4px !important;\n  border: 2px solid rgba(153, 246, 228, 0.72) !important;\n  background:\n    radial-gradient(circle at 90% 20%, rgba(56, 189, 248, 0.42), transparent 46%),\n    repeating-radial-gradient(circle at 0% 100%, rgba(255, 255, 255, 0.08) 0, rgba(255, 255, 255, 0.08) 2px, transparent 2px, transparent 22px),\n    linear-gradient(135deg, #134e4a 0%, #0d9488 50%, #0284c7 100%) !important;\n  box-shadow: 0 18px 38px rgba(13, 148, 136, 0.36) !important;\n}\n.hub-grid .hub-card:nth-child(7) .ic {\n  border-radius: 20px 20px 20px 4px !important;\n  background: rgba(153, 246, 228, 0.24) !important;\n  border: 2px solid #99f6e4 !important;\n}\n.hub-grid .hub-card:nth-child(7) .foot > span:last-child {\n  border-radius: 16px 16px 16px 4px !important;\n}\n\n/* --------------------------------------------------------------------------\n   CARD 8: ELDERS & PRAYER \u2014 SACRED CATHEDRAL ARCH (Tall Arched Sanctuary Top!)\n   -------------------------------------------------------------------------- */\n.hub-grid .hub-card:nth-child(8) {\n  border-radius: 48px 48px 18px 18px !important;\n  border: 2px solid rgba(240, 171, 252, 0.72) !important;\n  border-top: 4px solid #fde047 !important;\n  background:\n    radial-gradient(circle at 50% 0%, rgba(253, 224, 71, 0.36), transparent 52%),\n    radial-gradient(circle at 90% 88%, rgba(244, 114, 182, 0.38), transparent 48%),\n    linear-gradient(145deg, #3b0764 0%, #7e22ce 48%, #db2777 100%) !important;\n  box-shadow: 0 20px 40px rgba(126, 34, 206, 0.4) !important;\n}\n.hub-grid .hub-card:nth-child(8) .ic {\n  border-radius: 28px 28px 10px 10px !important;\n  background: linear-gradient(180deg, rgba(254, 240, 138, 0.36), rgba(219, 39, 119, 0.28)) !important;\n  border: 2px solid #f5d0fe !important;\n  box-shadow: 0 0 20px rgba(240, 171, 252, 0.48) !important;\n}\n\n/* --------------------------------------------------------------------------\n   CARD 9: MEMBERSHIP & FAMILY \u2014 BOTANICAL LEAF CREST (Organic Petal Corners!)\n   -------------------------------------------------------------------------- */\n.hub-grid .hub-card:nth-child(9) {\n  border-radius: 42px 6px 42px 6px !important;\n  border: 2px solid rgba(134, 239, 172, 0.72) !important;\n  background:\n    radial-gradient(circle at 86% 14%, rgba(163, 230, 53, 0.38), transparent 45%),\n    radial-gradient(circle at 14% 86%, rgba(45, 212, 191, 0.35), transparent 48%),\n    radial-gradient(circle at 12px 12px, rgba(255, 255, 255, 0.14) 2px, transparent 2px),\n    linear-gradient(135deg, #14532d 0%, #16a34a 50%, #0d9488 100%) !important;\n  background-size: auto, auto, 26px 26px, auto !important;\n  box-shadow: 0 18px 38px rgba(22, 163, 74, 0.36) !important;\n}\n.hub-grid .hub-card:nth-child(9) .ic {\n  border-radius: 26px 6px 26px 6px !important;\n  background: rgba(187, 247, 208, 0.25) !important;\n  border: 2px solid #bbf7d0 !important;\n}\n.hub-grid .hub-card:nth-child(9) .foot > span:last-child {\n  border-radius: 18px 4px 18px 4px !important;\n  background: linear-gradient(135deg, #dcfce7, #86efac) !important;\n  color: #14532d !important;\n  border: none !important;\n}\n\n/* --------------------------------------------------------------------------\n   CARD 10: PUBLIC READING HUB \u2014 SUNRISE EDITORIAL BANNER (Pill-Right Headline!)\n   -------------------------------------------------------------------------- */\n.hub-grid .hub-card:nth-child(10) {\n  border-radius: 14px 40px 40px 14px !important;\n  border: 2px solid rgba(254, 240, 138, 0.72) !important;\n  border-top: 5px solid #22c55e !important;\n  border-bottom: 5px solid #ef4444 !important;\n  background:\n    radial-gradient(circle at 50% 10%, rgba(254, 240, 138, 0.36), transparent 48%),\n    repeating-linear-gradient(135deg, rgba(255, 255, 255, 0.07) 0, rgba(255, 255, 255, 0.07) 2px, transparent 2px, transparent 20px),\n    linear-gradient(125deg, #991b1b 0%, #d97706 46%, #1d4ed8 100%) !important;\n  box-shadow: 0 20px 42px rgba(153, 27, 27, 0.38) !important;\n}\n.hub-grid .hub-card:nth-child(10) .ic {\n  border-radius: 14px 28px 28px 14px !important;\n  background: rgba(254, 240, 138, 0.26) !important;\n  border: 2px solid #fef08a !important;\n}\n.hub-grid .hub-card:nth-child(10) .foot > span:last-child {\n  background: linear-gradient(135deg, #fef08a, #ffffff) !important;\n  color: #7f1d1d !important;\n  border: none !important;\n}\n\n/* Lift hover effect tailored cleanly */\n.hub-grid .hub-card:hover {\n  transform: translateY(-7px) scale(1.018) !important;\n  filter: brightness(1.05) !important;\n}\n";
const PREMIUM_JS = "(function () {\n  if (window.__yayePremiumLoaded) return;\n  window.__yayePremiumLoaded = true;\n\n  function detectLang() {\n    var p = new URLSearchParams(window.location.search).get('lang');\n    if (p === 'en' || p === 'sid' || p === 'am') return p;\n    var m = document.cookie.match(/yaye_lang=(am|en|sid)/);\n    return m ? m[1] : 'am';\n  }\n  var activeLang = detectLang();\n\n  if ('serviceWorker' in navigator) {\n    window.addEventListener('load', function () {\n      navigator.serviceWorker.register('/sw.js').catch(function () {});\n    });\n  }\n\n  var deferredPrompt = null;\n  window.addEventListener('beforeinstallprompt', function (e) {\n    e.preventDefault();\n    deferredPrompt = e;\n    var btn = document.getElementById('yaye-pwa-install-btn');\n    if (btn) {\n      btn.style.display = 'inline-flex';\n      btn.onclick = function () {\n        if (!deferredPrompt) return;\n        deferredPrompt.prompt();\n        deferredPrompt.userChoice.then(function () { deferredPrompt = null; btn.style.display = 'none'; });\n      };\n    }\n  });\n\n  var savedTheme = localStorage.getItem('yaye-theme');\n  if (savedTheme === 'dark') document.documentElement.classList.add('yaye-dark');\n  if (savedTheme === 'light') document.documentElement.classList.add('yaye-light');\n\n  window.showYayeToast = function (msg, borderColor) {\n    var container = document.getElementById('yaye-toast-container');\n    if (!container) {\n      container = document.createElement('div');\n      container.id = 'yaye-toast-container';\n      document.body.appendChild(container);\n    }\n    var toast = document.createElement('div');\n    toast.className = 'yaye-toast';\n    toast.style.borderLeftColor = borderColor || '#22c55e';\n    toast.textContent = msg;\n    container.appendChild(toast);\n    setTimeout(function () { toast.remove(); }, 3400);\n  };\n\n  window.toggleYayeTheme = function () {\n    var html = document.documentElement;\n    if (html.classList.contains('yaye-dark')) {\n      html.classList.remove('yaye-dark'); html.classList.add('yaye-light');\n      localStorage.setItem('yaye-theme', 'light');\n      window.showYayeToast(activeLang === 'en' ? '\u2600\ufe0f Soft Daylight Mode' : (activeLang === 'sid' ? '\u2600\ufe0f Xawishshu Gara' : '\u2600\ufe0f \u1265\u122d\u1203\u1295 \u1308\u133d\u1273 \u1260\u122d\u1277\u120d'));\n    } else if (html.classList.contains('yaye-light')) {\n      html.classList.remove('yaye-light'); localStorage.removeItem('yaye-theme');\n      window.showYayeToast(activeLang === 'en' ? '\ud83c\udfa8 Unique Portal Signature Theme' : (activeLang === 'sid' ? '\ud83c\udfa8 Baxxino Daashiboorde Gara' : '\ud83c\udfa8 \u12e8\u12a5\u12eb\u1295\u12f3\u1295\u12f1 \u12f3\u123d\u1266\u122d\u12f5 \u120d\u12e9 \u12cd\u1265 \u1308\u133d\u1273'));\n    } else {\n      html.classList.add('yaye-dark'); localStorage.setItem('yaye-theme', 'dark');\n      window.showYayeToast(activeLang === 'en' ? '\ud83c\udf19 Evening Glass Mode' : (activeLang === 'sid' ? '\ud83c\udf19 Hashshate Gara' : '\ud83c\udf19 \u12e8\u121d\u123d\u1275 \u1218\u1235\u1273\u12c8\u1275 \u1308\u133d\u1273 \u1260\u122d\u1277\u120d'));\n    }\n  };\n\n  function runCounters() {\n    document.querySelectorAll('[data-count]').forEach(function (el) {\n      var target = parseInt(el.getAttribute('data-count'), 10) || 0;\n      var start = performance.now();\n      function step(now) {\n        var p = Math.min((now - start) / 850, 1);\n        el.textContent = Math.floor(p * target).toLocaleString();\n        if (p < 1) requestAnimationFrame(step);\n        else el.textContent = target.toLocaleString();\n      }\n      requestAnimationFrame(step);\n    });\n  }\n\n  function startCountdown() {\n    if (!document.getElementById('yaye-countdown')) return;\n    function update() {\n      var now = new Date();\n      var target = new Date(now);\n      var diffDays = (7 - now.getDay()) % 7;\n      target.setDate(now.getDate() + (diffDays === 0 && now.getHours() >= 9 ? 7 : diffDays));\n      target.setHours(9, 0, 0, 0);\n      var diff = Math.max(0, target - now);\n      var set = function (id, v) { var e = document.getElementById(id); if (e) e.textContent = String(v).padStart(2, '0'); };\n      set('cd-days', Math.floor(diff / 86400000));\n      set('cd-hours', Math.floor((diff % 86400000) / 3600000));\n      set('cd-mins', Math.floor((diff % 3600000) / 60000));\n      set('cd-secs', Math.floor((diff % 60000) / 1000));\n    }\n    update();\n    setInterval(update, 1000);\n  }\n\n  window.prayForRequest = async function (id, btn) {\n    try {\n      btn.disabled = true;\n      var res = await fetch('/api/pray/' + id, { method: 'POST' });\n      var data = await res.json();\n      if (data && typeof data.prayed_count !== 'undefined') {\n        var lbl = activeLang === 'en' ? '\ud83d\ude4f Prayed' : (activeLang === 'sid' ? '\ud83d\ude4f Huuccoommo' : '\ud83d\ude4f \u12a0\u1265\u122c \u1338\u120d\u12eb\u1208\u1201');\n        btn.innerHTML = lbl + ' (' + data.prayed_count + ')';\n        window.showYayeToast(activeLang === 'en' ? '\ud83d\ude4f Prayer recorded! God bless you.' : (activeLang === 'sid' ? '\ud83d\ude4f Huucatto borreessantino!' : '\ud83d\ude4f \u1338\u120e\u1275\u12ce \u1270\u1218\u12dd\u130d\u1267\u120d!'));\n      }\n    } catch (_) { btn.disabled = false; }\n  };\n\n  function injectMobileNav() {\n    if (document.querySelector('.yaye-mobile-nav')) return;\n    var p = window.location.pathname;\n    var Lbl = activeLang === 'en'\n      ? { home: 'Home', hub: 'Hub', pray: 'Prayer', gift: 'Give', staff: 'Staff' }\n      : (activeLang === 'sid'\n        ? { home: 'Minu', hub: 'Egensiisa', pray: 'Huucatto', gift: 'Aatto', staff: 'Massaago' }\n        : { home: '\u1218\u1290\u123b', hub: '\u121b\u1235\u1273\u12c8\u1242\u12eb', pray: '\u1338\u120e\u1275', gift: '\u1235\u1326\u1273', staff: '\u1218\u122a\u12ce\u127d' });\n    var q = '?lang=' + activeLang;\n    var nav = document.createElement('nav');\n    nav.className = 'yaye-mobile-nav no-print';\n    nav.innerHTML =\n      '<a href=\"/' + q + '\" class=\"' + (p === '/' ? 'active' : '') + '\">\ud83c\udfe0<span>' + Lbl.home + '</span></a>' +\n      '<a href=\"/public-hub' + q + '\" class=\"' + (p.startsWith('/public-hub') ? 'active' : '') + '\">\ud83d\udce2<span>' + Lbl.hub + '</span></a>' +\n      '<a href=\"/prayer-wall' + q + '\" class=\"' + (p.startsWith('/prayer-wall') ? 'active' : '') + '\">\ud83d\ude4f<span>' + Lbl.pray + '</span></a>' +\n      '<a href=\"/special-gifts' + q + '\" class=\"' + (p.startsWith('/special-gifts') ? 'active' : '') + '\">\ud83c\udf81<span>' + Lbl.gift + '</span></a>' +\n      '<a href=\"/login' + q + '\" class=\"' + (p.startsWith('/login') ? 'active' : '') + '\">\ud83d\udd10<span>' + Lbl.staff + '</span></a>';\n    document.body.appendChild(nav);\n  }\n\n\n  function wrapAllTablesForSwipe() {\n    document.querySelectorAll('table').forEach(function (tbl) {\n      if (tbl.closest('.yaye-scroll-x, .adm-table-wrap, .f22-tbl-wrap, .table-wrap')) return;\n      var wrap = document.createElement('div');\n      wrap.className = 'yaye-scroll-x';\n      tbl.parentNode.insertBefore(wrap, tbl);\n      wrap.appendChild(tbl);\n    });\n  }\n\n\n  function enhanceHomeHubCards() {\n    var cards = document.querySelectorAll('.hub-grid .hub-card');\n    if (!cards.length) return;\n    var svgs = [\n      // 1. Chairperson: Royal Crown Wave & Gold Rings\n      '<svg class=\"ycard-svg-art\" viewBox=\"0 0 320 200\" preserveAspectRatio=\"none\"><circle cx=\"285\" cy=\"36\" r=\"56\" fill=\"none\" stroke=\"rgba(254,240,138,0.22)\" stroke-width=\"2\"/><circle cx=\"285\" cy=\"36\" r=\"36\" fill=\"none\" stroke=\"rgba(254,240,138,0.18)\" stroke-width=\"1.5\" stroke-dasharray=\"5 4\"/><path d=\"M0,170 Q80,138 160,166 T320,148 L320,200 L0,200 Z\" fill=\"rgba(254,240,138,0.08)\"/></svg>',\n      // 2. Secretary: Editorial Diagonal Folio Ribbon\n      '<svg class=\"ycard-svg-art\" viewBox=\"0 0 320 200\" preserveAspectRatio=\"none\"><polygon points=\"210,0 320,0 320,135\" fill=\"rgba(186,230,253,0.12)\"/><line x1=\"190\" y1=\"0\" x2=\"320\" y2=\"145\" stroke=\"rgba(186,230,253,0.28)\" stroke-width=\"1.5\"/><circle cx=\"270\" cy=\"155\" r=\"44\" fill=\"rgba(255,255,255,0.06)\"/></svg>',\n      // 3. Treasurer: Vault Bullion Arcs\n      '<svg class=\"ycard-svg-art\" viewBox=\"0 0 320 200\" preserveAspectRatio=\"none\"><circle cx=\"290\" cy=\"165\" r=\"78\" fill=\"none\" stroke=\"rgba(251,191,36,0.2)\" stroke-width=\"2\"/><circle cx=\"290\" cy=\"165\" r=\"52\" fill=\"none\" stroke=\"rgba(110,231,183,0.22)\" stroke-width=\"1.5\"/><path d=\"M0,165 C90,195 230,135 320,175 L320,200 L0,200 Z\" fill=\"rgba(251,191,36,0.09)\"/></svg>',\n      // 4. Auditor: Precision Geometric Prism & Tech Brackets\n      '<svg class=\"ycard-svg-art\" viewBox=\"0 0 320 200\" preserveAspectRatio=\"none\"><polygon points=\"265,18 302,42 292,86 248,92 230,52\" fill=\"rgba(233,213,255,0.1)\" stroke=\"rgba(233,213,255,0.28)\" stroke-width=\"1.5\"/><path d=\"M18,162 L18,182 L38,182\" fill=\"none\" stroke=\"rgba(255,255,255,0.26)\" stroke-width=\"2\"/></svg>',\n      // 5. Deacon: Warm Sunburst Rays\n      '<svg class=\"ycard-svg-art\" viewBox=\"0 0 320 200\" preserveAspectRatio=\"none\"><circle cx=\"285\" cy=\"30\" r=\"65\" fill=\"rgba(254,240,138,0.11)\"/><g stroke=\"rgba(254,240,138,0.18)\" stroke-width=\"1.5\"><line x1=\"285\" y1=\"30\" x2=\"205\" y2=\"95\"/><line x1=\"285\" y1=\"30\" x2=\"235\" y2=\"120\"/><line x1=\"285\" y1=\"30\" x2=\"275\" y2=\"130\"/></g></svg>',\n      // 6. Special Gifts: Festive Champagne Curves & Sparkles\n      '<svg class=\"ycard-svg-art\" viewBox=\"0 0 320 200\" preserveAspectRatio=\"none\"><path d=\"M0,152 Q110,120 210,158 T320,132 L320,200 L0,200 Z\" fill=\"rgba(255,241,242,0.1)\"/><circle cx=\"242\" cy=\"48\" r=\"4\" fill=\"rgba(254,240,138,0.55)\"/><circle cx=\"268\" cy=\"76\" r=\"2.5\" fill=\"rgba(254,240,138,0.5)\"/><circle cx=\"222\" cy=\"82\" r=\"3\" fill=\"rgba(255,255,255,0.4)\"/></svg>',\n      // 7. Suggestions & Polls: Soundwave / Dialogue Ripples\n      '<svg class=\"ycard-svg-art\" viewBox=\"0 0 320 200\" preserveAspectRatio=\"none\"><path d=\"M0,135 Q60,105 120,135 T240,135 T320,120\" fill=\"none\" stroke=\"rgba(153,246,228,0.25)\" stroke-width=\"2\"/><path d=\"M0,152 Q60,122 120,152 T240,152 T320,138\" fill=\"none\" stroke=\"rgba(153,246,228,0.16)\" stroke-width=\"1.5\"/></svg>',\n      // 8. Elders & Prayer: Sanctuary Cathedral Light Arch\n      '<svg class=\"ycard-svg-art\" viewBox=\"0 0 320 200\" preserveAspectRatio=\"none\"><path d=\"M100,200 L100,72 Q160,10 220,72 L220,200 Z\" fill=\"rgba(254,240,138,0.08)\" stroke=\"rgba(245,208,254,0.22)\" stroke-width=\"1.5\"/></svg>',\n      // 9. Membership & Family: Organic Botanical Leaf Sweeps\n      '<svg class=\"ycard-svg-art\" viewBox=\"0 0 320 200\" preserveAspectRatio=\"none\"><path d=\"M220,195 C235,120 280,85 320,70 L320,200 Z\" fill=\"rgba(187,247,208,0.14)\"/><path d=\"M245,195 Q275,135 318,108\" fill=\"none\" stroke=\"rgba(187,247,208,0.28)\" stroke-width=\"1.5\"/></svg>',\n      // 10. Public Hub: Broadcast Signal Waves\n      '<svg class=\"ycard-svg-art\" viewBox=\"0 0 320 200\" preserveAspectRatio=\"none\"><path d=\"M230,190 A90,90 0 0,1 320,100\" fill=\"none\" stroke=\"rgba(254,240,138,0.24)\" stroke-width=\"2\"/><path d=\"M258,190 A62,62 0 0,1 320,128\" fill=\"none\" stroke=\"rgba(254,240,138,0.28)\" stroke-width=\"2\"/><path d=\"M284,190 A36,36 0 0,1 320,154\" fill=\"none\" stroke=\"rgba(255,255,255,0.34)\" stroke-width=\"2\"/></svg>'\n    ];\n    cards.forEach(function (card, idx) {\n      if (card.querySelector('.ycard-num-wm')) return;\n      var wm = document.createElement('span');\n      wm.className = 'ycard-num-wm';\n      wm.textContent = String(idx + 1).padStart(2, '0');\n      card.appendChild(wm);\n      var artWrap = document.createElement('div');\n      artWrap.innerHTML = svgs[idx % svgs.length];\n      if (artWrap.firstChild) card.appendChild(artWrap.firstChild);\n    });\n  }\n\n  function initAll() {\n    enhanceHomeHubCards();\n    wrapAllTablesForSwipe();\n    runCounters();\n    startCountdown();\n    injectMobileNav();\n    var params = new URLSearchParams(window.location.search);\n    if (params.get('saved') || params.get('ok')) {\n      window.showYayeToast(activeLang === 'en' ? '\u2705 Saved successfully!' : (activeLang === 'sid' ? '\u2705 Garunni maareessamino!' : '\u2705 \u1218\u1228\u1303\u12ce \u1260\u1270\u1233\u12ab \u1201\u1294\u1273 \u1270\u1218\u12dd\u130d\u1267\u120d!'));\n    }\n  }\n\n  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', initAll);\n  else initAll();\n})();\n";
const MANIFEST_JSON = "{\n  \"name\": \"Ethiopia Misgana Evangelical Church - Yaye Local Church Portal\",\n  \"short_name\": \"Yaye Church\",\n  \"start_url\": \"/\",\n  \"display\": \"standalone\",\n  \"background_color\": \"#0d2149\",\n  \"theme_color\": \"#1d4ed8\",\n  \"icons\": [{ \"src\": \"/logo.png\", \"sizes\": \"192x192\", \"type\": \"image/png\" }]\n}";
const SW_JS = "const CACHE_NAME = 'yaye-church-v35-10-luxury-themes';\nself.addEventListener('install', () => { self.skipWaiting(); });\nself.addEventListener('activate', (e) => {\n  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))));\n  self.clients.claim();\n});\nself.addEventListener('fetch', (e) => {\n  if (e.request.method !== 'GET') return;\n  e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));\n});\n";

function detectPortalKey(urlPath) {
  const p = String(urlPath || '/').toLowerCase();
  if (p === '/' || p === '') return 'home';
  if (p.startsWith('/chairperson') || p.startsWith('/admin/search') || p.startsWith('/staff/')) return 'chairperson';
  if (p.startsWith('/secretary') || p.startsWith('/official-id')) return 'secretary';
  if (p.startsWith('/treasurer') || p.startsWith('/finance')) return 'treasurer';
  if (p.startsWith('/auditor')) return 'auditor';
  if (p.startsWith('/deacon') || p.startsWith('/qr-checkin')) return 'deacon';
  if (p.startsWith('/special-gifts') || p.startsWith('/fundraising') || p.startsWith('/pledges') || p.startsWith('/my-giving')) return 'gifts';
  if (p.startsWith('/suggestions') || p.startsWith('/polls') || p.startsWith('/testimonies')) return 'suggestions';
  if (p.startsWith('/elders') || p.startsWith('/pastor-qa') || p.startsWith('/prayer-wall') || p.startsWith('/fasting-guide') || p.startsWith('/baptism-class') || p.startsWith('/cell-groups')) return 'elders';
  if (p.startsWith('/membership-form') || p.startsWith('/my-portal') || p.startsWith('/families') || p.startsWith('/sunday-school') || p.startsWith('/volunteers') || p.startsWith('/transfer-letter') || p.startsWith('/member-card') || p.startsWith('/verify-member')) return 'membership';
  if (p.startsWith('/public-hub') || p.startsWith('/live') || p.startsWith('/verse-poster') || p.startsWith('/greeting-card') || p.startsWith('/library') || p.startsWith('/sermons') || p.startsWith('/hymns') || p.startsWith('/bible-plan') || p.startsWith('/calendar') || p.startsWith('/gallery') || p.startsWith('/analytics') || p.startsWith('/weekly-roster')) return 'hub';
  if (p.startsWith('/login')) return 'login';
  if (p.startsWith('/certificate')) return 'certificate';
  return 'home';
}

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

async function sendTelegramChannelBroadcast(message) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const channelId = process.env.TELEGRAM_CHANNEL_ID || '@yayemisiganachurch';
  if (!token || !channelId) return false;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: channelId,
        text: `⛪ *የያዬ አጥቢያ ቤተክርስቲያን — Yaye Local Church*\n${message}\n\n🔗 https://t.me/yayemisiganachurch`,
        parse_mode: 'Markdown'
      })
    });
    return true;
  } catch (_) { return false; }
}

function getPwaHeadTags() {
  return `
    <!-- yaye-premium-injected -->
    <meta name="theme-color" content="#1d4ed8" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <link rel="manifest" href="/manifest.json" />
    <style id="yaye-premium-inline-css">${MASTER_CSS}</style>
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
    <div class="yaye-ticker-bar no-print">
      <span class="yaye-ticker-badge">📢 ${L(lang, 'መልዕክት', 'Notice', 'Egensiisa')}</span>
      <div class="yaye-ticker-track"><span class="yaye-ticker-text">${ticker}</span></div>
    </div>

    <section class="yaye-hero-wrap">
      <div class="yaye-hero-top">
        <div class="yaye-hero-brand">
          <div class="yaye-crest-ring" style="width:68px;height:68px;border-radius:50%;overflow:hidden;flex-shrink:0;">
            <img src="/logo.png" alt="Yaye Church Logo" style="width:62px;height:62px;max-width:62px;max-height:62px;border-radius:50%;object-fit:cover;display:block;" onerror="this.style.display='none'" />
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
        <button type="button" class="yaye-glass-btn" onclick="toggleYayeTheme()">🎨 ${L(lang, 'ገጽታ ቀይር', 'Theme', 'Gara Soorri')}</button>
        <a href="/live?lang=${lang}" class="yaye-glass-btn" style="background:rgba(220,38,38,0.34) !important;border-color:#fca5a5 !important;">🔴 ${L(lang, 'ቀጥታ አምልኮ', 'Live Worship', 'Kallaatti')}</a>
        <a href="https://t.me/yayemisiganachurch" target="_blank" rel="noopener" class="yaye-glass-btn" style="background:rgba(14,165,233,0.34) !important;border-color:#7dd3fc !important;">✈️ ${L(lang, 'ቴሌግራም ቻናል', 'Telegram Channel', 'Telegram Chaanele')}</a>
        <button id="yaye-pwa-install-btn" type="button" class="yaye-glass-btn yaye-gold-btn" style="display:none;">📲 ${L(lang, 'አፕ ጫን', 'Install App', 'Appi Qiniissi')}</button>
      </div>

      <div class="yaye-verse-glass">
        <div class="yaye-verse-tag">✝️ ${L(lang, 'የዕለቱ የመጽሐፍ ቅዱስ ጥቅስ', 'Verse of the Day', 'Techo Barra Qullaawu Maxaafi Qaale')}</div>
        <div style="font-size:0.96rem;line-height:1.5;color:#ffffff;">${verse}</div>
      </div>

      <div id="yaye-countdown" class="yaye-countdown-bar no-print">
        <div style="font-weight:700;font-size:0.84rem;color:#ffffff;">⏳ ${L(lang, 'እስከ መጪው የእሁድ ጠዋት አምልኮ የቀረው ጊዜ፦', 'Countdown to Next Sunday Worship:', 'Dagganno Sambata Magansi\'ra Geeshsha Gate:')}</div>
        <div class="yaye-countdown-boxes">
          <div class="yaye-cd-unit"><span class="yaye-cd-num" id="cd-days">00</span><span class="yaye-cd-lbl">${L(lang, 'ቀን', 'Days', 'Barra')}</span></div>
          <div class="yaye-cd-unit"><span class="yaye-cd-num" id="cd-hours">00</span><span class="yaye-cd-lbl">${L(lang, 'ሰዓት', 'Hrs', 'Saate')}</span></div>
          <div class="yaye-cd-unit"><span class="yaye-cd-num" id="cd-mins">00</span><span class="yaye-cd-lbl">${L(lang, 'ደቂቃ', 'Min', 'Daqiqa')}</span></div>
          <div class="yaye-cd-unit"><span class="yaye-cd-num" id="cd-secs">00</span><span class="yaye-cd-lbl">${L(lang, 'ሰከንድ', 'Sec', 'Sakonde')}</span></div>
        </div>
      </div>

      <svg class="yaye-hero-wave" viewBox="0 0 1440 80" preserveAspectRatio="none" style="position:absolute;bottom:0;left:0;width:100%;height:38px;">
        <path fill="rgba(255,255,255,0.14)" d="M0,40 C360,90 1080,-10 1440,40 L1440,80 L0,80 Z"></path>
      </svg>
    </section>

    ${statsHtml}
    <div class="yaye-cross-divider"><span class="yaye-cross-icon">✝</span></div>
  `;
}

function attachUpgradeRoutes(app, ctx = {}) {
  const { q, qOne } = ctx;
  const guard = (...roles) => (ctx.requireRole ? ctx.requireRole(...roles) : (req, res, next) => next());

  // AUTO-INJECT UNIQUE SIGNATURE PORTAL THEME, SHAPES, FLOATING ORBS & PATTERN INTO EVERY PAGE
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');

    const portalKey = detectPortalKey(req.path);
    const origSend = res.send.bind(res);

    res.send = function (body) {
      if (typeof body === 'string' && body.includes('<html') && body.includes('</head>')) {
        // 1. Tag <html> with the exact unique portal key
        if (!body.includes('data-portal=')) {
          body = body.replace(/<html([^>]*)>/i, `<html$1 data-portal="${portalKey}">`);
        }
        // 2. Inject PWA meta tags in <head>
        if (!body.includes('yaye-premium-injected')) {
          body = body.replace('</head>', `\n<!-- yaye-premium-injected --><meta name="theme-color" content="#1d4ed8" /><link rel="manifest" href="/manifest.json" />\n</head>`);
        }
        // 3. Inject Ambient Floating Orbs + Geometric Pattern layer right after <body>
        if (body.includes('<body') && !body.includes('yaye-ambient-bg')) {
          const ambientLayer = `<div class="yaye-ambient-bg no-print" aria-hidden="true"><div class="yaye-geo-pattern"></div><span class="orb orb-1"></span><span class="orb orb-2"></span><span class="orb orb-3"></span></div>`;
          body = body.replace(/(<body[^>]*>)/i, `$1${ambientLayer}`);
        }
        // 4. Inject Master Override CSS & JS right before </body> so it ALWAYS wins the CSS cascade over any inline styles!
        if (body.includes('</body>') && !body.includes('yaye-portal-master-theme')) {
          body = body.replace('</body>', `<style id="yaye-portal-master-theme">${MASTER_CSS}</style><script id="yaye-portal-master-js">${PREMIUM_JS}</script></body>`);
        }
      }
      return origSend(body);
    };
    next();
  });

  app.get('/premium-design.css', (req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.type('text/css; charset=utf-8').send(MASTER_CSS); });
  app.get('/premium-app.js', (req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.type('application/javascript; charset=utf-8').send(PREMIUM_JS); });
  app.get('/manifest.json', (req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.type('application/manifest+json; charset=utf-8').send(MANIFEST_JSON); });
  app.get('/sw.js', (req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.type('application/javascript; charset=utf-8').send(SW_JS); });

  app.get('/health', (req, res) => {
    const now = getEthiopianNow();
    res.status(200).json({ status: 'ok', service: 'yaye-church-portal', themes: 11, ethDate: now.dateEn, version: '3-luxury-certificates-studio', timestamp: new Date().toISOString() });
  });

  // Interactive Prayer Wall (Elders Royal Orchid Theme)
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
<body style="max-width:900px;margin:0 auto;padding:16px;color:#fff;">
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

  // Certificate Studio — 3 Distinct High-Luxury Designs (Ministry Appreciation, Holy Baptism, Holy Marriage)
  app.get('/certificate', guard('chairperson', 'secretary', 'elders'), (req, res) => {
    const lang = getActiveLang(req);
    const nowEth = getEthiopianNow();
    const escHtml = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    // Normalize certificate key from query (supports both short keys & legacy Amharic/English type strings from /elders/weddings)
    const rawType = String(req.query.kind || req.query.type || 'ministry').toLowerCase();
    let certKey = 'ministry';
    if (rawType.includes('bapt') || rawType.includes('ጥምቀት') || rawType.includes('cuu')) certKey = 'baptism';
    else if (rawType.includes('marr') || rawType.includes('wed') || rawType.includes('ጋብቻ') || rawType.includes('adham')) certKey = 'marriage';

    const name = escHtml(req.query.name || (certKey === 'marriage'
      ? L(lang, 'አቶ ... እና ወ/ሪት ...', 'Mr. ... & Ms. ...', 'Kalaa ... nna Adde ...')
      : L(lang, 'የተከበሩ አገልጋይ / አባል', 'Honored Servant / Member', 'Ayirrissino Soqqamaanchu')));
    const subtitle = escHtml(req.query.subtitle || (certKey === 'ministry'
      ? L(lang, 'በመዘምራን / በአገልግሎት ዘርፍ', 'Ministry & Leadership Service', 'Soqqanshote Kifle')
      : (certKey === 'baptism'
        ? L(lang, 'በያዬ አጥቢያ ቤተክርስቲያን ጉባኤ ፊት', 'Before the Congregation of Yaye Local Church', 'Yaye Axxibiya Gubae Albaanni')
        : L(lang, 'በቅዱስ ጋብቻ ቃል ኪዳን የተጣመሩ', 'United in Holy Matrimony Covenant', 'Qullaawu Adhamate Qaali Giddo'))));
    const officiant = escHtml(req.query.officiant || L(lang, 'የያዬ አጥቢያ መጋቢ / ሽማግሌዎች', 'Yaye Church Pastor / Elders', 'Yaye Axxibiya Cimeeyye'));
    const witnesses = escHtml(req.query.witnesses || '');
    const date = escHtml(req.query.date || L(lang, nowEth.ethDateShort, nowEth.ethDateEnShort, nowEth.ethDateSidShort));
    const certNo = escHtml(req.query.certno || `YMEC-${certKey.slice(0, 3).toUpperCase()}-${nowEth.ethYear || 2019}-${String((name.length * 137 + 421) % 8999 + 1000)}`);

    // Optional Chairperson Digital Signature & Seal from Feature #5 (if uploaded)
    let sealInfo = { signature_file: '', seal_file: '', chair_name: L(lang, 'የአጥቢያው ሊቀመንበር', 'Church Chairperson', 'Axxibiyu Umo'), apply_to_docs: false };
    try {
      if (ctx.getChairSettings) {
        const cs = ctx.getChairSettings();
        if (cs && cs.sealCache) sealInfo = cs.sealCache;
      }
    } catch (_) {}

    const qrPayload = `Yaye Local Church | ${certNo} | ${certKey.toUpperCase()} | ${name} | ${date}`;
    const qrSrc = `/qr.png?d=${encodeURIComponent(qrPayload)}`;

    const CERT_CONFIG = {
      ministry: {
        badge: L(lang, '★ የታማኝ አገልግሎት ክብር ሽልማት ★', '★ AWARD OF FAITHFUL MINISTRY ★', '★ AMMANAMINO SOQQANSHO GALATA ★'),
        title: L(lang, 'የአገልግሎት ምስጋና የምስክር ወረቀት', 'CERTIFICATE OF MINISTRY APPRECIATION', 'SOQQANSHOTE GALATU SARTIFikeete'),
        intro: L(lang, 'ይህ የክብርና የምስጋና የምስክር ወረቀት በታላቅ አክብሮት የሚበረከተው ለተከበሩ', 'This Certificate of Honor and Deep Appreciation is Proudly Presented to', 'Kuni ayirrinnyunna galatu naqaashi woraqati lowo ayirrinyiinni uyinoonnihu'),
        body1: L(lang,
          'በኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን — ያዬ አጥቢያ ቤተክርስቲያን ውስጥ በፍጹም ታማኝነት፣ በትጋት፣ በትሕትና እና በክርስቶስ ፍቅር ተሞልተው ላበረከቱት ድንቅ መንፈሳዊ አገልግሎት፣ ለቤተክርስቲያኒቱ ዕድገትና ለቅዱሳን መታነጽ ላሳዩት አርአያነት ያለው ጽናት በቤተክርስቲያኒቱ አመራርና ጉባኤ ስም ከልብ እናመሰግናለን።',
          'In heartfelt recognition and deep gratitude for your steadfast faithfulness, sacrificial dedication, humility, and Christ-like love shown in building up the Body of Christ at Ethiopia Misgana Evangelical Church — Yaye Local Church. Your exemplary service continues to inspire the congregation and advance the Kingdom of God.',
          'Itiyophiyu Galatu Wongelawite Beetete Kiristaane — Yaye Axxibiya giddo wo\'ma ammanammatenni, diinaggaawimmatenninna Kiristoosi baxillinni assinohu maala\'lisanno ayyaanaamittete soqqanshora, beetete kiristaanete lophoranna amma\'naanote kaajjishshora uyinoonni.'
        ),
        body2: L(lang,
          'የሠራዊት ጌታ እግዚአብሔር የእጅዎን ሥራ ሁሉ ይባርክ፤ በመንፈሳዊ ሕይወትዎና በቤተሰብዎ ላይ ጸጋውንና በረከቱን አብዝቶ ያፍስስልዎት።',
          'May the Almighty LORD richly reward the work of your hands and pour out abundant grace, strength, and peace upon your life, ministry, and household.',
          'Wolqaataamu Maganu angakki looso baala maassi\'ro; ayyaanaamittete heeshshokkinna maatekki aana eltonna keere bati\'riso.'
        ),
        verse1: L(lang,
          '«መልካም፥ አንተ በጎ ታማኝም ባሪያ! በጥቂቱ ታምነሃልና በብዙ እሾምሃለሁ፤ ወደ ጌታህ ደስታ ግባ።»',
          '"Well done, good and faithful servant! You have been faithful with a few things; I will put you in charge of many things. Come and share your master\'s happiness!"',
          '"Dancha, ammanamino soqqamaanchu! Shiimu aana ammanamootto daafira lowohu aana shoomammohe; Mootichikki hagiirri giddora ei."'
        ),
        ref1: L(lang, '— የማቴዎስ ወንጌል 25:21', '— Matthew 25:21', '— Maatewoosi 25:21'),
        verse2: L(lang,
          '«ስለዚህ፥ የተወደዳችሁ ወንድሞቼ ሆይ፥ ድካማችሁ በጌታ ከንቱ እንዳይሆን አውቃችኋልና የምትደላደሉ፥ የማትነቃነቁም፥ የጌታም ሥራ ሁልጊዜ የሚበዛላችሁ ሁኑ።» — 1ኛ ቆሮንቶስ 15:58',
          '"Therefore, my dear brothers and sisters, stand firm. Let nothing move you. Always give yourselves fully to the work of the Lord, because you know that your labor in the Lord is not in vain." — 1 Corinthians 15:58',
          '"Konni daafira baxille roduuwa\'ya, Mootichu giddo daafurikki mulla ikkinokkita afootto daafira kaajjitine uurrite, Mootichu looso wo\'manka woyte bati\'rissine loossino." — 1 Qorontoosi 15:58'
        ),
        sealLabel: 'FAITHFUL SERVICE',
        icon: '🏆'
      },
      baptism: {
        badge: L(lang, '✦ በውኃና በመንፈስ የተወለደ የቃል ኪዳን ምስክር ✦', '✦ SACRED COVENANT OF HOLY WATER BAPTISM ✦', '✦ QULLAAWU CUU\'MATE QAALI NAQAASHA ✦'),
        title: L(lang, 'የቅዱስ ጥምቀት የምስክር ወረቀት', 'CERTIFICATE OF HOLY BAPTISM', 'QULLAAWU CUU\'MATE SARTIFikeete'),
        intro: L(lang, 'ይህ የቅዱስ ጥምቀት የምስክር ወረቀት በጌታችን በኢየሱስ ክርስቶስ አምነው የዳኑትን', 'This Sacred Certificate of Holy Baptism Solemnly Certifies That', 'Kuni Qullaawu Cuu\'mate Naqaashi Woraqati Mootichu Yesuusi Kiristoosi ammane gatino'),
        body1: L(lang,
          'ጌታችንና መድኃኒታችን ኢየሱስ ክርስቶስን የግል አዳኛቸው አድርገው በመቀበልና በምዕመናን ጉባኤ ፊት እምነታቸውን በግልጽ በመመስከር፣ የጌታን ቅዱስ ትእዛዝ በመፈጸም በአብ፣ በወልድ እና በመንፈስ ቅዱስ ስም በውኃ መጠመቃቸውንና ወደ ቅዱሳን ህብረት መቀላቀላቸውን የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን — ያዬ አጥቢያ ቤተክርስቲያን በደስታ ታረጋግጣለች።',
          'Having publicly confessed Jesus Christ as personal Lord and Savior and in joyful obedience to His Great Commission, was solemnly baptized in water in the Name of the Father, and of the Son, and of the Holy Spirit before the witnesses and congregation of Ethiopia Misgana Evangelical Church — Yaye Local Church.',
          'Mootichanna Gatisaanchu Yesuusi Kiristoosi uminsa gatisaancho asse adhe, amma\'naanote gubae albaanni ammanasi xawise naqaashshe, Mootichu hajajora hajajame Anni, Beettunna Qullaawu Ayyaani su\'minni wayinni cuu\'maminota Yaye Axxibiya Beetete Kiristaane hagiirrunni buuxissanno.'
        ),
        body2: L(lang,
          'በክርስቶስ ኢየሱስ አዲስ ፍጥረት ሆነው በቅድስና፣ በእምነትና በመንፈስ ቅዱስ ኃይል ጸንተው እስከ መጨረሻው እንዲመላለሱ ቤተክርስቲያኒቱ በጸሎት ትባርካቸዋለች።',
          'May you walk continually in the newness of life, rooted in God\'s Word, led by the Holy Spirit, and shining as a faithful witness of Christ\'s redeeming grace.',
          'Yesuusi Kiristoosi giddo haaro kalaqama ikke, Qullaawu Ayyaani wolqanni qullaawimmatenna ammanatenni jeefo geeshsha ha\'ranno gede beetete kiristaane huucattotenni maassitanno.'
        ),
        verse1: L(lang,
          '«እንግዲህ ሂዱና አሕዛብን ሁሉ በአብ በወልድና በመንፈስ ቅዱስ ስም እያጠመቃችኋቸው፥ ያዘዝኋችሁንም ሁሉ እንዲጠብቁ እያስተማራችኋቸው ደቀ መዛሙርት አድርጓቸው።»',
          '"Therefore go and make disciples of all nations, baptizing them in the name of the Father and of the Son and of the Holy Spirit, teaching them to obey everything I have commanded you."',
          '"Konni daafira hadhine manna baala Anni, Beettunna Qullaawu Ayyaani su\'minni cuu\'massitanni, hajajoommo\'nere baala agadhanno gede rosiissitanni rosaano assino."'
        ),
        ref1: L(lang, '— የማቴዎስ ወንጌል 28:19–20', '— Matthew 28:19–20', '— Maatewoosi 28:19–20'),
        verse2: L(lang,
          '«እንግዲህ ክርስቶስ በአብ ክብር ከሙታን እንደ ተነሣ እንዲሁ እኛም በአዲስ ሕይወት እንድንመላለስ፥ ከሞቱ ጋር አንድ እንሆን ዘንድ በጥምቀት ከእርሱ ጋር ተቀበርን።» — ሮሜ 6:4',
          '"We were therefore buried with him through baptism into death in order that, just as Christ was raised from the dead through the glory of the Father, we too may live a new life." — Romans 6:4',
          '"Kiristoosi Anni ayirrinyiinni reyotenni kai gede ninkeno haaro heeshshonni hee\'neemmo gede, cuu\'matenni isi ledo madaarammoonke." — Roome 6:4'
        ),
        sealLabel: 'HOLY BAPTISM',
        icon: '🕊️'
      },
      marriage: {
        badge: L(lang, '✦ በእግዚአብሔር ፊት የጸና የቅዱስ ጋብቻ ቃል ኪዳን ✦', '✦ SACRED COVENANT OF HOLY MATRIMONY ✦', '✦ MAGANU ALBAANNI KAAJJINO ADHAMATE QAALE ✦'),
        title: L(lang, 'የቅዱስ ጋብቻ የምስክር ወረቀት', 'CERTIFICATE OF HOLY MATRIMONY', 'QULLAAWU ADHAMATE SARTIFikeete'),
        intro: L(lang, 'ይህ የቅዱስ ጋብቻ የምስክር ወረቀት በሕያው እግዚአብሔርና በምስክሮች ፊት አንድ ሥጋ የሆኑትን', 'This Sacred Certificate of Holy Matrimony Solemnly Certifies That', 'Kuni Qullaawu Adhamate Naqaashi Woraqati Maganunna naqaashu albaanni mittu maala ikkino'),
        body1: L(lang,
          'በኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን — ያዬ አጥቢያ ቤተክርስቲያን በቅዱስ መጽሐፍ ሥርዓት መሠረት በእግዚአብሔር፣ በቤተክርስቲያን አመራር እና በተሰበሰበው ጉባኤ ፊት በፍቅር፣ በታማኝነትና በመከባበር ዕድሜ ልክ አብረው ለመኖር የቅዱስ ጋብቻ ቃል ኪዳን መፈጸማቸውንና ጋብቻቸው በጸሎት መባረኩን ቤተክርስቲያኒቱ በይፋ ታረጋግጣለች።',
          'Were solemnly united together in the sacred covenant of Holy Matrimony according to the Holy Scriptures and the ordinances of Ethiopia Misgana Evangelical Church — Yaye Local Church, pledging lifelong love, faithfulness, honor, and godly devotion before Almighty God and the assembled witnesses.',
          'Itiyophiyu Galatu Wongelawite Beetete Kiristaane — Yaye Axxibiya giddo Qullaawu Maxaafi seeri garinni Maganu, cimeeyyenna gubae albaanni baxillinni, ammanammatenninna ayirrisamatenni heeshshonsa wo\'ma ledo hee\'rate Qullaawu Adhamate qaale e\'inota beetete kiristaane buuxissanno.'
        ),
        body2: L(lang,
          'ጌታ ኢየሱስ ክርስቶስ የቤታችሁ መሠረትና ራስ ይሁን፤ ትዳራችሁን በሰላም፣ በደስታ፣ በመተሳሰብና በዘር በረከት ይሙላው።',
          'May the Lord Jesus Christ be the eternal cornerstone of your home, crowning your union with unwavering peace, joy, mutual grace, and generational blessing.',
          'Mootichu Yesuusi Kiristoosi minikkinni xinta ikko; adhamakki keerunni, hagiirrunninna maassotenni wonsho.'
        ),
        verse1: L(lang,
          '«እግዚአብሔር ያጣመረውን እንግዲህ ሰው አይለየው። … ስለዚህ አንድ ሥጋ ናቸው እንጂ ወደ ፊት ሁለት አይደሉም።»',
          '"Therefore what God has joined together, let no one separate. So they are no longer two, but one flesh."',
          '"Konni daafira Maganu xaadisino manna mannu dibabbado; insa lamu dikkino mittu maalaati."'
        ),
        ref1: L(lang, '— የማርቆስ ወንጌል 10:8–9', '— Mark 10:8–9', '— Maarqoosi 10:8–9'),
        verse2: L(lang,
          '«ፍቅር ይታገሣል፥ ቸርነትንም ያደርጋል፤ … ሁሉን ይታገሣል፥ ሁሉን ያምናል፥ ሁሉን ተስፋ ያደርጋል፥ በሁሉ ይጸናል።» — 1ኛ ቆሮንቶስ 13:4–7 • «በሦስትም የተገመደ ገመድ ፈጥኖ አይበጠስም።» — መክብብ 4:12',
          '"Love is patient, love is kind... It always protects, always trusts, always hopes, always perseveres." — 1 Corinthians 13:4–7 • "A cord of three strands is not quickly broken." — Ecclesiastes 4:12',
          '"Baxillu cincanno, danchummanno assanno; baala cincanno, baala ammananno, baala hexxanno." — 1 Qorontoosi 13:4–7 • "Sase wodoronni xaxamino wodoro rakke dicittanno." — Lallawa 4:12'
        ),
        sealLabel: 'HOLY MATRIMONY',
        icon: '💍'
      }
    };

    const cfg = CERT_CONFIG[certKey];
    const safeSlug = `${certKey}-${certNo}`.replace(/[^a-zA-Z0-9_-]/g, '_');

    res.send(`<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${cfg.title} — ${name}</title>
  <style>
    .cert-studio-panel {
      max-width: 920px; margin: 0 auto 18px;
      background: rgba(11, 25, 44, 0.92); color: #fff;
      border: 1.5px solid rgba(212, 175, 55, 0.55); border-radius: 18px;
      padding: 16px; box-shadow: 0 14px 34px rgba(0, 0, 0, 0.28);
    }
    .cert-type-tabs {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
      gap: 10px; margin-bottom: 14px;
    }
    .cert-tab {
      display: flex; align-items: center; justify-content: center; gap: 8px;
      padding: 11px 14px; border-radius: 14px; text-decoration: none !important;
      font-weight: 800; font-size: 0.86rem; color: #fff !important;
      border: 1.5px solid rgba(255,255,255,0.28); opacity: 0.82;
      transition: transform 0.2s ease, opacity 0.2s ease;
    }
    .cert-tab:hover, .cert-tab.active { opacity: 1; transform: translateY(-2px); box-shadow: 0 8px 20px rgba(0,0,0,0.3); }
    .cert-tab-min { background: linear-gradient(135deg, #0b192c, #1e3a8a, #b45309); }
    .cert-tab-bap { background: linear-gradient(135deg, #0c4a6e, #0284c7, #06b6d4); }
    .cert-tab-mar { background: linear-gradient(135deg, #7f1d1d, #be123c, #d97706); }
    .cert-tab.active { border: 2px solid #fef08a; }

    .cert-form-grid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(185px, 1fr));
      gap: 8px; margin-bottom: 10px;
    }
    .cert-form-grid input, .cert-form-grid select {
      width: 100%; padding: 9px 11px; border-radius: 10px; border: 1px solid #cbd5e1;
      font-size: 0.86rem; box-sizing: border-box; margin: 0;
    }
    .cert-actions {
      display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; margin-top: 10px;
    }
    .cert-btn {
      border: none; border-radius: 999px; padding: 10px 18px; font-weight: 800;
      font-size: 0.84rem; cursor: pointer; color: #fff; text-decoration: none;
      display: inline-flex; align-items: center; gap: 6px;
      box-shadow: 0 8px 18px rgba(0,0,0,0.24);
    }

    /* ================= BASE CERTIFICATE STAGE ================= */
    .cert-canvas {
      max-width: 920px; margin: 0 auto 24px; position: relative; overflow: hidden;
      padding: 36px 38px 30px; box-sizing: border-box; text-align: center;
      box-shadow: 0 24px 58px rgba(7, 15, 35, 0.42);
      font-family: 'Noto Sans Ethiopic', 'Plus Jakarta Sans', Georgia, serif;
    }
    .cert-inner {
      position: relative; z-index: 3; padding: 28px 26px 22px; box-sizing: border-box;
    }
    .cert-watermark {
      position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
      width: 260px; height: 260px; opacity: 0.055; pointer-events: none; z-index: 1;
      border-radius: 50%; object-fit: cover;
    }
    .cert-svg-deco {
      position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 1;
    }
    .cert-eth-strip {
      position: absolute; top: 0; left: 0; right: 0; height: 7px; display: flex; z-index: 5;
    }
    .cert-eth-strip span:nth-child(1) { flex: 1; background: #15803d; }
    .cert-eth-strip span:nth-child(2) { flex: 1; background: #facc15; }
    .cert-eth-strip span:nth-child(3) { flex: 1; background: #dc2626; }

    /* =====================================================================
       STYLE 1: MINISTRY APPRECIATION — ROYAL NAVY & 24K GOLD PARCHMENT
       Shape: Sculpted Imperial Bevel (28px 8px 28px 8px) + Royal Header Crest
       ===================================================================== */
    .cert-style-ministry {
      background:
        radial-gradient(circle at 12% 14%, rgba(250, 204, 21, 0.22), transparent 42%),
        radial-gradient(circle at 88% 86%, rgba(30, 58, 138, 0.16), transparent 44%),
        repeating-linear-gradient(45deg, rgba(180, 83, 9, 0.03) 0, rgba(180, 83, 9, 0.03) 1px, transparent 1px, transparent 16px),
        linear-gradient(145deg, #fffef9 0%, #fffbeb 54%, #fef3c7 100%);
      border: 8px double #b45309;
      border-radius: 28px 8px 28px 8px;
      color: #0f172a;
    }
    .cert-style-ministry .cert-inner {
      border: 2px solid #d4af37;
      border-radius: 20px 4px 20px 4px;
      background: rgba(255, 255, 255, 0.72);
    }
    .cert-style-ministry .cert-top-banner {
      background: linear-gradient(115deg, #07142b 0%, #1e3a8a 58%, #92400e 100%);
      color: #ffffff; padding: 14px 20px; border-radius: 16px 4px 16px 4px;
      border: 2px solid #d4af37; margin-bottom: 16px;
    }
    .cert-style-ministry .cert-badge-pill {
      background: linear-gradient(135deg, #b45309, #fbbf24, #d97706);
      color: #07142b; border: 1.5px solid #fef08a;
    }
    .cert-style-ministry .cert-title { color: #1e3a8a; }
    .cert-style-ministry .cert-recipient { color: #07142b; border-bottom: 3px double #d4af37; }
    .cert-style-ministry .cert-verse-box {
      background: linear-gradient(135deg, #0b192c, #1e3a8a);
      color: #fef9c3; border: 2px solid #d4af37; border-radius: 16px 4px 16px 4px;
    }
    .cert-style-ministry .cert-verse2-box {
      background: rgba(254, 243, 199, 0.72); color: #78350f; border-left: 4px solid #b45309;
    }
    .cert-style-ministry .cert-medal {
      background: conic-gradient(from 0deg, #92400e, #fef08a, #d97706, #fde047, #92400e);
      color: #07142b; border: 3px double #78350f;
    }

    /* =====================================================================
       STYLE 2: HOLY BAPTISM — CELESTIAL LIVING-WATER SANCTUARY ARCH
       Shape: Cathedral Sanctuary Arch (48px 48px 18px 18px) + Flowing Waves
       ===================================================================== */
    .cert-style-baptism {
      background:
        radial-gradient(circle at 50% 6%, rgba(56, 189, 248, 0.28), transparent 50%),
        radial-gradient(circle at 86% 90%, rgba(14, 165, 233, 0.22), transparent 46%),
        linear-gradient(165deg, #f0f9ff 0%, #ffffff 52%, #e0f2fe 100%);
      border: 8px solid #0369a1;
      border-radius: 48px 48px 18px 18px;
      color: #0c4a6e;
    }
    .cert-style-baptism .cert-inner {
      border: 2px solid #38bdf8;
      border-radius: 38px 38px 12px 12px;
      background: rgba(255, 255, 255, 0.8);
    }
    .cert-style-baptism .cert-top-banner {
      background: linear-gradient(135deg, #0c4a6e 0%, #0284c7 55%, #06b6d4 100%);
      color: #ffffff; padding: 15px 20px; border-radius: 32px 32px 12px 12px;
      border: 2px solid #bae6fd; margin-bottom: 16px;
    }
    .cert-style-baptism .cert-badge-pill {
      background: linear-gradient(135deg, #e0f2fe, #ffffff);
      color: #0369a1; border: 1.5px solid #38bdf8;
    }
    .cert-style-baptism .cert-title { color: #0369a1; }
    .cert-style-baptism .cert-recipient { color: #0c4a6e; border-bottom: 3px solid #0284c7; }
    .cert-style-baptism .cert-verse-box {
      background: linear-gradient(135deg, #0c4a6e, #0284c7);
      color: #f0f9ff; border: 2px solid #7dd3fc; border-radius: 26px 26px 10px 10px;
    }
    .cert-style-baptism .cert-verse2-box {
      background: rgba(224, 242, 254, 0.78); color: #0c4a6e; border-left: 4px solid #0284c7;
    }
    .cert-style-baptism .cert-medal {
      background: radial-gradient(circle, #e0f2fe 0%, #38bdf8 65%, #0369a1 100%);
      color: #082f49; border: 3px double #0369a1;
    }

    /* =====================================================================
       STYLE 3: HOLY MARRIAGE — ROYAL BURGUNDY, CHAMPAGNE & ROSE-GOLD COVENANT
       Shape: Romantic Pillowed Frame (34px 12px 34px 12px) + Rose-Gold Accent
       ===================================================================== */
    .cert-style-marriage {
      background:
        radial-gradient(circle at 14% 12%, rgba(244, 63, 94, 0.2), transparent 44%),
        radial-gradient(circle at 86% 88%, rgba(251, 191, 36, 0.24), transparent 46%),
        linear-gradient(150deg, #fff5f7 0%, #ffffff 48%, #fef2f2 100%);
      border: 8px double #9f1239;
      border-radius: 34px 12px 34px 12px;
      color: #4c0519;
    }
    .cert-style-marriage .cert-inner {
      border: 2px solid #f43f5e;
      outline: 2px solid #fbbf24;
      outline-offset: -8px;
      border-radius: 24px 8px 24px 8px;
      background: rgba(255, 253, 253, 0.84);
    }
    .cert-style-marriage .cert-top-banner {
      background: linear-gradient(125deg, #7f1d1d 0%, #be123c 52%, #b45309 100%);
      color: #ffffff; padding: 15px 20px; border-radius: 20px 6px 20px 6px;
      border: 2px solid #fde68a; margin-bottom: 16px;
    }
    .cert-style-marriage .cert-badge-pill {
      background: linear-gradient(135deg, #ffe4e6, #fef3c7);
      color: #881337; border: 1.5px solid #f59e0b;
    }
    .cert-style-marriage .cert-title { color: #9f1239; }
    .cert-style-marriage .cert-recipient { color: #4c0519; border-bottom: 3px double #be123c; }
    .cert-style-marriage .cert-verse-box {
      background: linear-gradient(135deg, #881337, #be123c, #b45309);
      color: #fffbeb; border: 2px solid #fde68a; border-radius: 22px 6px 22px 6px;
    }
    .cert-style-marriage .cert-verse2-box {
      background: rgba(255, 228, 230, 0.72); color: #881337; border-left: 4px solid #be123c;
    }
    .cert-style-marriage .cert-medal {
      background: conic-gradient(from 0deg, #9f1239, #fde68a, #e11d48, #fbbf24, #9f1239);
      color: #ffffff; border: 3px double #fde68a; text-shadow: 0 1px 3px rgba(0,0,0,0.45);
    }

    /* Shared Typography & Elements inside Certificate */
    .cert-org-row {
      display: flex; align-items: center; justify-content: center; gap: 14px; flex-wrap: wrap;
    }
    .cert-org-logo {
      width: 64px !important; height: 64px !important; max-width: 64px !important; max-height: 64px !important;
      border-radius: 50%; object-fit: cover; background: #fff; border: 3px solid #fef08a; flex-shrink: 0;
    }
    .cert-badge-pill {
      display: inline-block; padding: 5px 16px; border-radius: 999px;
      font-size: 0.72rem; font-weight: 900; letter-spacing: 0.8px; margin-bottom: 8px;
    }
    .cert-title {
      font-size: 1.75rem; font-weight: 900; margin: 4px 0 10px; letter-spacing: 0.3px;
    }
    .cert-intro {
      font-size: 0.96rem; margin: 4px 0 8px; color: #334155; font-weight: 600;
    }
    .cert-recipient {
      display: inline-block; font-size: 1.9rem; font-weight: 900; padding: 4px 32px 6px;
      margin: 2px 0 6px; line-height: 1.25;
    }
    .cert-sub-pill {
      font-size: 0.88rem; font-weight: 700; color: #475569; margin-bottom: 14px;
    }
    .cert-body-p {
      max-width: 720px; margin: 0 auto 10px; font-size: 0.96rem; line-height: 1.75; color: #1e293b;
    }
    .cert-blessing-p {
      max-width: 680px; margin: 0 auto 16px; font-size: 0.9rem; line-height: 1.65; color: #334155; font-style: italic; font-weight: 600;
    }
    .cert-verse-box {
      max-width: 730px; margin: 0 auto 10px; padding: 14px 20px;
      box-shadow: 0 10px 22px rgba(0, 0, 0, 0.14);
    }
    .cert-verse-text { font-size: 1rem; font-weight: 700; line-height: 1.6; }
    .cert-verse-ref { font-size: 0.84rem; font-weight: 800; color: #fef08a; margin-top: 5px; }
    .cert-verse2-box {
      max-width: 730px; margin: 0 auto 16px; padding: 10px 16px; border-radius: 10px;
      font-size: 0.82rem; line-height: 1.55; text-align: left; font-weight: 600;
    }
    .cert-meta-bar {
      display: flex; justify-content: center; flex-wrap: wrap; gap: 14px;
      font-size: 0.82rem; color: #334155; margin-bottom: 18px;
      padding: 8px 14px; background: rgba(241, 245, 249, 0.8); border-radius: 12px;
    }
    .cert-footer-row {
      display: flex; justify-content: space-between; align-items: flex-end;
      flex-wrap: wrap; gap: 16px; padding-top: 14px; border-top: 1.5px dashed #cbd5e1;
    }
    .cert-sig-col { flex: 1; min-width: 150px; text-align: center; font-size: 0.82rem; }
    .cert-medal {
      width: 92px; height: 92px; border-radius: 50%; display: flex; align-items: center;
      justify-content: center; flex-direction: column; font-size: 0.58rem; font-weight: 900;
      letter-spacing: 0.4px; box-shadow: 0 8px 20px rgba(0,0,0,0.2); flex-shrink: 0;
    }
    .cert-qr-wrap {
      display: flex; align-items: center; gap: 8px; background: #fff; padding: 5px 8px;
      border-radius: 10px; border: 1.5px solid #cbd5e1; text-align: left; font-size: 0.66rem; color: #475569;
    }
    .cert-qr-wrap img { width: 58px; height: 58px; display: block; }

    @media (max-width: 600px) {
      .cert-canvas { padding: 16px 12px; }
      .cert-inner { padding: 16px 12px; }
      .cert-title { font-size: 1.28rem; }
      .cert-recipient { font-size: 1.38rem; padding: 4px 14px; }
      .cert-body-p { font-size: 0.86rem; }
    }
    @media print {
      @page { size: A4 landscape; margin: 8mm; }
      html, body { background: #fff !important; padding: 0 !important; margin: 0 !important; }
      .no-print, .cert-studio-panel, .yaye-lang-bar, .yaye-mobile-nav, .yaye-ambient-bg { display: none !important; }
      .cert-canvas { max-width: 100% !important; margin: 0 !important; box-shadow: none !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    }
  </style>
</head>
<body style="padding:16px;">
  <div style="max-width:920px;margin:0 auto;">${renderLangSwitcherBar(req, lang)}</div>

  <!-- INTERACTIVE 3-CERTIFICATE STUDIO CONTROLS -->
  <div class="cert-studio-panel no-print">
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
      <strong style="font-size:1rem;color:#fef08a;">📜 ${L(lang, 'የያዬ አጥቢያ ባለ3-ዓይነት ዘመናዊ ሰርተፊኬት ስቱዲዮ', 'Yaye Church 3-Style Official Certificate Studio', 'Yaye Axxibiya 3-Gosa Sartifikeete Istudiyo')}</strong>
      <a href="/secretary?lang=${lang}" style="color:#7dd3fc;font-weight:700;font-size:0.82rem;text-decoration:none;">&larr; ${L(lang, 'ወደ ጸሐፊ ዳሽቦርድ', 'Secretary Dashboard', 'Borreessaanchu')}</a>
    </div>

    <div class="cert-type-tabs">
      <a href="/certificate?kind=ministry&lang=${lang}" class="cert-tab cert-tab-min ${certKey === 'ministry' ? 'active' : ''}">🏆 ${L(lang, '1. የአገልግሎት ምስጋና', '1. Ministry Appreciation', '1. Soqqanshote Galata')}</a>
      <a href="/certificate?kind=baptism&lang=${lang}" class="cert-tab cert-tab-bap ${certKey === 'baptism' ? 'active' : ''}">🕊️ ${L(lang, '2. የቅዱስ ጥምቀት ሰርተፊኬት', '2. Holy Baptism', '2. Qullaawu Cuu\'ma')}</a>
      <a href="/certificate?kind=marriage&lang=${lang}" class="cert-tab cert-tab-mar ${certKey === 'marriage' ? 'active' : ''}">💍 ${L(lang, '3. የቅዱስ ጋብቻ ሰርተፊኬት', '3. Holy Matrimony', '3. Qullaawu Adhama')}</a>
    </div>

    <form method="GET" action="/certificate">
      <input type="hidden" name="lang" value="${lang}" />
      <div class="cert-form-grid">
        <select name="kind">
          <option value="ministry" ${certKey === 'ministry' ? 'selected' : ''}>🏆 ${L(lang, 'የአገልግሎት ምስጋና (Royal Gold)', 'Ministry Appreciation (Royal Gold)', 'Soqqanshote Galata')}</option>
          <option value="baptism" ${certKey === 'baptism' ? 'selected' : ''}>🕊️ ${L(lang, 'የቅዱስ ጥምቀት (Sanctuary Blue)', 'Holy Baptism (Sanctuary Blue)', 'Qullaawu Cuu\'ma')}</option>
          <option value="marriage" ${certKey === 'marriage' ? 'selected' : ''}>💍 ${L(lang, 'የቅዱስ ጋብቻ (Royal Rose-Gold)', 'Holy Matrimony (Royal Rose-Gold)', 'Qullaawu Adhama')}</option>
        </select>
        <input name="name" value="${name}" placeholder="${certKey === 'marriage' ? L(lang, 'የሙሽራው እና የሙሽሪት ሙሉ ስም *', 'Groom & Bride Full Names *', 'Adhamaano Su\'ma *') : L(lang, 'የተሸላሚው / ተጠማቂው ሙሉ ስም *', 'Recipient Full Name *', 'Wo\'ma Su\'ma *')}" required />
        <input name="subtitle" value="${subtitle}" placeholder="${L(lang, 'የአገልግሎት ዘርፍ / ቦታ / ዝርዝር', 'Ministry Role / Place / Details', 'Soqqanshote Kifle / Darga')}" />
        <input name="officiant" value="${officiant}" placeholder="${L(lang, 'አጥማቂ / አጋቢ መጋቢ ወይም ኃላፊ', 'Officiating Minister', 'Massagaanchu / Cimeessa')}" />
        <input name="date" value="${date}" placeholder="${L(lang, 'ቀን (በኢትዮጵያ ዓ.ም)', 'Date (E.C.)', 'Barra')}" />
        <input name="witnesses" value="${witnesses}" placeholder="${L(lang, 'ምስክሮች (Optional)', 'Witnesses (Optional)', 'Naqaasha (Optional)')}" />
      </div>
      <div class="cert-actions">
        <button type="submit" class="cert-btn" style="background:linear-gradient(135deg,#1d4ed8,#2563eb);">✨ ${L(lang, 'ሰርተፊኬቱን አዘጋጅ', 'Generate Certificate', 'Sartifikeete Qixxeessi')}</button>
        <button type="button" onclick="downloadCertPng()" class="cert-btn" style="background:linear-gradient(135deg,#b45309,#f59e0b);color:#0b192c;">⬇️ ${L(lang, 'በከፍተኛ ጥራት PNG አውርድ', 'Download High-Res PNG', 'PNG Fushshi')}</button>
        <button type="button" onclick="window.print()" class="cert-btn" style="background:linear-gradient(135deg,#15803d,#10b981);">🖨️ ${L(lang, 'አትም / Save PDF', 'Print / Save PDF', 'Attami / PDF')}</button>
      </div>
    </form>
  </div>

  <!-- ==================== CERTIFICATE CANVAS ==================== -->
  <div id="yaye-cert-canvas" class="cert-canvas cert-style-${certKey}">
    <div class="cert-eth-strip"><span></span><span></span><span></span></div>
    <img src="/logo.png" alt="" class="cert-watermark" onerror="this.style.display='none'" />

    ${certKey === 'baptism' ? `
      <svg class="cert-svg-deco" viewBox="0 0 900 620" preserveAspectRatio="none">
        <path d="M0,565 Q225,520 450,565 T900,555 L900,620 L0,620 Z" fill="rgba(14,165,233,0.12)"/>
        <path d="M0,585 Q225,545 450,585 T900,575 L900,620 L0,620 Z" fill="rgba(2,132,199,0.14)"/>
      </svg>` : (certKey === 'marriage' ? `
      <svg class="cert-svg-deco" viewBox="0 0 900 620" preserveAspectRatio="none">
        <circle cx="72" cy="72" r="56" fill="none" stroke="rgba(244,63,94,0.16)" stroke-width="2"/>
        <circle cx="828" cy="548" r="64" fill="none" stroke="rgba(245,158,11,0.18)" stroke-width="2"/>
        <path d="M24,24 L95,24 M24,24 L24,95 M876,596 L805,596 M876,596 L876,525" stroke="rgba(190,18,60,0.28)" stroke-width="3"/>
      </svg>` : `
      <svg class="cert-svg-deco" viewBox="0 0 900 620" preserveAspectRatio="none">
        <polygon points="0,0 110,0 0,110" fill="rgba(180,83,9,0.12)"/>
        <polygon points="900,0 790,0 900,110" fill="rgba(30,58,138,0.12)"/>
        <polygon points="0,620 110,620 0,510" fill="rgba(30,58,138,0.12)"/>
        <polygon points="900,620 790,620 900,510" fill="rgba(180,83,9,0.12)"/>
      </svg>`)}

    <div class="cert-inner">
      <div class="cert-top-banner">
        <div class="cert-org-row">
          <img src="/logo.png" alt="Logo" class="cert-org-logo" onerror="this.style.display='none'" />
          <div style="text-align:left;">
            <div style="font-size:1.15rem;font-weight:900;color:#ffffff;line-height:1.25;">የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን — ያዬ አጥቢያ</div>
            <div style="font-size:0.78rem;font-weight:800;color:#fef08a;letter-spacing:0.6px;margin-top:2px;">ETHIOPIA MISGANA EVANGELICAL CHURCH • YAYE LOCAL CHURCH</div>
          </div>
        </div>
      </div>

      <div class="cert-badge-pill">${cfg.badge}</div>
      <h1 class="cert-title">${cfg.icon} ${cfg.title}</h1>

      <div class="cert-intro">${cfg.intro}</div>
      <div class="cert-recipient">${name}</div>
      <div class="cert-sub-pill">${subtitle}</div>

      <p class="cert-body-p">${cfg.body1}</p>
      <p class="cert-blessing-p">${cfg.body2}</p>

      <!-- PRIMARY SCRIPTURE VERSE BANNER -->
      <div class="cert-verse-box">
        <div class="cert-verse-text">${cfg.verse1}</div>
        <div class="cert-verse-ref">${cfg.ref1}</div>
      </div>

      <!-- SECONDARY SUPPORTING BIBLE VERSE -->
      <div class="cert-verse2-box">📖 ${cfg.verse2}</div>

      <!-- OFFICIAL METADATA STRIP -->
      <div class="cert-meta-bar">
        <span>📅 <strong>${L(lang, 'ቀን', 'Date', 'Barra')}:</strong> ${date}</span>
        <span>🔖 <strong>${L(lang, 'ቁጥር', 'Cert No', 'Kiiro')}:</strong> ${certNo}</span>
        <span>⛪ <strong>${L(lang, 'አገልጋይ / አስፈጻሚ', 'Officiant', 'Cimeessa')}:</strong> ${officiant}</span>
        ${witnesses ? `<span>👥 <strong>${L(lang, 'ምስክሮች', 'Witnesses', 'Naqaasha')}:</strong> ${witnesses}</span>` : ''}
      </div>

      <!-- SIGNATURES, EMBOSSED MEDAL & QR VERIFICATION -->
      <div class="cert-footer-row">
        <div class="cert-sig-col">
          ${(sealInfo.apply_to_docs && sealInfo.signature_file) ? `<img src="/files/${encodeURIComponent(sealInfo.signature_file)}" style="max-height:46px;display:block;margin:0 auto 2px;" />` : '<div style="height:30px;"></div>'}
          <div style="border-top:1.5px solid #334155;padding-top:4px;font-weight:800;">${escHtml(sealInfo.chair_name || L(lang, 'የአጥቢያው ሊቀመንበር', 'Church Chairperson', 'Axxibiyu Umo'))}</div>
          <div style="font-size:0.72rem;color:#64748b;">${L(lang, 'የአጥቢያው ሊቀመንበር', 'Church Chairperson', 'Axxibiyu Umo')}</div>
        </div>

        <div style="display:flex;align-items:center;gap:12px;justify-content:center;">
          ${(sealInfo.apply_to_docs && sealInfo.seal_file)
            ? `<img src="/files/${encodeURIComponent(sealInfo.seal_file)}" style="width:86px;height:86px;object-fit:contain;" />`
            : `<div class="cert-medal"><span style="font-size:1.35rem;">${cfg.icon}</span><span>YAYE CHURCH</span><span>${cfg.sealLabel}</span><span>OFFICIAL</span></div>`}
          <div class="cert-qr-wrap">
            <img src="${qrSrc}" alt="QR" />
            <div><strong>VERIFIED</strong><br/>${certNo}<br/>Yaye Church</div>
          </div>
        </div>

        <div class="cert-sig-col">
          <div style="height:30px;"></div>
          <div style="border-top:1.5px solid #334155;padding-top:4px;font-weight:800;">${L(lang, 'የአጥቢያው ጸሐፊ', 'Church Secretary', 'Axxibiyu Borreessaanchu')}</div>
          <div style="font-size:0.72rem;color:#64748b;">${L(lang, 'ፊርማና ማህተም', 'Signature & Seal', 'Furmaata')}</div>
        </div>
      </div>
    </div>
  </div>

  <div class="no-print" style="text-align:center;margin-top:12px;">
    <a href="/?lang=${lang}" style="color:#fef08a;font-weight:700;">&larr; ${L(lang, 'ወደ ዋናው ገጽ ተመለስ', 'Back to Home', 'Umi Qoolira Higi')}</a>
  </div>

  <script src="https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js"></script>
  <script>
    async function downloadCertPng() {
      var el = document.getElementById('yaye-cert-canvas');
      if (!el || typeof html2canvas === 'undefined') { window.print(); return; }
      try {
        if (window.showYayeToast) showYayeToast('⏳ Preparing high-resolution Certificate PNG...');
        var c = await html2canvas(el, { scale: 3, useCORS: true, allowTaint: false, backgroundColor: '#ffffff' });
        var a = document.createElement('a');
        a.download = 'Yaye-Certificate-${safeSlug}.png';
        a.href = c.toDataURL('image/png', 1.0);
        document.body.appendChild(a); a.click(); a.remove();
        if (window.showYayeToast) showYayeToast('✅ Certificate PNG downloaded!');
      } catch (e) {
        window.print();
      }
    }
  </script>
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

  app.get('/export/members.csv', guard('chairperson', 'secretary', 'elders', 'auditor'), async (req, res) => {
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

  app.get('/export/finance.csv', guard('chairperson', 'treasurer', 'auditor'), async (req, res) => {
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
  sendTelegramAlert,
  sendTelegramChannelBroadcast
};
