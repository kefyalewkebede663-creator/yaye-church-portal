# Yaye Local Church Portal — Upgrade Pack (Part 1 & Part 2)

ይህ ZIP ፋይል ድረ-ገጽህን ሳያበላሽ (ያለውን NeonDB ዳታቤዝ ሳይነካ) **ክፍል 1 (ደህንነትና UptimeRobot)** እና **ክፍል 2 (PWA ሞባይል አፕ፣ ዘመናዊ ዲዛይን፣ Hero Banner እና Print-Ready ሪፖርት)** የሚጨምሩ ፋይሎችን ይዟል።

## 1. ፋይሎቹን ወደ GitHub መጫን
1. **`upgrade-middleware.js`** ን በዋናው (`root`) ፎልደር ውስጥ ከ`server.js` ጎን ጫን።
2. **`public/`** ፎልደር ውስጥ ያሉትን 4 ፋይሎች (`manifest.json`, `sw.js`, `pwa-install.js`, `enhanced-theme.css`) ወደ GitHub-ህ `public/` ፎልደር ውስጥ ጫን።

## 2. `server.js` ላይ 2 መስመር መጨመር
`server.js` ውስጥ `const app = express();` ከሚለው መስመር በታች ይህን ጨምር፦
```js
const { attachUpgradeRoutes } = require('./upgrade-middleware');
attachUpgradeRoutes(app);
```

## 3. `ui-theme.js` ላይ PWA እና ዘመናዊ CSS ማገናኘት
`ui-theme.js` ውስጥ `<head>` ክፍል ላይ ይህን ጨምር፦
```js
const { getPwaHeadTags } = require('./upgrade-middleware');
// ከዚያ በ<head>...</head> ውስጥ ${getPwaHeadTags()} ብለህ አስገባው
```

## 4. `/public-hub` ላይ Hero Banner እና የሳምንቱን ጥቅስ ማሳየት
`public-portal.js` ውስጥ፦
```js
const { renderPublicHeroBanner } = require('./upgrade-middleware');
// ከዚያ በገጹ መጀመሪያ ላይ ${renderPublicHeroBanner()} ጨምር
```

## 5. ሰርቨሩ እንዳይተኛ (UptimeRobot — ነፃ)
1. [https://uptimerobot.com](https://uptimerobot.com) ላይ ነፃ አካውንት ክፈት።
2. **Add New Monitor** → **HTTP(s)** ምረጥ።
3. **URL:** `https://YOUR-APP-NAME.onrender.com/health` አስገባ።
4. **Monitoring Interval:** `10 minutes` አድርገህ **Create Monitor** በል።
