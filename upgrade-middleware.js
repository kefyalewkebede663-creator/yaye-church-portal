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

const MASTER_CSS = "@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Ethiopic:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');\n\n/* ==========================================================================\n   BASE DESIGN TOKENS & DEFAULT (HOME \u2014 ROYAL SAPPHIRE & CELESTIAL GOLD)\n   ========================================================================== */\n:root {\n  --p-bg: linear-gradient(135deg, #0d2149 0%, #1d4ed8 48%, #0f766e 100%);\n  --p-accent: #d4af37;\n  --p-accent-2: #2563eb;\n  --p-btn: linear-gradient(135deg, #1d4ed8 0%, #0284c7 100%);\n  --p-btn-glow: rgba(37, 99, 235, 0.38);\n  --p-card-bg: rgba(255, 255, 255, 0.93);\n  --p-card-border: rgba(212, 175, 55, 0.45);\n  --p-card-radius: 22px;\n  --p-card-top: linear-gradient(90deg, #1d4ed8, #d4af37, #0f766e);\n  --p-th-bg: rgba(29, 78, 216, 0.11);\n  --p-th-color: #1e3a8a;\n  --p-nav-bg: rgba(13, 33, 73, 0.84);\n  --p-orb-1: #38bdf8;\n  --p-orb-2: #facc15;\n  --p-orb-3: #34d399;\n  --p-pattern: radial-gradient(rgba(255,255,255,0.16) 1.2px, transparent 1.2px);\n  --p-pattern-size: 24px 24px;\n  --p-badge-name: '\u26ea Yaye Royal Portal';\n}\n\n/* ==========================================================================\n   1. CHAIRPERSON (/chairperson) \u2014 IMPERIAL INDIGO, ROYAL COBALT & CROWN GOLD\n      Shape: Executive Sculpted Bevel Corners + Double Crown Gold Top Ribbon\n   ========================================================================== */\nhtml[data-portal=\"chairperson\"] {\n  --p-bg: linear-gradient(135deg, #131c4e 0%, #2b2d8a 45%, #7c4a03 100%);\n  --p-accent: #f59e0b;\n  --p-accent-2: #4338ca;\n  --p-btn: linear-gradient(135deg, #312e81 0%, #b45309 100%);\n  --p-btn-glow: rgba(245, 158, 11, 0.42);\n  --p-card-bg: rgba(255, 253, 248, 0.95);\n  --p-card-border: rgba(245, 158, 11, 0.55);\n  --p-card-radius: 26px 8px 26px 8px;\n  --p-card-top: linear-gradient(90deg, #312e81, #f59e0b, #fef08a, #312e81);\n  --p-th-bg: rgba(49, 46, 129, 0.12);\n  --p-th-color: #1e1b4b;\n  --p-nav-bg: rgba(19, 28, 78, 0.88);\n  --p-orb-1: #fbbf24;\n  --p-orb-2: #818cf8;\n  --p-orb-3: #f59e0b;\n  --p-pattern: linear-gradient(45deg, rgba(255,255,255,0.06) 25%, transparent 25%, transparent 75%, rgba(255,255,255,0.06) 75%),\n               linear-gradient(45deg, rgba(255,255,255,0.06) 25%, transparent 25%, transparent 75%, rgba(255,255,255,0.06) 75%);\n  --p-pattern-size: 36px 36px;\n}\n\n/* ==========================================================================\n   2. SECRETARY (/secretary) \u2014 CERULEAN SKY, OCEAN AZURE & PEARL FROST\n      Shape: Editorial Folio Leaf Corners (28px 10px 28px 10px) + Crisp Left Bar\n   ========================================================================== */\nhtml[data-portal=\"secretary\"] {\n  --p-bg: linear-gradient(135deg, #0c4a6e 0%, #0284c7 50%, #06b6d4 100%);\n  --p-accent: #0284c7;\n  --p-accent-2: #0891b2;\n  --p-btn: linear-gradient(135deg, #0369a1 0%, #06b6d4 100%);\n  --p-btn-glow: rgba(6, 182, 212, 0.4);\n  --p-card-bg: rgba(248, 253, 255, 0.95);\n  --p-card-border: rgba(56, 189, 248, 0.52);\n  --p-card-radius: 28px 10px 28px 10px;\n  --p-card-top: linear-gradient(90deg, #0369a1, #38bdf8, #22d3ee);\n  --p-th-bg: rgba(2, 132, 199, 0.12);\n  --p-th-color: #0c4a6e;\n  --p-nav-bg: rgba(12, 74, 110, 0.88);\n  --p-orb-1: #7dd3fc;\n  --p-orb-2: #22d3ee;\n  --p-orb-3: #bae6fd;\n  --p-pattern: linear-gradient(rgba(255,255,255,0.08) 1px, transparent 1px),\n               linear-gradient(90deg, rgba(255,255,255,0.08) 1px, transparent 1px);\n  --p-pattern-size: 28px 28px;\n}\n\n/* ==========================================================================\n   3. TREASURER (/treasurer) \u2014 EMERALD JADE, MINT & BULLION GOLD\n      Shape: Vault Shield Cards (18px 18px 28px 28px) + Metallic Gold Trim\n   ========================================================================== */\nhtml[data-portal=\"treasurer\"] {\n  --p-bg: linear-gradient(135deg, #064e3b 0%, #047857 48%, #b45309 100%);\n  --p-accent: #10b981;\n  --p-accent-2: #d97706;\n  --p-btn: linear-gradient(135deg, #059669 0%, #d97706 100%);\n  --p-btn-glow: rgba(16, 185, 129, 0.42);\n  --p-card-bg: rgba(250, 255, 252, 0.95);\n  --p-card-border: rgba(16, 185, 129, 0.48);\n  --p-card-radius: 16px 16px 30px 30px;\n  --p-card-top: linear-gradient(90deg, #059669, #34d399, #fbbf24);\n  --p-th-bg: rgba(5, 150, 105, 0.12);\n  --p-th-color: #064e3b;\n  --p-nav-bg: rgba(6, 78, 59, 0.88);\n  --p-orb-1: #34d399;\n  --p-orb-2: #fcd34d;\n  --p-orb-3: #6ee7b7;\n  --p-pattern: repeating-linear-gradient(-45deg, rgba(255,255,255,0.06) 0, rgba(255,255,255,0.06) 2px, transparent 2px, transparent 18px);\n  --p-pattern-size: 26px 26px;\n}\n\n/* ==========================================================================\n   4. AUDITOR (/auditor) \u2014 AMETHYST VIOLET, ROYAL PLUM & CRYSTAL SILVER\n      Shape: Precision Architectural Cards (12px sharp + Dual Accent Border)\n   ========================================================================== */\nhtml[data-portal=\"auditor\"] {\n  --p-bg: linear-gradient(135deg, #3b0764 0%, #6d28d9 52%, #2563eb 100%);\n  --p-accent: #8b5cf6;\n  --p-accent-2: #3b82f6;\n  --p-btn: linear-gradient(135deg, #6d28d9 0%, #2563eb 100%);\n  --p-btn-glow: rgba(139, 92, 246, 0.44);\n  --p-card-bg: rgba(252, 250, 255, 0.95);\n  --p-card-border: rgba(139, 92, 246, 0.5);\n  --p-card-radius: 14px 26px 14px 26px;\n  --p-card-top: linear-gradient(90deg, #6d28d9, #a78bfa, #38bdf8);\n  --p-th-bg: rgba(109, 40, 217, 0.11);\n  --p-th-color: #4c1d95;\n  --p-nav-bg: rgba(59, 7, 100, 0.88);\n  --p-orb-1: #c084fc;\n  --p-orb-2: #60a5fa;\n  --p-orb-3: #e879f9;\n  --p-pattern: radial-gradient(circle at 12px 12px, rgba(255,255,255,0.12) 1.5px, transparent 0),\n               radial-gradient(circle at 24px 24px, rgba(255,255,255,0.08) 1.5px, transparent 0);\n  --p-pattern-size: 28px 28px;\n}\n\n/* ==========================================================================\n   5. DEACON (/deacon) \u2014 WARM TERRACOTTA, SUNSET AMBER & HONEY GOLD\n      Shape: Warm Scalloped Service Cards (28px rounded + Honey-Orange Glow)\n   ========================================================================== */\nhtml[data-portal=\"deacon\"] {\n  --p-bg: linear-gradient(135deg, #7c2d12 0%, #c2410c 46%, #eab308 100%);\n  --p-accent: #ea580c;\n  --p-accent-2: #eab308;\n  --p-btn: linear-gradient(135deg, #c2410c 0%, #f59e0b 100%);\n  --p-btn-glow: rgba(234, 88, 12, 0.42);\n  --p-card-bg: rgba(255, 252, 245, 0.95);\n  --p-card-border: rgba(249, 115, 22, 0.52);\n  --p-card-radius: 28px;\n  --p-card-top: linear-gradient(90deg, #c2410c, #fb923c, #facc15);\n  --p-th-bg: rgba(234, 88, 12, 0.11);\n  --p-th-color: #7c2d12;\n  --p-nav-bg: rgba(124, 45, 18, 0.88);\n  --p-orb-1: #fde047;\n  --p-orb-2: #fb923c;\n  --p-orb-3: #fed7aa;\n  --p-pattern: repeating-linear-gradient(60deg, rgba(255,255,255,0.06) 0, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 20px),\n               repeating-linear-gradient(-60deg, rgba(255,255,255,0.06) 0, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 20px);\n  --p-pattern-size: 32px 32px;\n}\n\n/* ==========================================================================\n   6. SPECIAL GIFTS (/special-gifts) \u2014 RUBY ROSE, CORAL SUNSET & CHAMPAGNE\n      Shape: Heart-Warmth Soft Pillowed Cards (30px) + Shimmering Rose-Gold\n   ========================================================================== */\nhtml[data-portal=\"gifts\"] {\n  --p-bg: linear-gradient(135deg, #881337 0%, #e11d48 48%, #f59e0b 100%);\n  --p-accent: #e11d48;\n  --p-accent-2: #f59e0b;\n  --p-btn: linear-gradient(135deg, #be123c 0%, #f59e0b 100%);\n  --p-btn-glow: rgba(225, 29, 72, 0.42);\n  --p-card-bg: rgba(255, 250, 252, 0.95);\n  --p-card-border: rgba(244, 63, 94, 0.48);\n  --p-card-radius: 30px 30px 18px 18px;\n  --p-card-top: linear-gradient(90deg, #be123c, #fb7185, #fbbf24);\n  --p-th-bg: rgba(225, 29, 72, 0.1);\n  --p-th-color: #881337;\n  --p-nav-bg: rgba(136, 19, 55, 0.88);\n  --p-orb-1: #fda4af;\n  --p-orb-2: #fde047;\n  --p-orb-3: #fb7185;\n  --p-pattern: radial-gradient(circle, rgba(255,255,255,0.14) 2px, transparent 2px);\n  --p-pattern-size: 30px 30px;\n}\n\n/* ==========================================================================\n   7. SUGGESTIONS & POLLS (/suggestions) \u2014 TURQUOISE TEAL, AQUA & SEAFOAM\n      Shape: Speech-Bubble Asymmetric Cards (26px 26px 26px 6px)\n   ========================================================================== */\nhtml[data-portal=\"suggestions\"] {\n  --p-bg: linear-gradient(135deg, #115e59 0%, #0d9488 48%, #0284c7 100%);\n  --p-accent: #0d9488;\n  --p-accent-2: #0284c7;\n  --p-btn: linear-gradient(135deg, #0f766e 0%, #0284c7 100%);\n  --p-btn-glow: rgba(13, 148, 136, 0.42);\n  --p-card-bg: rgba(247, 255, 254, 0.95);\n  --p-card-border: rgba(20, 184, 166, 0.5);\n  --p-card-radius: 26px 26px 26px 6px;\n  --p-card-top: linear-gradient(90deg, #0f766e, #2dd4bf, #38bdf8);\n  --p-th-bg: rgba(13, 148, 136, 0.11);\n  --p-th-color: #115e59;\n  --p-nav-bg: rgba(17, 94, 89, 0.88);\n  --p-orb-1: #5eead4;\n  --p-orb-2: #38bdf8;\n  --p-orb-3: #99f6e4;\n  --p-pattern: repeating-radial-gradient(circle at 0 0, rgba(255,255,255,0.06) 0, rgba(255,255,255,0.06) 2px, transparent 2px, transparent 22px);\n  --p-pattern-size: 44px 44px;\n}\n\n/* ==========================================================================\n   8. ELDERS & PRAYER (/elders, /elders-request, /prayer-wall)\n      Theme: Royal Orchid, Serene Lavender & Rose-Gold Sanctuary\n      Shape: Cathedral Sanctuary Arch Cards (32px 32px 16px 16px)\n   ========================================================================== */\nhtml[data-portal=\"elders\"] {\n  --p-bg: linear-gradient(135deg, #4a044e 0%, #7e22ce 48%, #db2777 100%);\n  --p-accent: #9333ea;\n  --p-accent-2: #ec4899;\n  --p-btn: linear-gradient(135deg, #7e22ce 0%, #db2777 100%);\n  --p-btn-glow: rgba(147, 51, 234, 0.44);\n  --p-card-bg: rgba(253, 249, 255, 0.95);\n  --p-card-border: rgba(192, 132, 252, 0.55);\n  --p-card-radius: 32px 32px 16px 16px;\n  --p-card-top: linear-gradient(90deg, #7e22ce, #e879f9, #f472b6);\n  --p-th-bg: rgba(126, 34, 206, 0.11);\n  --p-th-color: #581c87;\n  --p-nav-bg: rgba(74, 4, 78, 0.88);\n  --p-orb-1: #f0abfc;\n  --p-orb-2: #f472b6;\n  --p-orb-3: #c084fc;\n  --p-pattern: radial-gradient(ellipse at center, rgba(255,255,255,0.12) 1px, transparent 1px);\n  --p-pattern-size: 26px 26px;\n}\n\n/* ==========================================================================\n   9. MEMBERSHIP & FAMILY (/membership-form, /member-card)\n      Theme: Lush Botanical Emerald, Spring Green & Fresh Teal\n      Shape: Organic Botanical Petal Cards (30px 10px 30px 10px)\n   ========================================================================== */\nhtml[data-portal=\"membership\"] {\n  --p-bg: linear-gradient(135deg, #14532d 0%, #16a34a 48%, #0d9488 100%);\n  --p-accent: #16a34a;\n  --p-accent-2: #0d9488;\n  --p-btn: linear-gradient(135deg, #15803d 0%, #0d9488 100%);\n  --p-btn-glow: rgba(22, 163, 74, 0.42);\n  --p-card-bg: rgba(248, 255, 250, 0.95);\n  --p-card-border: rgba(74, 222, 128, 0.55);\n  --p-card-radius: 30px 10px 30px 10px;\n  --p-card-top: linear-gradient(90deg, #15803d, #4ade80, #2dd4bf);\n  --p-th-bg: rgba(22, 163, 74, 0.11);\n  --p-th-color: #14532d;\n  --p-nav-bg: rgba(20, 83, 45, 0.88);\n  --p-orb-1: #86efac;\n  --p-orb-2: #2dd4bf;\n  --p-orb-3: #fde047;\n  --p-pattern: radial-gradient(circle at 14px 14px, rgba(255,255,255,0.12) 2px, transparent 2px);\n  --p-pattern-size: 32px 32px;\n}\n\n/* ==========================================================================\n   10. PUBLIC CHURCH READING HUB (/public-hub)\n       Theme: Sunrise Glory \u2014 Deep Royal Blue, Crimson Dawn & Warm Sun Gold\n       Shape: Editorial Magazine Cards (24px 24px 8px 24px)\n   ========================================================================== */\nhtml[data-portal=\"hub\"] {\n  --p-bg: linear-gradient(135deg, #7f1d1d 0%, #b45309 42%, #1d4ed8 100%);\n  --p-accent: #d97706;\n  --p-accent-2: #1d4ed8;\n  --p-btn: linear-gradient(135deg, #b45309 0%, #1d4ed8 100%);\n  --p-btn-glow: rgba(217, 119, 6, 0.42);\n  --p-card-bg: rgba(255, 253, 250, 0.95);\n  --p-card-border: rgba(251, 191, 36, 0.55);\n  --p-card-radius: 24px 24px 8px 24px;\n  --p-card-top: linear-gradient(90deg, #b91c1c, #f59e0b, #2563eb);\n  --p-th-bg: rgba(180, 83, 9, 0.11);\n  --p-th-color: #7c2d12;\n  --p-nav-bg: rgba(127, 29, 29, 0.86);\n  --p-orb-1: #fcd34d;\n  --p-orb-2: #f87171;\n  --p-orb-3: #60a5fa;\n  --p-pattern: repeating-linear-gradient(135deg, rgba(255,255,255,0.06) 0, rgba(255,255,255,0.06) 2px, transparent 2px, transparent 22px);\n  --p-pattern-size: 30px 30px;\n}\n\n/* ==========================================================================\n   LOGIN & CERTIFICATE SPECIAL PORTALS\n   ========================================================================== */\nhtml[data-portal=\"login\"] {\n  --p-bg: linear-gradient(135deg, #1e3a8a 0%, #4338ca 50%, #0f766e 100%);\n  --p-card-radius: 28px;\n  --p-card-top: linear-gradient(90deg, #2563eb, #d4af37, #14b8a6);\n  --p-orb-1: #60a5fa;\n  --p-orb-2: #fcd34d;\n  --p-orb-3: #2dd4bf;\n}\nhtml[data-portal=\"certificate\"] {\n  --p-bg: linear-gradient(135deg, #451a03 0%, #92400e 45%, #1e3a8a 100%);\n  --p-card-radius: 18px;\n  --p-orb-1: #fde047;\n  --p-orb-2: #f59e0b;\n  --p-orb-3: #93c5fd;\n}\n\n/* ==========================================================================\n   UNIVERSAL LAYOUT, ANIMATED AMBIENT BACKDROP & HIGH-END GLASSMORPHISM\n   ========================================================================== */\nhtml {\n  min-height: 100%;\n  background: var(--p-bg) !important;\n  background-attachment: fixed !important;\n}\n\nhtml[data-portal] body {\n  font-family: 'Noto Sans Ethiopic', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif !important;\n  background: transparent !important;\n  background-image: none !important;\n  padding-bottom: 88px !important;\n  position: relative;\n  min-height: 100vh;\n}\n\n/* Vibrant Non-Black Ambient Floating Orbs & Unique Geometric Pattern per Portal */\n.yaye-ambient-bg {\n  position: fixed !important;\n  inset: 0 !important;\n  z-index: -1 !important;\n  pointer-events: none !important;\n  overflow: hidden !important;\n  background: var(--p-bg) !important;\n}\n\n.yaye-geo-pattern {\n  position: absolute !important;\n  inset: 0 !important;\n  background-image: var(--p-pattern) !important;\n  background-size: var(--p-pattern-size) !important;\n  opacity: 0.9 !important;\n}\n\n.yaye-ambient-bg .orb {\n  position: absolute !important;\n  border-radius: 50% !important;\n  filter: blur(68px) !important;\n  opacity: 0.42 !important;\n  animation: yaye-orb-float 16s ease-in-out infinite alternate !important;\n}\n.yaye-ambient-bg .orb-1 {\n  width: 340px; height: 340px; top: -80px; left: -70px;\n  background: var(--p-orb-1);\n}\n.yaye-ambient-bg .orb-2 {\n  width: 300px; height: 300px; bottom: 8%; right: -60px;\n  background: var(--p-orb-2);\n  animation-delay: -5s !important;\n}\n.yaye-ambient-bg .orb-3 {\n  width: 220px; height: 220px; top: 42%; left: 38%;\n  background: var(--p-orb-3);\n  opacity: 0.25 !important;\n  animation-delay: -10s !important;\n}\n\n@keyframes yaye-orb-float {\n  0% { transform: translate(0, 0) scale(1); }\n  50% { transform: translate(28px, -22px) scale(1.08); }\n  100% { transform: translate(-18px, 24px) scale(0.96); }\n}\n\n/* Optional User Daylight / Twilight Mode Toggles */\nhtml.yaye-light .yaye-ambient-bg {\n  background: linear-gradient(135deg, #f8fafc 0%, #e0f2fe 50%, #fef3c7 100%) !important;\n}\nhtml.yaye-light body { color: #0f172a !important; }\nhtml.yaye-dark .yaye-ambient-bg {\n  filter: brightness(0.68) saturate(1.18) !important;\n}\nhtml.yaye-dark .adm-card,\nhtml.yaye-dark .p-card,\nhtml.yaye-dark .card,\nhtml.yaye-dark .yaye-glass-card {\n  background: rgba(15, 23, 42, 0.9) !important;\n  color: #f8fafc !important;\n  border-color: rgba(212, 175, 55, 0.45) !important;\n}\nhtml.yaye-dark input, html.yaye-dark select, html.yaye-dark textarea {\n  background: rgba(30, 41, 59, 0.92) !important;\n  color: #f8fafc !important;\n  border-color: rgba(148, 163, 184, 0.35) !important;\n}\n\n/* ==========================================================================\n   SIGNATURE PORTAL CARDS \u2014 UNIQUE SHAPE, TOP GRADIENT RIBBON & 3D LIFT\n   ========================================================================== */\n.adm-card,\n.p-card,\n.card,\n.yaye-glass-card {\n  position: relative !important;\n  background: var(--p-card-bg) !important;\n  color: #0f172a !important;\n  backdrop-filter: blur(16px) !important;\n  -webkit-backdrop-filter: blur(16px) !important;\n  border: 1px solid var(--p-card-border) !important;\n  border-radius: var(--p-card-radius) !important;\n  box-shadow: 0 16px 38px rgba(15, 23, 42, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.85) !important;\n  padding: 20px !important;\n  margin-bottom: 18px !important;\n  overflow: hidden !important;\n  transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.25s ease !important;\n}\n\n.adm-card::before,\n.p-card::before,\n.yaye-glass-card::before {\n  content: '' !important;\n  position: absolute !important;\n  top: 0 !important;\n  left: 0 !important;\n  right: 0 !important;\n  height: 5px !important;\n  background: var(--p-card-top) !important;\n}\n\n.adm-card:hover,\n.p-card:hover {\n  box-shadow: 0 22px 44px rgba(15, 23, 42, 0.24), 0 0 0 1.5px var(--p-card-border) !important;\n}\n\n/* Portal Sub-Navigation & Language Bar Styled to Match Each Dashboard */\n.yaye-lang-bar {\n  background: var(--p-nav-bg) !important;\n  backdrop-filter: blur(14px) !important;\n  -webkit-backdrop-filter: blur(14px) !important;\n  border: 1px solid rgba(255, 255, 255, 0.28) !important;\n  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.22) !important;\n}\n\n.p-nav {\n  background: var(--p-nav-bg) !important;\n  backdrop-filter: blur(14px) !important;\n  border: 1px solid rgba(255, 255, 255, 0.26) !important;\n  border-radius: 18px !important;\n  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.2) !important;\n}\n\n.adm-subnav a {\n  background: rgba(255, 255, 255, 0.88) !important;\n  color: var(--p-th-color) !important;\n  border: 1px solid var(--p-card-border) !important;\n  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1) !important;\n  padding: 6px 13px !important;\n  transition: transform 0.18s ease, background 0.18s ease !important;\n}\n.adm-subnav a:hover {\n  background: var(--p-accent) !important;\n  color: #ffffff !important;\n  transform: translateY(-2px) !important;\n}\n\n/* ==========================================================================\n   HOME HUB 10-DASHBOARD CARDS \u2014 3D GLASS BEVEL + SHINE SWEEP\n   ========================================================================== */\n.hub-grid {\n  display: grid !important;\n  grid-template-columns: repeat(auto-fit, minmax(265px, 1fr)) !important;\n  gap: 18px !important;\n}\n\n.hub-card {\n  position: relative !important;\n  overflow: hidden !important;\n  border-radius: 24px 10px 24px 10px !important;\n  border: 1.5px solid rgba(255, 255, 255, 0.34) !important;\n  box-shadow: 0 16px 32px rgba(10, 20, 45, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.35) !important;\n  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.28s ease !important;\n}\n\n.hub-card::after {\n  content: '' !important;\n  position: absolute !important;\n  top: -40px; right: -40px;\n  width: 120px; height: 120px;\n  border-radius: 50% !important;\n  background: radial-gradient(circle, rgba(255,255,255,0.22), transparent 70%) !important;\n  pointer-events: none !important;\n}\n\n.hub-card:hover {\n  transform: translateY(-8px) scale(1.018) !important;\n  box-shadow: 0 26px 46px rgba(10, 20, 45, 0.42), 0 0 0 2px rgba(254, 240, 138, 0.85) !important;\n}\n\n.hub-card .ic {\n  display: inline-flex !important;\n  align-items: center !important;\n  justify-content: center !important;\n  width: 52px !important;\n  height: 52px !important;\n  border-radius: 16px !important;\n  background: rgba(255, 255, 255, 0.18) !important;\n  border: 1px solid rgba(255, 255, 255, 0.3) !important;\n  font-size: 1.7rem !important;\n  margin-bottom: 10px !important;\n  box-shadow: 0 6px 14px rgba(0, 0, 0, 0.16) !important;\n}\n\n/* ==========================================================================\n   TABLES, FORM INPUTS & 3D TACTILE BUTTONS (MATCHING EACH PORTAL PALETTE)\n   ========================================================================== */\n.adm-table th, table th {\n  background: var(--p-th-bg) !important;\n  color: var(--p-th-color) !important;\n  font-weight: 800 !important;\n  border-bottom: 2px solid var(--p-card-border) !important;\n}\n\n.adm-table tr:hover td, table tr:hover td {\n  background: rgba(255, 255, 255, 0.45) !important;\n}\n\ninput, select, textarea, .adm-input {\n  border-radius: 12px !important;\n  border: 1.5px solid rgba(148, 163, 184, 0.45) !important;\n  background: rgba(255, 255, 255, 0.96) !important;\n  color: #0f172a !important;\n  transition: border-color 0.2s ease, box-shadow 0.2s ease !important;\n}\n\ninput:focus, select:focus, textarea:focus, .adm-input:focus {\n  outline: none !important;\n  border-color: var(--p-accent) !important;\n  box-shadow: 0 0 0 3px var(--p-btn-glow) !important;\n}\n\n.btn-primary {\n  background: var(--p-btn) !important;\n  color: #ffffff !important;\n  border: none !important;\n  border-radius: 12px !important;\n  padding: 10px 18px !important;\n  font-weight: 800 !important;\n  cursor: pointer !important;\n  box-shadow: 0 8px 18px var(--p-btn-glow) !important;\n  transition: transform 0.18s ease, box-shadow 0.18s ease !important;\n}\n.btn-primary:hover {\n  transform: translateY(-2px) !important;\n  box-shadow: 0 12px 24px var(--p-btn-glow) !important;\n}\n\n.btn-success {\n  background: linear-gradient(135deg, #15803d, #10b981) !important;\n  color: #ffffff !important;\n  border: none !important;\n  border-radius: 12px !important;\n  padding: 10px 18px !important;\n  font-weight: 800 !important;\n  cursor: pointer !important;\n  box-shadow: 0 8px 18px rgba(16, 185, 129, 0.35) !important;\n  transition: transform 0.18s ease !important;\n}\n.btn-success:hover { transform: translateY(-2px) !important; }\n\n.adm-btn-sm {\n  border-radius: 10px !important;\n  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.14) !important;\n  transition: transform 0.16s ease !important;\n}\n.adm-btn-sm:hover { transform: translateY(-1.5px) !important; }\n\n/* Stat Cards \u2014 Sculpted Frosted Gems */\n.yaye-stats-row {\n  display: grid !important;\n  grid-template-columns: repeat(auto-fit, minmax(125px, 1fr)) !important;\n  gap: 12px !important;\n  margin-bottom: 18px !important;\n}\n.yaye-stat-card {\n  background: var(--p-nav-bg) !important;\n  backdrop-filter: blur(14px) !important;\n  -webkit-backdrop-filter: blur(14px) !important;\n  border: 1px solid rgba(255, 255, 255, 0.28) !important;\n  border-top: 4px solid var(--p-accent) !important;\n  border-radius: 20px 8px 20px 8px !important;\n  padding: 14px 10px !important;\n  text-align: center !important;\n  box-shadow: 0 12px 26px rgba(0, 0, 0, 0.24) !important;\n  transition: transform 0.22s ease !important;\n}\n.yaye-stat-card:hover { transform: translateY(-4px) !important; }\n.yaye-stat-val { font-size: 1.45rem !important; font-weight: 800 !important; color: #fef08a !important; line-height: 1.2 !important; }\n.yaye-stat-lbl { font-size: 0.74rem !important; color: #f1f5f9 !important; margin-top: 4px !important; font-weight: 600 !important; }\n\n/* ==========================================================================\n   HERO BANNER, TICKER, COUNTDOWN, CREST RING, DIVIDERS, PILLS & MOBILE NAV\n   ========================================================================== */\n.yaye-ticker-bar {\n  background: var(--p-nav-bg) !important;\n  color: #fef9c3 !important;\n  border: 1px solid rgba(254, 240, 138, 0.5) !important;\n  font-size: 0.84rem !important; font-weight: 600 !important;\n  padding: 8px 12px !important; display: flex !important; align-items: center !important; gap: 10px !important;\n  overflow: hidden !important; border-radius: 999px !important; margin: 10px 0 14px !important;\n  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.24) !important;\n}\n.yaye-ticker-badge {\n  background: linear-gradient(135deg, #f59e0b, #fde047) !important; color: #0b192c !important;\n  font-weight: 800 !important; padding: 3px 11px !important; border-radius: 999px !important;\n  font-size: 0.72rem !important; white-space: nowrap !important; flex-shrink: 0 !important;\n}\n.yaye-ticker-track { overflow: hidden !important; white-space: nowrap !important; flex: 1 !important; }\n.yaye-ticker-text { display: inline-block !important; padding-left: 100% !important; color: #fef9c3 !important; animation: yaye-marquee 24s linear infinite !important; }\n.yaye-ticker-bar:hover .yaye-ticker-text { animation-play-state: paused !important; }\n@keyframes yaye-marquee { 0% { transform: translateX(0); } 100% { transform: translateX(-100%); } }\n\n.yaye-hero-wrap {\n  position: relative !important;\n  background: var(--p-nav-bg) !important;\n  backdrop-filter: blur(16px) !important;\n  color: #ffffff !important;\n  border: 1.5px solid rgba(254, 240, 138, 0.45) !important;\n  border-radius: 28px !important;\n  padding: 22px 18px 54px !important;\n  margin-bottom: 18px !important;\n  box-shadow: 0 20px 44px rgba(0, 0, 0, 0.32) !important;\n  overflow: hidden !important;\n}\n.yaye-hero-wave { position: absolute !important; bottom: 0 !important; left: 0 !important; width: 100% !important; height: 38px !important; pointer-events: none !important; display: block !important; }\n.yaye-hero-wave path { fill: rgba(255, 255, 255, 0.14) !important; }\n.yaye-hero-top { display: flex !important; align-items: center !important; justify-content: space-between !important; gap: 12px !important; flex-wrap: wrap !important; }\n.yaye-hero-brand { display: flex !important; align-items: center !important; gap: 14px !important; }\n.yaye-crest-ring {\n  width: 68px !important; height: 68px !important; min-width: 68px !important; max-width: 68px !important;\n  border-radius: 50% !important; padding: 3px !important;\n  background: conic-gradient(from 0deg, #d4af37, #fef08a, #f59e0b, #d4af37) !important;\n  box-shadow: 0 0 22px rgba(250, 204, 21, 0.65) !important;\n  display: flex !important; align-items: center !important; justify-content: center !important; overflow: hidden !important; flex-shrink: 0 !important;\n}\n.yaye-crest-ring img { width: 62px !important; height: 62px !important; max-width: 62px !important; max-height: 62px !important; border-radius: 50% !important; object-fit: cover !important; background: #ffffff !important; display: block !important; }\n.yaye-hero-title { margin: 0 !important; font-size: 1.2rem !important; font-weight: 800 !important; color: #ffffff !important; line-height: 1.35 !important; }\n.yaye-hero-sub { margin: 3px 0 0 !important; color: #fde68a !important; font-size: 0.82rem !important; }\n.yaye-hero-actions { display: flex !important; align-items: center !important; gap: 8px !important; flex-wrap: wrap !important; margin-top: 12px !important; }\n.yaye-glass-btn {\n  background: rgba(255, 255, 255, 0.16) !important; backdrop-filter: blur(10px) !important;\n  border: 1px solid rgba(255, 255, 255, 0.36) !important; color: #ffffff !important;\n  padding: 7px 13px !important; border-radius: 999px !important; font-size: 0.78rem !important; font-weight: 700 !important;\n  cursor: pointer !important; display: inline-flex !important; align-items: center !important; gap: 5px !important;\n  text-decoration: none !important; transition: transform 0.2s ease, background 0.2s ease !important;\n}\n.yaye-glass-btn:hover { background: rgba(255, 255, 255, 0.28) !important; transform: translateY(-2px) !important; }\n.yaye-gold-btn { background: linear-gradient(135deg, #d4af37, #f59e0b) !important; color: #0b192c !important; border: none !important; }\n.yaye-verse-glass { margin-top: 14px !important; background: rgba(255, 255, 255, 0.12) !important; border: 1px solid rgba(255, 255, 255, 0.24) !important; border-left: 4px solid #fde047 !important; border-radius: 16px !important; padding: 12px 15px !important; color: #ffffff !important; }\n.yaye-verse-tag { font-size: 0.7rem !important; font-weight: 800 !important; letter-spacing: 0.6px !important; color: #fef08a !important; text-transform: uppercase !important; margin-bottom: 4px !important; }\n.yaye-countdown-bar { margin-top: 12px !important; display: flex !important; align-items: center !important; justify-content: space-between !important; gap: 10px !important; flex-wrap: wrap !important; background: rgba(0, 0, 0, 0.26) !important; border: 1px solid rgba(254, 240, 138, 0.38) !important; border-radius: 16px !important; padding: 10px 14px !important; color: #ffffff !important; }\n.yaye-countdown-boxes { display: flex !important; gap: 7px !important; }\n.yaye-cd-unit { background: rgba(255, 255, 255, 0.15) !important; border: 1px solid rgba(255, 255, 255, 0.22) !important; border-radius: 12px !important; padding: 5px 10px !important; text-align: center !important; min-width: 48px !important; }\n.yaye-cd-num { display: block !important; font-size: 1rem !important; font-weight: 800 !important; color: #fef08a !important; line-height: 1.1 !important; }\n.yaye-cd-lbl { display: block !important; font-size: 0.65rem !important; color: #e2e8f0 !important; margin-top: 2px !important; }\n\n.yaye-cross-divider { display: flex !important; align-items: center !important; justify-content: center !important; gap: 12px !important; margin: 16px 0 20px !important; color: #fde047 !important; }\n.yaye-cross-divider::before, .yaye-cross-divider::after { content: '' !important; flex: 1 !important; height: 1.5px !important; background: linear-gradient(90deg, transparent, rgba(254, 240, 138, 0.85), transparent) !important; }\n.yaye-cross-icon { font-size: 0.95rem !important; font-weight: 800 !important; padding: 4px 12px !important; border-radius: 999px !important; background: rgba(255, 255, 255, 0.16) !important; border: 1px solid rgba(254, 240, 138, 0.6) !important; color: #fef08a !important; }\n\n.yaye-pill { display: inline-flex !important; align-items: center !important; gap: 5px !important; padding: 4px 12px !important; border-radius: 999px !important; font-size: 0.78rem !important; font-weight: 700 !important; }\n.yaye-pill-green { background: #dcfce7 !important; color: #166534 !important; border: 1px solid #86efac !important; }\n.yaye-pill-gold  { background: #fef9c3 !important; color: #854d0e !important; border: 1px solid #fde047 !important; }\n.yaye-pill-blue  { background: #dbeafe !important; color: #1e40af !important; border: 1px solid #93c5fd !important; }\n.yaye-pill-red   { background: #fee2e2 !important; color: #991b1b !important; border: 1px solid #fca5a5 !important; }\n\n.yaye-mobile-nav {\n  position: fixed !important; bottom: 10px !important; left: 10px !important; right: 10px !important; z-index: 9990 !important;\n  display: flex !important; justify-content: space-around !important; align-items: center !important;\n  background: var(--p-nav-bg) !important; backdrop-filter: blur(16px) !important;\n  -webkit-backdrop-filter: blur(16px) !important;\n  border: 1.5px solid rgba(254, 240, 138, 0.55) !important; border-radius: 999px !important; padding: 7px 6px !important;\n  box-shadow: 0 14px 32px rgba(0, 0, 0, 0.42) !important;\n}\n@media (min-width: 900px) { .yaye-mobile-nav { display: none !important; } }\n.yaye-mobile-nav a { color: #f1f5f9 !important; text-decoration: none !important; font-size: 0.7rem !important; font-weight: 700 !important; display: flex !important; flex-direction: column !important; align-items: center !important; gap: 2px !important; padding: 4px 10px !important; border-radius: 999px !important; }\n.yaye-mobile-nav a.active { background: rgba(254, 240, 138, 0.25) !important; color: #fef08a !important; }\n\nbutton[onclick*=\"theme\"], button[id*=\"style\"], .theme-btn, .style-btn, #themeFab { bottom: 76px !important; }\n\n#yaye-toast-container { position: fixed !important; top: 16px !important; right: 16px !important; z-index: 99999 !important; display: flex !important; flex-direction: column !important; gap: 8px !important; }\n.yaye-toast { background: var(--p-nav-bg) !important; color: #ffffff !important; border: 1px solid rgba(254, 240, 138, 0.55) !important; border-left: 4px solid #22c55e !important; padding: 11px 16px !important; border-radius: 14px !important; box-shadow: 0 12px 28px rgba(0, 0, 0, 0.35) !important; font-size: 0.86rem !important; font-weight: 600 !important; }\n\n.yaye-id-card { width: 340px !important; max-width: 100% !important; border-radius: 22px !important; overflow: hidden !important; border: 2.5px solid #d4af37 !important; background: linear-gradient(155deg, #ffffff 65%, #eff6ff 100%) !important; color: #0f172a !important; box-shadow: 0 18px 36px rgba(15, 23, 42, 0.32) !important; margin: 16px auto !important; }\n.yaye-cert-frame { max-width: 780px !important; margin: 20px auto !important; padding: 32px !important; background: #fffdf7 !important; color: #1e293b !important; border: 8px double #b45309 !important; outline: 2px solid #d4af37 !important; outline-offset: -14px !important; border-radius: 10px !important; text-align: center !important; }\n\n@media print {\n  @page { size: A4; margin: 12mm; }\n  html, body { background: #fff !important; color: #000 !important; padding-bottom: 0 !important; }\n  .no-print, .yaye-ambient-bg, .yaye-mobile-nav, #yaye-toast-container, .yaye-ticker-bar, .yaye-lang-bar, button { display: none !important; }\n}\n";
const PREMIUM_JS = "(function () {\n  if (window.__yayePremiumLoaded) return;\n  window.__yayePremiumLoaded = true;\n\n  function detectLang() {\n    var p = new URLSearchParams(window.location.search).get('lang');\n    if (p === 'en' || p === 'sid' || p === 'am') return p;\n    var m = document.cookie.match(/yaye_lang=(am|en|sid)/);\n    return m ? m[1] : 'am';\n  }\n  var activeLang = detectLang();\n\n  if ('serviceWorker' in navigator) {\n    window.addEventListener('load', function () {\n      navigator.serviceWorker.register('/sw.js').catch(function () {});\n    });\n  }\n\n  var deferredPrompt = null;\n  window.addEventListener('beforeinstallprompt', function (e) {\n    e.preventDefault();\n    deferredPrompt = e;\n    var btn = document.getElementById('yaye-pwa-install-btn');\n    if (btn) {\n      btn.style.display = 'inline-flex';\n      btn.onclick = function () {\n        if (!deferredPrompt) return;\n        deferredPrompt.prompt();\n        deferredPrompt.userChoice.then(function () { deferredPrompt = null; btn.style.display = 'none'; });\n      };\n    }\n  });\n\n  var savedTheme = localStorage.getItem('yaye-theme');\n  if (savedTheme === 'dark') document.documentElement.classList.add('yaye-dark');\n  if (savedTheme === 'light') document.documentElement.classList.add('yaye-light');\n\n  window.showYayeToast = function (msg, borderColor) {\n    var container = document.getElementById('yaye-toast-container');\n    if (!container) {\n      container = document.createElement('div');\n      container.id = 'yaye-toast-container';\n      document.body.appendChild(container);\n    }\n    var toast = document.createElement('div');\n    toast.className = 'yaye-toast';\n    toast.style.borderLeftColor = borderColor || '#22c55e';\n    toast.textContent = msg;\n    container.appendChild(toast);\n    setTimeout(function () { toast.remove(); }, 3400);\n  };\n\n  window.toggleYayeTheme = function () {\n    var html = document.documentElement;\n    if (html.classList.contains('yaye-dark')) {\n      html.classList.remove('yaye-dark'); html.classList.add('yaye-light');\n      localStorage.setItem('yaye-theme', 'light');\n      window.showYayeToast(activeLang === 'en' ? '\u2600\ufe0f Soft Daylight Mode' : (activeLang === 'sid' ? '\u2600\ufe0f Xawishshu Gara' : '\u2600\ufe0f \u1265\u122d\u1203\u1295 \u1308\u133d\u1273 \u1260\u122d\u1277\u120d'));\n    } else if (html.classList.contains('yaye-light')) {\n      html.classList.remove('yaye-light'); localStorage.removeItem('yaye-theme');\n      window.showYayeToast(activeLang === 'en' ? '\ud83c\udfa8 Unique Portal Signature Theme' : (activeLang === 'sid' ? '\ud83c\udfa8 Baxxino Daashiboorde Gara' : '\ud83c\udfa8 \u12e8\u12a5\u12eb\u1295\u12f3\u1295\u12f1 \u12f3\u123d\u1266\u122d\u12f5 \u120d\u12e9 \u12cd\u1265 \u1308\u133d\u1273'));\n    } else {\n      html.classList.add('yaye-dark'); localStorage.setItem('yaye-theme', 'dark');\n      window.showYayeToast(activeLang === 'en' ? '\ud83c\udf19 Evening Glass Mode' : (activeLang === 'sid' ? '\ud83c\udf19 Hashshate Gara' : '\ud83c\udf19 \u12e8\u121d\u123d\u1275 \u1218\u1235\u1273\u12c8\u1275 \u1308\u133d\u1273 \u1260\u122d\u1277\u120d'));\n    }\n  };\n\n  function runCounters() {\n    document.querySelectorAll('[data-count]').forEach(function (el) {\n      var target = parseInt(el.getAttribute('data-count'), 10) || 0;\n      var start = performance.now();\n      function step(now) {\n        var p = Math.min((now - start) / 850, 1);\n        el.textContent = Math.floor(p * target).toLocaleString();\n        if (p < 1) requestAnimationFrame(step);\n        else el.textContent = target.toLocaleString();\n      }\n      requestAnimationFrame(step);\n    });\n  }\n\n  function startCountdown() {\n    if (!document.getElementById('yaye-countdown')) return;\n    function update() {\n      var now = new Date();\n      var target = new Date(now);\n      var diffDays = (7 - now.getDay()) % 7;\n      target.setDate(now.getDate() + (diffDays === 0 && now.getHours() >= 9 ? 7 : diffDays));\n      target.setHours(9, 0, 0, 0);\n      var diff = Math.max(0, target - now);\n      var set = function (id, v) { var e = document.getElementById(id); if (e) e.textContent = String(v).padStart(2, '0'); };\n      set('cd-days', Math.floor(diff / 86400000));\n      set('cd-hours', Math.floor((diff % 86400000) / 3600000));\n      set('cd-mins', Math.floor((diff % 3600000) / 60000));\n      set('cd-secs', Math.floor((diff % 60000) / 1000));\n    }\n    update();\n    setInterval(update, 1000);\n  }\n\n  window.prayForRequest = async function (id, btn) {\n    try {\n      btn.disabled = true;\n      var res = await fetch('/api/pray/' + id, { method: 'POST' });\n      var data = await res.json();\n      if (data && typeof data.prayed_count !== 'undefined') {\n        var lbl = activeLang === 'en' ? '\ud83d\ude4f Prayed' : (activeLang === 'sid' ? '\ud83d\ude4f Huuccoommo' : '\ud83d\ude4f \u12a0\u1265\u122c \u1338\u120d\u12eb\u1208\u1201');\n        btn.innerHTML = lbl + ' (' + data.prayed_count + ')';\n        window.showYayeToast(activeLang === 'en' ? '\ud83d\ude4f Prayer recorded! God bless you.' : (activeLang === 'sid' ? '\ud83d\ude4f Huucatto borreessantino!' : '\ud83d\ude4f \u1338\u120e\u1275\u12ce \u1270\u1218\u12dd\u130d\u1267\u120d!'));\n      }\n    } catch (_) { btn.disabled = false; }\n  };\n\n  function injectMobileNav() {\n    if (document.querySelector('.yaye-mobile-nav')) return;\n    var p = window.location.pathname;\n    var Lbl = activeLang === 'en'\n      ? { home: 'Home', hub: 'Hub', pray: 'Prayer', gift: 'Give', staff: 'Staff' }\n      : (activeLang === 'sid'\n        ? { home: 'Minu', hub: 'Egensiisa', pray: 'Huucatto', gift: 'Aatto', staff: 'Massaago' }\n        : { home: '\u1218\u1290\u123b', hub: '\u121b\u1235\u1273\u12c8\u1242\u12eb', pray: '\u1338\u120e\u1275', gift: '\u1235\u1326\u1273', staff: '\u1218\u122a\u12ce\u127d' });\n    var q = '?lang=' + activeLang;\n    var nav = document.createElement('nav');\n    nav.className = 'yaye-mobile-nav no-print';\n    nav.innerHTML =\n      '<a href=\"/' + q + '\" class=\"' + (p === '/' ? 'active' : '') + '\">\ud83c\udfe0<span>' + Lbl.home + '</span></a>' +\n      '<a href=\"/public-hub' + q + '\" class=\"' + (p.startsWith('/public-hub') ? 'active' : '') + '\">\ud83d\udce2<span>' + Lbl.hub + '</span></a>' +\n      '<a href=\"/prayer-wall' + q + '\" class=\"' + (p.startsWith('/prayer-wall') ? 'active' : '') + '\">\ud83d\ude4f<span>' + Lbl.pray + '</span></a>' +\n      '<a href=\"/special-gifts' + q + '\" class=\"' + (p.startsWith('/special-gifts') ? 'active' : '') + '\">\ud83c\udf81<span>' + Lbl.gift + '</span></a>' +\n      '<a href=\"/login' + q + '\" class=\"' + (p.startsWith('/login') ? 'active' : '') + '\">\ud83d\udd10<span>' + Lbl.staff + '</span></a>';\n    document.body.appendChild(nav);\n  }\n\n  function initAll() {\n    runCounters();\n    startCountdown();\n    injectMobileNav();\n    var params = new URLSearchParams(window.location.search);\n    if (params.get('saved') || params.get('ok')) {\n      window.showYayeToast(activeLang === 'en' ? '\u2705 Saved successfully!' : (activeLang === 'sid' ? '\u2705 Garunni maareessamino!' : '\u2705 \u1218\u1228\u1303\u12ce \u1260\u1270\u1233\u12ab \u1201\u1294\u1273 \u1270\u1218\u12dd\u130d\u1267\u120d!'));\n    }\n  }\n\n  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', initAll);\n  else initAll();\n})();\n";
const MANIFEST_JSON = "{\n  \"name\": \"Ethiopia Misgana Evangelical Church - Yaye Local Church Portal\",\n  \"short_name\": \"Yaye Church\",\n  \"start_url\": \"/\",\n  \"display\": \"standalone\",\n  \"background_color\": \"#0d2149\",\n  \"theme_color\": \"#1d4ed8\",\n  \"icons\": [{ \"src\": \"/logo.png\", \"sizes\": \"192x192\", \"type\": \"image/png\" }]\n}";
const SW_JS = "const CACHE_NAME = 'yaye-church-v35-10-luxury-themes';\nself.addEventListener('install', () => { self.skipWaiting(); });\nself.addEventListener('activate', (e) => {\n  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))));\n  self.clients.claim();\n});\nself.addEventListener('fetch', (e) => {\n  if (e.request.method !== 'GET') return;\n  e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));\n});\n";

