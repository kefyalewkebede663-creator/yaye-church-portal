/**
 * Yaye Local Church Portal - Upgrade Module (Part 1 & Part 2)
 * Drop-in module for:
 *  1. UptimeRobot /health endpoint (keeps Render Free Tier awake)
 *  2. Security headers & default-password reminder helper
 *  3. Public Hub Hero Banner & Weekly Bible Verse HTML generator
 *  4. PWA <head> tags helper
 */

function attachUpgradeRoutes(app) {
  // 1. Lightweight Health Check for UptimeRobot (ping every 10 minutes)
  app.get('/health', (req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'yaye-church-portal',
      timestamp: new Date().toISOString()
    });
  });

  // 2. Basic Security Headers
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
}

// 3. PWA & Enhanced Theme <head> tags (inject inside <head> in ui-theme.js)
function getPwaHeadTags() {
  return `
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0" />
    <meta name="theme-color" content="#1e3a8a" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <link rel="manifest" href="/manifest.json" />
    <link rel="icon" type="image/png" href="/favicon.png" />
    <link rel="apple-touch-icon" href="/logo.png" />
    <link rel="stylesheet" href="/enhanced-theme.css" />
    <script defer src="/pwa-install.js"></script>
  `;
}

// 4. Public Hub Hero Banner + Weekly Verse + Service Times
function renderPublicHeroBanner(options = {}) {
  const verse = options.verse || '«እግዚአብሔር እረኛዬ ነው፥ የሚያሳጣኝም የለም።» — መዝሙር 23:1';
  const churchNameEn = options.churchNameEn || 'Ethiopia Misgana Evangelical Church — Yaye Local Church';
  const churchNameAm = options.churchNameAm || 'የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን — ያዬ አጥቢያ';

  return `
    <section class="yaye-hero-banner">
      <div class="yaye-hero-header">
        <img src="/logo.png" alt="Yaye Church Logo" class="yaye-hero-logo" onerror="this.style.display='none'" />
        <div>
          <h1 class="yaye-hero-title">${churchNameAm}</h1>
          <p class="yaye-hero-subtitle">${churchNameEn}</p>
        </div>
      </div>

      <div class="yaye-verse-card">
        <div class="yaye-verse-label">የሳምንቱ የመጽሐፍ ቅዱስ ጥቅስ / Weekly Bible Verse</div>
        <p class="yaye-verse-text">${verse}</p>
      </div>

      <div class="yaye-service-times">
        <span class="yaye-service-pill">እሁድ ጠዋት: 3:00 – 6:00 (ዋና አምልኮ)</span>
        <span class="yaye-service-pill">ረቡዕ ማታ: 11:00 – 1:00 (የጸሎት ፕሮግራም)</span>
        <span class="yaye-service-pill">ቅዳሜ ከሰዓት: 8:00 – 11:00 (ወጣቶችና መዘምራን)</span>
      </div>

      <button id="yaye-pwa-install-btn" type="button">
        📲 እንደ ሞባይል አፕ ጫን (Install App)
      </button>
    </section>
  `;
}

// 5. Chairperson Security Reminder Banner (for default passwords)
function renderPasswordReminderBanner() {
  return `
    <div class="yaye-security-alert no-print">
      <span><strong>⚠️ የደህንነት ማሳሰቢያ:</strong> የሁሉንም መሪዎች ነባሪ (Default) ፓስወርድ ካልቀየሩ አሁኑኑ ይቀይሩ።</span>
      <button type="button" onclick="this.parentElement.style.display='none'" style="background:#dc2626;color:#fff;border:none;border-radius:6px;padding:4px 10px;cursor:pointer;">ዝጋ</button>
    </div>
  `;
}

module.exports = {
  attachUpgradeRoutes,
  getPwaHeadTags,
  renderPublicHeroBanner,
  renderPasswordReminderBanner
};
