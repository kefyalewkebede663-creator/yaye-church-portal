# Yaye Local Church Portal — Complete 20-Feature Upgrade Guide

ይህ ZIP ፋይል 20ውንም ዘመናዊ ዲዛይኖች፣ ቅርጾች፣ አኒሜሽኖች እና ስማርት የቤተክርስቲያን አገልግሎቶች በአንድ ላይ አካቷል።

## የተካተቱት 20 ባህሪያት
1. **Glassmorphism Cards** (`premium-design.css`)
2. **Curved SVG Wave Hero Banner** (`renderPublicHeroBanner`)
3. **3D Hover Lift & Gold Glow** (`premium-design.css`)
4. **Circular Gold Ring Crest Frame** (`yaye-crest-ring`)
5. **Subtle Cross & Geometric Dividers** (`yaye-cross-divider`)
6. **Dark / Light Mode Toggle** (`🌓 ገጽታ ቀይር` ቁልፍ)
7. **Pill-Shaped Status Badges** (`yaye-pill`)
8. **Noto Sans Ethiopic Typography** (የአማርኛ ፊደላት በጥራት እንዲታዩ)
9. **Live Announcement Ticker Marquee** (`yaye-ticker-bar`)
10. **Animated Stat Counters** (`data-count`)
11. **Skeleton Loading Shimmer** (`yaye-skeleton`)
12. **Floating Mobile Bottom Navigation Bar** (`yaye-mobile-nav`)
13. **Toast Notifications** (`showYayeToast()`)
14. **Digital Member ID Card with QR Verification** (`/member-card/:code`)
15. **Auto-Certificate Generator (Baptism / Marriage / Ministry)** (`/certificate`)
16. **Live Sunday Worship Countdown Timer** (`#yaye-countdown`)
17. **Interactive Prayer Wall ("🙏 አብሬ ጸልያለሁ")** (`/prayer-wall`)
18. **Visual Finance Summary API** (`/api/finance-summary`)
19. **Instant Telegram Bot Alerts** (`sendTelegramAlert()` — Render Environment Variables ላይ `TELEGRAM_BOT_TOKEN` እና `TELEGRAM_ADMIN_CHAT_ID` ሲገቡ ይሠራል)
20. **One-Click Excel/CSV Exports** (`/export/members.csv` እና `/export/finance.csv`)

## ወደ GitHub መጫን
1. `upgrade-middleware.js` ን በዋናው (`root`) ፎልደር ላይ ተካ።
2. `public/` ፎልደር ውስጥ ያሉትን 4 ፋይሎች (`manifest.json`, `sw.js`, `premium-design.css`, `premium-app.js`) ወደ GitHub `public/` ፎልደር ጫን።
3. `server.js` ላይ `attachUpgradeRoutes(app, ctx);` እንዲሆን አድርግ (`ctx` ን አብረህ ስጠው፤ ዳታቤዙን ለPrayer Wall፣ ID Card እና Excel Export እንዲጠቀም)።
4. `ui-theme.js` `<head>` ውስጥ `${getPwaHeadTags()}` መኖሩን አረጋግጥ።