function detectPortalKey(urlPath) {
  const p = String(urlPath || '/').toLowerCase();
  if (p === '/' || p === '') return 'home';
  if (p.startsWith('/chairperson')) return 'chairperson';
  if (p.startsWith('/secretary')) return 'secretary';
  if (p.startsWith('/treasurer') || p.startsWith('/finance')) return 'treasurer';
  if (p.startsWith('/auditor')) return 'auditor';
  if (p.startsWith('/deacon') || p.startsWith('/qr-checkin')) return 'deacon';
  if (p.startsWith('/special-gifts') || p.startsWith('/fundraising') || p.startsWith('/pledges') || p.startsWith('/my-giving')) return 'gifts';
  if (p.startsWith('/suggestions') || p.startsWith('/polls') || p.startsWith('/testimonies')) return 'suggestions';
  if (p.startsWith('/elders') || p.startsWith('/prayer-wall') || p.startsWith('/fasting-guide') || p.startsWith('/baptism-class') || p.startsWith('/cell-groups')) return 'elders';
  if (p.startsWith('/membership-form') || p.startsWith('/families') || p.startsWith('/sunday-school') || p.startsWith('/volunteers') || p.startsWith('/transfer-letter') || p.startsWith('/member-card') || p.startsWith('/verify-member')) return 'membership';
  if (p.startsWith('/public-hub') || p.startsWith('/sermons') || p.startsWith('/hymns') || p.startsWith('/bible-plan') || p.startsWith('/calendar') || p.startsWith('/gallery') || p.startsWith('/analytics') || p.startsWith('/weekly-roster')) return 'hub';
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
    res.status(200).json({ status: 'ok', service: 'yaye-church-portal', themes: 11, ethDate: now.dateEn, version: '10-unique-luxury-themes', timestamp: new Date().toISOString() });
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

  // Digital Member ID Card (Membership Botanical Theme)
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
<body style="padding:20px;text-align:center;">
  <div style="max-width:680px;margin:0 auto;">${renderLangSwitcherBar(req, lang)}</div>
  <div class="yaye-id-card">
    <div style="background:linear-gradient(135deg,#14532d,#0d9488);color:#fff;padding:14px;border-bottom:3px solid #d4af37;">
      <img src="/logo.png" alt="Logo" style="width:48px;height:48px;border-radius:50%;border:2px solid #d4af37;background:#fff;object-fit:cover;" onerror="this.style.display='none'" />
      <div style="font-weight:800;font-size:0.95rem;margin-top:4px;">${L(lang, 'የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን', 'Ethiopia Misgana Evangelical Church', 'Itiyophiyu Galatu Wongelawite Beetete Kiristaane')}</div>
      <div style="font-size:0.78rem;color:#fef08a;">${L(lang, 'ያዬ አጥቢያ — የአባልነት መታወቂያ ካርድ', 'Yaye Local Church — Member ID Card', 'Yaye Axxibiya — Miilimmate Tawaqiyo Kaarde')}</div>
    </div>
    <div style="padding:18px;">
      ${m.photo_file ? `<img src="/files/${encodeURIComponent(m.photo_file)}" style="width:86px;height:86px;border-radius:50%;object-fit:cover;border:3px solid #15803d;" />` : ''}
      <h3 style="margin:10px 0 4px;color:#0b192c;">${String(m.full_name).replace(/</g, '&lt;')}</h3>
      <span class="yaye-pill yaye-pill-green">ID: ${String(m.member_code).replace(/</g, '&lt;')}</span>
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

  // Certificate Generator (Royal Gold Theme)
  app.get('/certificate', (req, res) => {
    const lang = getActiveLang(req);
    const nowEth = getEthiopianNow();
    const name = String(req.query.name || L(lang, 'የተከበሩ አገልጋይ / አባል', 'Honored Member / Servant', 'Ayirrissino Soqqamaanchu')).replace(/</g, '&lt;');
    const type = String(req.query.type || L(lang, 'የአገልግሎት ምስጋና የምስክር ወረቀት', 'Certificate of Ministry Appreciation', 'Soqqanshote Galatu Sartifikeete')).replace(/</g, '&lt;');
    const date = String(req.query.date || L(lang, nowEth.ethDateShort, nowEth.ethDateEnShort, nowEth.ethDateSidShort)).replace(/</g, '&lt;');

    res.send(`<!DOCTYPE html>
<html lang="${lang}">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>Certificate — ${name}</title></head>
<body style="padding:18px;">
  <div style="max-width:780px;margin:0 auto;">${renderLangSwitcherBar(req, lang)}</div>
  <form method="GET" action="/certificate" class="no-print" style="max-width:780px;margin:0 auto 16px;display:flex;gap:8px;flex-wrap:wrap;">
    <input type="hidden" name="lang" value="${lang}" />
    <input name="name" placeholder="${L(lang, 'ሙሉ ስም...', 'Full Name...', 'Wo\'ma Su\'ma...')}" value="${name}" style="flex:1;padding:9px;" />
    <select name="type" style="padding:9px;">
      <option value="${L(lang,'የአገልግሎት ምስጋና የምስክር ወረቀት','Certificate of Ministry Appreciation','Soqqanshote Galatu Sartifikeete')}">${L(lang,'የአገልግሎት ምስጋና','Ministry Appreciation','Soqqanshote Galata')}</option>
      <option value="${L(lang,'የቅዱስ ጥምቀት የምስክር ወረቀት','Certificate of Holy Baptism','Qullaawu Cuu\'mate Sartifikeete')}">${L(lang,'የጥምቀት ሰርተፊኬት','Baptism Certificate','Cuu\'mate Sartifikeete')}</option>
      <option value="${L(lang,'የቅዱስ ጋብቻ የምስክር ወረቀት','Certificate of Holy Marriage','Qullaawu Adhamate Sartifikeete')}">${L(lang,'የጋብቻ ሰርተፊኬት','Marriage Certificate','Adhamate Sartifikeete')}</option>
    </select>
    <input name="date" value="${date}" style="padding:9px;" />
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
