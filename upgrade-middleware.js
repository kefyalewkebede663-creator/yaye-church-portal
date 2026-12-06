/**
 * Yaye Local Church Portal — Complete 20-Feature Upgrade Module
 * Includes:
 *  - /health (UptimeRobot)
 *  - Features #1-#13: Glassmorphism Hero, SVG Wave, Dark Mode, Ticker, Stats, Dividers, Mobile Nav, Toasts
 *  - Feature #14: Digital Member ID Card with QR Verification (/member-card/:code)
 *  - Feature #15: Auto-Certificate Generator (/certificate/generate & /certificate/preview)
 *  - Feature #16: Live Event Countdown Timer
 *  - Feature #17: Interactive Prayer Wall (/prayer-wall & POST /api/pray/:id)
 *  - Feature #18: Visual Finance Charts API (/api/finance-summary)
 *  - Feature #19: Instant Telegram Bot Alerts (sendTelegramAlert)
 *  - Feature #20: One-Click Excel/CSV Export (/export/members.csv & /export/finance.csv)
 */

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
  } catch (err) {
    console.warn('[Telegram Alert skipped]', err.message);
    return false;
  }
}

function attachUpgradeRoutes(app, ctx = {}) {
  const { q, qOne } = ctx;

  // UptimeRobot Health Check
  app.get('/health', (req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'yaye-church-portal',
      features: 20,
      timestamp: new Date().toISOString()
    });
  });

  // Security Headers
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Feature #17: Interactive Prayer Wall Page + Pray Counter API
  app.get('/prayer-wall', async (req, res) => {
    let items = [];
    if (q) {
      try {
        await q('ALTER TABLE elders_requests ADD COLUMN IF NOT EXISTS prayed_count INT DEFAULT 1');
        items = await q('SELECT id, requester_name, request_type, details, COALESCE(prayed_count, 1) AS prayed_count, created_at FROM elders_requests ORDER BY id DESC LIMIT 30');
      } catch (_) {}
    }

    const cards = items.length
      ? items.map(r => `
          <div class="yaye-glass-card" style="padding:18px;margin-bottom:14px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <strong>🙏 ${String(r.requester_name || 'አባል').replace(/</g, '&lt;')}</strong>
              <span class="yaye-pill yaye-pill-blue">${String(r.request_type || 'የጸሎት ጥያቄ').replace(/</g, '&lt;')}</span>
            </div>
            <p style="margin:10px 0 14px;line-height:1.6;">${String(r.details || '').replace(/</g, '&lt;')}</p>
            <button type="button" onclick="prayForRequest(${r.id}, this)" style="background:#1e3a8a;color:#fff;border:none;border-radius:999px;padding:8px 16px;font-weight:700;cursor:pointer;">
              🙏 አብሬ ጸልያለሁ (${r.prayed_count || 1})
            </button>
          </div>
        `).join('')
      : '<div class="yaye-glass-card" style="padding:20px;text-align:center;">እስካሁን የጸሎት ጥያቄ የለም። <a href="/elders-request">አዲስ የጸሎት ጥያቄ ያስገቡ</a></div>';

    res.send(`<!DOCTYPE html>
<html lang="am">
<head>
  <meta charset="UTF-8" />
  <title>የጸሎት ግድግዳ — Yaye Local Church</title>
  ${getPwaHeadTags()}
</head>
<body style="max-width:860px;margin:0 auto;padding:16px;">
  ${renderPublicHeroBanner()}
  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
    <h2 style="margin:0;">🙏 የምዕመናን የጸሎት ግድግዳ (Interactive Prayer Wall)</h2>
    <a href="/elders-request" class="yaye-pill yaye-pill-gold" style="text-decoration:none;">+ የጸሎት ጥያቄ ላክ</a>
  </div>
  ${cards}
  <div style="margin-top:20px;"><a href="/">&larr; ወደ ዋናው ገጽ ተመለስ</a></div>
</body>
</html>`);
  });

  app.post('/api/pray/:id', async (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (!id || !qOne) return res.json({ prayed_count: 1 });
    try {
      await q('ALTER TABLE elders_requests ADD COLUMN IF NOT EXISTS prayed_count INT DEFAULT 1');
      const row = await qOne(
        'UPDATE elders_requests SET prayed_count = COALESCE(prayed_count, 1) + 1 WHERE id = $1 RETURNING prayed_count',
        [id]
      );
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
      try {
        member = await qOne('SELECT * FROM members WHERE member_code = $1', [code]);
      } catch (_) {}
    }
    const m = member || {
      member_code: code || 'YAYE-2026-001',
      full_name: 'የቤተክርስቲያን አባል (Sample Member)',
      ministry: 'መዘምራን / Choir',
      cell_group: 'ቀጠና 1',
      phone: '+251-9XX-XXXXXX',
      photo_file: ''
    };
    const host = `${req.protocol}://${req.get('host')}`;
    const verifyUrl = `${host}/verify-member/${encodeURIComponent(m.member_code)}`;

    res.send(`<!DOCTYPE html>
<html lang="am">
<head>
  <meta charset="UTF-8" />
  <title>Digital Member ID — ${m.member_code}</title>
  ${getPwaHeadTags()}
</head>
<body style="padding:20px;text-align:center;">
  <div class="yaye-id-card">
    <div style="background:linear-gradient(135deg,#0b192c,#1e3a8a);color:#fff;padding:14px;border-bottom:3px solid #d4af37;">
      <img src="/logo.png" alt="Logo" style="width:46px;height:46px;border-radius:50%;border:2px solid #d4af37;background:#fff;" onerror="this.style.display='none'" />
      <div style="font-weight:800;font-size:0.95rem;margin-top:4px;">የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን</div>
      <div style="font-size:0.78rem;color:#fef08a;">ያዬ አጥቢያ — የአባልነት መታወቂያ ካርድ</div>
    </div>
    <div style="padding:18px;">
      ${m.photo_file ? `<img src="/files/${encodeURIComponent(m.photo_file)}" style="width:88px;height:88px;border-radius:50%;object-fit:cover;border:3px solid #1e3a8a;" />` : ''}
      <h3 style="margin:10px 0 4px;color:#0b192c;">${String(m.full_name).replace(/</g, '&lt;')}</h3>
      <span class="yaye-pill yaye-pill-blue">ID: ${String(m.member_code).replace(/</g, '&lt;')}</span>
      <p style="margin:10px 0 4px;font-size:0.88rem;"><strong>አገልግሎት:</strong> ${String(m.ministry || '-').replace(/</g, '&lt;')}</p>
      <p style="margin:0 0 12px;font-size:0.88rem;"><strong>ህብረት:</strong> ${String(m.cell_group || '-').replace(/</g, '&lt;')}</p>
      <img src="/qr.png?d=${encodeURIComponent(verifyUrl)}" alt="QR" style="width:110px;height:110px;border:1px solid #cbd5e1;padding:4px;border-radius:8px;background:#fff;" />
      <div style="font-size:0.72rem;color:#475569;margin-top:4px;">ትክክለኛነቱን ለማረጋገጥ QR ኮዱን ስካን ያድርጉ</div>
    </div>
  </div>
  <div class="no-print" style="margin-top:16px;">
    <button onclick="window.print()" style="background:#15803d;color:#fff;border:none;padding:10px 22px;border-radius:999px;font-weight:700;cursor:pointer;">🖨️ መታወቂያውን አትም (Print / Save PDF)</button>
    <div style="margin-top:12px;"><a href="/">&larr; ወደ መነሻ</a></div>
  </div>
</body>
</html>`);
  });

  // Feature #15: Auto-Certificate Generator (Baptism / Marriage / Ministry Appreciation)
  app.get('/certificate', (req, res) => {
    const name = String(req.query.name || 'የተከበሩ አገልጋይ / አባል').replace(/</g, '&lt;');
    const type = String(req.query.type || 'የአገልግሎት ምስጋና የምስክር ወረቀት').replace(/</g, '&lt;');
    const date = String(req.query.date || new Date().toISOString().slice(0, 10)).replace(/</g, '&lt;');

    res.send(`<!DOCTYPE html>
<html lang="am">
<head>
  <meta charset="UTF-8" />
  <title>Certificate — ${name}</title>
  ${getPwaHeadTags()}
</head>
<body style="padding:18px;">
  <form method="GET" action="/certificate" class="no-print" style="max-width:780px;margin:0 auto 16px;display:flex;gap:8px;flex-wrap:wrap;">
    <input name="name" placeholder="ሙሉ ስም ያስገቡ..." value="${name}" style="flex:1;padding:8px 12px;border-radius:8px;border:1px solid #cbd5e1;" />
    <select name="type" style="padding:8px 12px;border-radius:8px;border:1px solid #cbd5e1;">
      <option value="የአገልግሎት ምስጋና የምስክር ወረቀት">የአገልግሎት ምስጋና</option>
      <option value="የቅዱስ ጥምቀት የምስክር ወረቀት">የጥምቀት ሰርተፊኬት</option>
      <option value="የቅዱስ ጋብቻ የምስክር ወረቀት">የጋብቻ ሰርተፊኬት</option>
    </select>
    <input type="date" name="date" value="${date}" style="padding:8px 12px;border-radius:8px;border:1px solid #cbd5e1;" />
    <button type="submit" style="background:#1e3a8a;color:#fff;border:none;padding:8px 18px;border-radius:8px;font-weight:700;">አዘጋጅ</button>
    <button type="button" onclick="window.print()" style="background:#15803d;color:#fff;border:none;padding:8px 18px;border-radius:8px;font-weight:700;">🖨️ Print / PDF</button>
  </form>

  <div class="yaye-cert-frame">
    <img src="/logo.png" alt="Church Logo" style="width:78px;height:78px;border-radius:50%;border:3px solid #d4af37;" onerror="this.style.display='none'" />
    <h2 style="margin:10px 0 4px;color:#0b192c;">የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን — ያዬ አጥቢያ</h2>
    <p style="margin:0;color:#b45309;font-weight:700;">ETHIOPIA MISGANA EVANGELICAL CHURCH — YAYE LOCAL CHURCH</p>
    <div class="yaye-cross-divider"><span class="yaye-cross-icon">✝</span></div>
    <h1 style="color:#1e3a8a;font-size:1.7rem;margin:8px 0;">${type}</h1>
    <p style="font-size:1.05rem;margin:14px 0 6px;">ይህ የምስክር ወረቀት ለተከበሩ</p>
    <div style="font-size:1.85rem;font-weight:800;color:#0b192c;border-bottom:2px solid #d4af37;display:inline-block;padding:4px 28px;margin:6px 0 14px;">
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
</body>
</html>`);
  });

  // Feature #18: Visual Finance Summary API (for Chart.js on Treasurer/Auditor/Chairperson)
  app.get('/api/finance-summary', async (req, res) => {
    if (!q) return res.json({ income: 0, expense: 0, balance: 0 });
    try {
      const rows = await q(`
        SELECT tx_type, COALESCE(SUM(amount), 0) AS total
        FROM finance_records
        GROUP BY tx_type
      `);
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

  // Feature #20: One-Click Excel-Compatible CSV Exports (Members & Finance)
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

// PWA & Premium Theme <head> Tags
function getPwaHeadTags() {
  return `
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0" />
    <meta name="theme-color" content="#0b192c" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <link rel="manifest" href="/manifest.json" />
    <link rel="icon" type="image/png" href="/favicon.png" />
    <link rel="apple-touch-icon" href="/logo.png" />
    <link rel="stylesheet" href="/premium-design.css" />
    <script defer src="/premium-app.js"></script>
  `;
}

// Premium Hero Banner with SVG Wave, Gold Ring Crest, Live Ticker, Countdown, Dark Mode & PWA Install
function renderPublicHeroBanner(options = {}) {
  const verse = options.verse || '«እግዚአብሔር እረኛዬ ነው፥ የሚያሳጣኝም የለም።» — መዝሙር 23:1';
  const ticker = options.ticker || 'እንኳን ወደ ያዬ አጥቢያ ቤተክርስቲያን ዲጂታል ፖርታል በደህና መጡ! እሁድ ጠዋት 3:00 ዋና አምልኮ • ረቡዕ ማታ 11:00 የጸሎት ፕሮግራም • ቅዳሜ ከሰዓት 8:00 የወጣቶች ህብረት';
  const stats = options.stats || null;

  const statsHtml = stats ? `
    <div class="yaye-stats-row">
      <div class="yaye-stat-card"><div class="yaye-stat-val" data-count="${stats.members || 0}">0</div><div class="yaye-stat-lbl">ጠቅላላ አባላት</div></div>
      <div class="yaye-stat-card"><div class="yaye-stat-val" data-count="${stats.prayers || 0}">0</div><div class="yaye-stat-lbl">የጸሎት ጥያቄዎች</div></div>
      <div class="yaye-stat-card"><div class="yaye-stat-val" data-count="${stats.announcements || 0}">0</div><div class="yaye-stat-lbl">ማስታወቂያዎች</div></div>
    </div>
  ` : '';

  return `
    <div class="yaye-ticker-bar no-print">
      <span class="yaye-ticker-badge">📢 መልዕክት</span>
      <div class="yaye-ticker-track"><span class="yaye-ticker-text">${ticker}</span></div>
    </div>

    <section class="yaye-hero-wrap">
      <div class="yaye-hero-top">
        <div class="yaye-hero-brand">
          <div class="yaye-crest-ring">
            <img src="/logo.png" alt="Yaye Church Logo" onerror="this.style.display='none'" />
          </div>
          <div>
            <h1 class="yaye-hero-title">የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን — ያዬ አጥቢያ</h1>
            <p class="yaye-hero-sub">Ethiopia Misgana Evangelical Church • Yaye Local Church Portal</p>
          </div>
        </div>

        <div class="yaye-hero-actions no-print">
          <button type="button" class="yaye-glass-btn" onclick="toggleYayeTheme()">🌓 ገጽታ ቀይር</button>
          <a href="/prayer-wall" class="yaye-glass-btn">🙏 የጸሎት ግድግዳ</a>
          <a href="/certificate" class="yaye-glass-btn">📜 ሰርተፊኬት</a>
          <button id="yaye-pwa-install-btn" type="button" class="yaye-glass-btn yaye-gold-btn" style="display:none;">📲 አፕ ጫን</button>
        </div>
      </div>

      <div class="yaye-verse-glass">
        <div class="yaye-verse-tag">✝️ የዕለቱ የመጽሐፍ ቅዱስ ጥቅስ / Verse of the Day</div>
        <div style="font-size:1.02rem;line-height:1.55;">${verse}</div>
      </div>

      <div id="yaye-countdown" class="yaye-countdown-bar no-print">
        <div style="font-weight:700;font-size:0.9rem;">⏳ እስከ መጪው የእሁድ ጠዋት አምልኮ የቀረው ጊዜ፦</div>
        <div class="yaye-countdown-boxes">
          <div class="yaye-cd-unit"><span class="yaye-cd-num" id="cd-days">00</span><span class="yaye-cd-lbl">ቀን</span></div>
          <div class="yaye-cd-unit"><span class="yaye-cd-num" id="cd-hours">00</span><span class="yaye-cd-lbl">ሰዓት</span></div>
          <div class="yaye-cd-unit"><span class="yaye-cd-num" id="cd-mins">00</span><span class="yaye-cd-lbl">ደቂቃ</span></div>
          <div class="yaye-cd-unit"><span class="yaye-cd-num" id="cd-secs">00</span><span class="yaye-cd-lbl">ሰከንድ</span></div>
        </div>
      </div>

      <svg class="yaye-hero-wave" viewBox="0 0 1440 80" preserveAspectRatio="none">
        <path d="M0,40 C360,90 1080,-10 1440,40 L1440,80 L0,80 Z"></path>
      </svg>
    </section>

    ${statsHtml}
    <div class="yaye-cross-divider"><span class="yaye-cross-icon">✝</span></div>
  `;
}

module.exports = {
  attachUpgradeRoutes,
  getPwaHeadTags,
  renderPublicHeroBanner,
  sendTelegramAlert
};
