/**
 * enterprise-20-features.js — 20 Essential Next-Gen Features for Yaye Local Church Portal
 * Fully Trilingual (AM / EN / SID) + Ethiopian Calendar (E.C.) & EAT Time + Zero-Crash PostgreSQL Persistence
 *
 * Included 20 Features:
 *  #1  /my-portal                   — Member Self-Service Portal
 *  #2  /live                        — Live Worship Stream Stage + Auto Global 🔴 LIVE NOW Banner
 *  #3  /verse-poster                — Shareable Bible Verse Poster Studio (PNG Download + Share)
 *  #4  /greeting-card               — Birthday & Holiday Greeting Card Maker (PNG Download)
 *  #5  /pastor-qa                   — Ask the Pastor / Bible Q&A Corner
 *  #6  /treasurer/payroll           — Staff Payroll & Printable Ethiopian-Dated Payslip (+ Auto Ledger Post)
 *  #7  /treasurer/annual-report     — 12-Month Annual Financial Statement PDF (General Assembly Ready)
 *  #8  /secretary/documents         — Official Church Document Archive Vault (DB-backed)
 *  #9  /chairperson/plans           — Annual Plan & Task Kanban Board (Planned -> In Progress -> Completed)
 *  #10 /secretary/id-cards/bulk-print — Bulk A4 PVC ID Card Print Sheet (4-Up / 6-Up Front & Back)
 *  #11 /elders/weddings             — Pre-Marital Counseling & Wedding Registry (+ Marriage Cert Link)
 *  #12 /elders/converts             — Evangelism & New Converts Follow-Up Tracker
 *  #13 /secretary/choir             — Choir Management, Song Schedule & Choir Robe Inventory
 *  #14 /library                     — Digital E-Books & Bible Study Modules Library
 *  #15 /elders/care                 — Sickness, Birth & Bereavement Care Coordinator
 *  #16 /admin/search                — Global Smart Search across ALL Church Tables
 *  #17 /chairperson/security        — Login Security Audit & Failed-Attempt Telegram Intrusion Alerts
 *  #18 /chairperson/restore         — One-Click JSON Backup Restore
 *  #19 /secretary/templates         — Smart 3-Language Broadcast Templates (Copy + Telegram Send)
 *  #20 Contact, Call & Google Map Card (Editable via /chairperson/contact-settings, rendered on Home & Hub)
 */
const xss = require('xss');
const { esc, money, renderLayout } = require('./ui-theme');
const { getActiveLang, L, getEthiopianNow, formatRecordEthDateTime, renderLangSwitcherBar } = require('./trilingual-ethiopian');

let sendTelegramAlert = async () => false;
let sendTelegramChannelBroadcast = async () => false;
try {
  const upg = require('./upgrade-middleware');
  if (typeof upg.sendTelegramAlert === 'function') sendTelegramAlert = upg.sendTelegramAlert;
  if (typeof upg.sendTelegramChannelBroadcast === 'function') sendTelegramChannelBroadcast = upg.sendTelegramChannelBroadcast;
} catch (_) {}

module.exports = function mountEnterprise20Features(app, ctx) {
  const { q, qOne, ready, upload, saveFileToDb, logActivity, requireRole } = ctx;

  const isStaff = (req) => Boolean(req.session && req.session.user);
  const hasRole = (req, ...roles) => Boolean(req.session && req.session.user && roles.includes(req.session.user.role));

  // In-memory live caches for zero-latency injection
  let liveStreamCache = { is_live: false, title: '', stream_url: '', platform: 'YouTube' };
  let contactCache = {
    address_am: 'ያዬ አጥቢያ፣ ሲዳማ ክልል፣ ኢትዮጵያ',
    address_en: 'Yaye Local Church, Sidama Region, Ethiopia',
    address_sid: 'Yaye Axxibiya, Sidaamu Qoqqowo, Itiyophiya',
    phone: '+251 916 529 382',
    telegram_url: 'https://t.me/yayemisiganachurch',
    map_url: 'https://maps.google.com/?q=Yaye+Ethiopia',
    service_times_am: 'እሁድ ጠዋት 3:00–6:00 • ረቡዕ ማታ 11:00–1:00 • ቅዳሜ 8:00–11:00',
    service_times_en: 'Sun 9:00 AM – 12:00 PM • Wed 5:00 PM – 7:00 PM • Sat 2:00 PM – 5:00 PM'
  };
  const failedLoginMap = new Map();

  async function refreshEnterpriseCaches() {
    try {
      const ls = await qOne('SELECT * FROM live_stream_settings ORDER BY id DESC LIMIT 1');
      if (ls) liveStreamCache = { is_live: Boolean(ls.is_live), title: ls.title || '', stream_url: ls.stream_url || '', platform: ls.platform || 'YouTube' };
      const ct = await qOne('SELECT * FROM church_contact_settings ORDER BY id DESC LIMIT 1');
      if (ct) {
        contactCache = {
          address_am: ct.address_am || contactCache.address_am,
          address_en: ct.address_en || contactCache.address_en,
          address_sid: ct.address_sid || contactCache.address_sid,
          phone: ct.phone || contactCache.phone,
          telegram_url: (ct.telegram_url && ct.telegram_url !== 'https://t.me/') ? ct.telegram_url : contactCache.telegram_url,
          map_url: ct.map_url || contactCache.map_url,
          service_times_am: ct.service_times_am || contactCache.service_times_am,
          service_times_en: ct.service_times_en || contactCache.service_times_en
        };
      }
    } catch (_) {}
  }

  // Initialize all tables for the 20 new features
  const entReady = (async () => {
    await ready;
    await q(`CREATE TABLE IF NOT EXISTS live_stream_settings (id SERIAL PRIMARY KEY, is_live BOOLEAN DEFAULT FALSE, title TEXT, stream_url TEXT, platform TEXT DEFAULT 'YouTube', amen_count INT DEFAULT 1, updated_by TEXT, updated_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS pastor_qa (id SERIAL PRIMARY KEY, asker_name TEXT DEFAULT 'Anonymous', category TEXT DEFAULT 'Bible Study', question TEXT NOT NULL, answer TEXT, answered_by TEXT, is_published BOOLEAN DEFAULT FALSE, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS staff_payroll (id SERIAL PRIMARY KEY, staff_name TEXT NOT NULL, role_title TEXT, pay_month TEXT NOT NULL, base_salary NUMERIC(12,2) DEFAULT 0, allowance NUMERIC(12,2) DEFAULT 0, deduction NUMERIC(12,2) DEFAULT 0, net_pay NUMERIC(12,2) DEFAULT 0, payment_method TEXT DEFAULT 'Bank', reference_no TEXT, posted_to_ledger BOOLEAN DEFAULT FALSE, eth_date TEXT, eth_time TEXT, paid_by TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS church_documents (id SERIAL PRIMARY KEY, title TEXT NOT NULL, category TEXT DEFAULT 'Official Letter', ref_no TEXT, doc_file TEXT NOT NULL, notes TEXT, uploaded_by TEXT, eth_date TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS annual_plans (id SERIAL PRIMARY KEY, title TEXT NOT NULL, department TEXT, owner_name TEXT, target_date TEXT, progress INT DEFAULT 0, status TEXT DEFAULT 'Planned', details TEXT, created_by TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS wedding_registry (id SERIAL PRIMARY KEY, groom_name TEXT NOT NULL, bride_name TEXT NOT NULL, phone TEXT, sessions_done INT DEFAULT 1, wedding_date TEXT, officiant TEXT, status TEXT DEFAULT 'Counseling', notes TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS new_converts (id SERIAL PRIMARY KEY, full_name TEXT NOT NULL, phone TEXT, location TEXT, outreach_event TEXT, mentor_name TEXT, status TEXT DEFAULT 'New Convert', notes TEXT, eth_date TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS choir_records (id SERIAL PRIMARY KEY, record_type TEXT NOT NULL, choir_group TEXT NOT NULL, item_title TEXT NOT NULL, assigned_person TEXT, qty INT DEFAULT 1, schedule_date TEXT, status TEXT DEFAULT 'Active', notes TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS study_library (id SERIAL PRIMARY KEY, title TEXT NOT NULL, author TEXT, category TEXT DEFAULT 'Bible Study', language TEXT DEFAULT 'አማርኛ', file_name TEXT, external_url TEXT, description TEXT, downloads INT DEFAULT 0, uploaded_by TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS care_support (id SERIAL PRIMARY KEY, member_name TEXT NOT NULL, phone TEXT, care_type TEXT NOT NULL, details TEXT, visit_team TEXT, support_given TEXT, status TEXT DEFAULT 'Active', eth_date TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS login_security_logs (id SERIAL PRIMARY KEY, role TEXT, username TEXT, ip_address TEXT, success BOOLEAN DEFAULT FALSE, reason TEXT, eth_date TEXT, eth_time TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS church_contact_settings (id SERIAL PRIMARY KEY, address_am TEXT, address_en TEXT, address_sid TEXT, phone TEXT, telegram_url TEXT, map_url TEXT, service_times_am TEXT, service_times_en TEXT, updated_at TIMESTAMPTZ DEFAULT NOW());`);
    await refreshEnterpriseCaches();
  })().catch(err => console.error('[Enterprise-20 Init Error]', err));

  // Feature #17 Helper exported on ctx for POST /login in public-portal.js
  ctx.recordLoginAttempt = async (req, role, username, success, reason = '') => {
    try {
      await entReady;
      const eth = getEthiopianNow();
      const ip = String(req.headers['x-forwarded-for'] || req.ip || 'unknown').split(',')[0].trim().slice(0, 64);
      await q(
        'INSERT INTO login_security_logs (role, username, ip_address, success, reason, eth_date, eth_time) VALUES ($1,$2,$3,$4,$5,$6,$7)',
        [role, username, ip, Boolean(success), reason, eth.ethDateShort, eth.timeAm]
      );
      if (success) {
        failedLoginMap.delete(ip);
        sendTelegramAlert(`🔐 *የመሪ መግቢያ (Staff Login)*\nድርሻ: ${role}\nመለያ: ${username}\nቀን/ሰዓት: ${eth.ethDateShort} • ${eth.timeAm}\nIP: ${ip}`);
      } else {
        const count = (failedLoginMap.get(ip) || 0) + 1;
        failedLoginMap.set(ip, count);
        if (count >= 3) {
          sendTelegramAlert(`🚨 *የደህንነት ማስጠንቀቂያ (${count} የተሳሳቱ የመግቢያ ሙከራዎች!)*\nድርሻ: ${role}\nመለያ: ${username}\nIP: ${ip}\nቀን/ሰዓት: ${eth.ethDateShort} • ${eth.timeAm}`);
        }
      }
    } catch (_) {}
  };

  // Feature #20 Helper exported on ctx to render Contact, Call & Google Map Card on Home & Public Hub
  ctx.renderChurchContactCard = (lang) => {
    const c = contactCache;
    const addr = L(lang, c.address_am, c.address_en, c.address_sid);
    const times = L(lang, c.service_times_am, c.service_times_en, c.service_times_am);
    const telHref = 'tel:' + String(c.phone || '').replace(/[^+\d]/g, '');
    return `
      <section class="p-card no-print" style="margin-top:22px;background:rgba(11,25,44,0.92) !important;color:#fff !important;border:1.5px solid rgba(212,175,55,0.55) !important;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:14px;">
          <div style="flex:1;min-width:220px;">
            <h3 style="margin:0 0 6px;color:#fef08a;">📍 ${L(lang, 'ያግኙን — የያዬ አጥቢያ ቤተክርስቲያን አድራሻ', 'Visit & Contact Yaye Local Church', 'Yaye Axxibiya Beetete Kiristaane Afate')}</h3>
            <div style="font-size:0.88rem;line-height:1.65;color:#e2e8f0;">
              <div><strong>📍 ${L(lang, 'አድራሻ', 'Address', 'Darga')}:</strong> ${esc(addr)}</div>
              <div><strong>🕒 ${L(lang, 'የአምልኮ ሰዓታት', 'Service Times', 'Magansi\'rate Yanna')}:</strong> ${esc(times)}</div>
              <div><strong>📞 ${L(lang, 'ስልክ', 'Phone', 'Bilbila')}:</strong> ${esc(c.phone)}</div>
            </div>
          </div>
          <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;">
            <div style="display:flex;flex-direction:column;gap:8px;">
              <a href="${esc(c.telegram_url)}" target="_blank" rel="noopener" style="background:linear-gradient(135deg,#0284c7,#38bdf8);color:#fff;text-decoration:none;padding:9px 16px;border-radius:999px;font-weight:800;font-size:0.82rem;text-align:center;box-shadow:0 6px 16px rgba(2,132,199,0.4);">✈️ ${L(lang, 'ቴሌግራም ቻናል ተቀላቀል', 'Join Telegram Channel', 'Telegram Chaanele E\'a')} (@yayemisiganachurch)</a>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <a href="${telHref}" style="background:linear-gradient(135deg,#15803d,#10b981);color:#fff;text-decoration:none;padding:8px 15px;border-radius:999px;font-weight:800;font-size:0.8rem;">📞 ${L(lang, 'አሁን ደውል', 'Call Now', 'Xa Bilbili')}</a>
                <a href="${esc(c.map_url)}" target="_blank" rel="noopener" style="background:linear-gradient(135deg,#1d4ed8,#2563eb);color:#fff;text-decoration:none;padding:8px 15px;border-radius:999px;font-weight:800;font-size:0.8rem;">🗺️ ${L(lang, 'Google ካርታ', 'Google Maps', 'Google Kaarta')}</a>
              </div>
            </div>
            <a href="${esc(c.telegram_url)}" target="_blank" rel="noopener" style="background:#ffffff;padding:7px;border-radius:14px;text-align:center;text-decoration:none;border:2px solid #38bdf8;box-shadow:0 8px 18px rgba(0,0,0,0.28);flex-shrink:0;">
              <img src="/qr.png?d=${encodeURIComponent(c.telegram_url)}" alt="Telegram Channel QR" style="width:84px;height:84px;display:block;margin:0 auto;" />
              <div style="font-size:0.62rem;font-weight:900;color:#0284c7;margin-top:4px;letter-spacing:0.2px;">@YAYEMISIGANACHURCH</div>
            </a>
          </div>
        </div>
      </section>`;
  };

  // Auto-inject pulsing 🔴 LIVE NOW banner when Live Worship Stream (#2) is active!
  app.use((req, res, next) => {
    const origSend = res.send.bind(res);
    res.send = function (body) {
      if (liveStreamCache.is_live && typeof body === 'string' && body.includes('<body') && !req.path.startsWith('/live')) {
        const lang = getActiveLang(req);
        const liveBar = `
          <div class="no-print" style="background:linear-gradient(90deg,#991b1b,#dc2626,#b91c1c);color:#fff;padding:9px 16px;text-align:center;font-weight:800;font-size:0.88rem;border-bottom:2px solid #fef08a;display:flex;justify-content:center;align-items:center;gap:10px;flex-wrap:wrap;position:relative;z-index:9997;">
            <span style="display:inline-block;background:#fff;color:#dc2626;padding:2px 9px;border-radius:999px;font-size:0.74rem;font-weight:900;">🔴 LIVE NOW</span>
            <span>${esc(liveStreamCache.title || L(lang, 'የያዬ አጥቢያ ቀጥታ የአምልኮ ስርጭት', 'Yaye Local Church Live Worship', 'Yaye Axxibiya Kallaatti Magansi\'ra'))}</span>
            <a href="/live?lang=${lang}" style="background:#fef08a;color:#7f1d1d;padding:4px 12px;border-radius:999px;text-decoration:none;font-size:0.78rem;font-weight:900;">▶️ ${L(lang, 'አሁን ተከታተል', 'Watch Live', 'Xa Lai')}</a>
          </div>`;
        body = body.replace(/(<body[^>]*>)/i, `$1${liveBar}`);
      }
      return origSend(body);
    };
    next();
  });

  const eBar = (req, title, backHref, lang) => `
    ${renderLangSwitcherBar(req, lang)}
    <div class="no-print" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;background:rgba(11,25,44,0.9);color:#fff;padding:11px 15px;border-radius:15px;border:1px solid rgba(212,175,55,0.5);margin-bottom:16px;">
      <strong style="font-size:1rem;">${title}</strong>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        ${backHref ? `<a href="${backHref}?lang=${lang}" class="yaye-pill yaye-pill-gold" style="text-decoration:none;">&larr; ${L(lang, 'ተመለስ', 'Back', 'Higi')}</a>` : ''}
        <a href="/?lang=${lang}" class="yaye-pill yaye-pill-blue" style="text-decoration:none;">🏠 ${L(lang, 'ዋና ገጽ', 'Home', 'Umi Qoola')}</a>
      </div>
    </div>`;

  // ===========================================================================
  // #1 MEMBER SELF-SERVICE PORTAL (/my-portal)
  // ===========================================================================
  app.get('/my-portal', async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const phone = String(req.query.phone || '').trim();
    const code = String(req.query.code || '').trim();
    let member = null, families = [], gifts = [], pledges = [], prayers = [];

    if (code || phone.length >= 6) {
      if (code && phone) {
        member = await qOne('SELECT * FROM members WHERE LOWER(member_code)=LOWER($1) OR phone ILIKE $2 ORDER BY id DESC LIMIT 1', [code, `%${phone}%`]);
      } else if (code) {
        member = await qOne('SELECT * FROM members WHERE LOWER(member_code)=LOWER($1) LIMIT 1', [code]);
      } else {
        member = await qOne('SELECT * FROM members WHERE phone ILIKE $1 ORDER BY id DESC LIMIT 1', [`%${phone}%`]);
      }
      const lookupPh = (member && member.phone) ? member.phone : phone;
      if (lookupPh && lookupPh.length >= 6) {
        families = await q('SELECT * FROM families WHERE phone ILIKE $1 ORDER BY id DESC LIMIT 5', [`%${lookupPh}%`]);
        gifts = await q('SELECT * FROM special_gifts WHERE phone ILIKE $1 ORDER BY id DESC LIMIT 20', [`%${lookupPh}%`]);
        pledges = await q('SELECT * FROM member_pledges WHERE phone ILIKE $1 ORDER BY id DESC LIMIT 10', [`%${lookupPh}%`]);
        prayers = await q('SELECT * FROM elders_requests WHERE phone ILIKE $1 ORDER BY id DESC LIMIT 10', [`%${lookupPh}%`]);
      }
    }

    const body = `
      ${eBar(req, '👤 1. ' + L(lang, 'የአባላት የግል መግቢያ ገጽ (Member Self-Service Portal)', 'Member Self-Service Portal', 'Miillate Umi Daashiboorde'), '/membership-form', lang)}
      <div class="p-card">
        <h3 style="margin-top:0;">🔍 ${L(lang, 'በአባልነት ID ቁጥርዎ ወይም ስልክዎ የግል ፕሮፋይልዎን ይመልከቱ', 'Access Your Personal Church Profile', 'ID woy Bilbilakkinni Umi Pirofaayile Lai')}</h3>
        <form method="GET" action="/my-portal" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;">
          <input type="hidden" name="lang" value="${lang}" />
          <input name="code" value="${esc(code)}" placeholder="${L(lang, 'የአባልነት ID (ለምሳሌ YAYE-2026-...)', 'Member ID (optional)', 'Miilimmate ID')}" />
          <input name="phone" value="${esc(phone)}" placeholder="${L(lang, 'ስልክ ቁጥር (09...)', 'Phone Number (09...)', 'Bilbila Kiiro (09...)')}" />
          <button type="submit" class="btn-primary">🔓 ${L(lang, 'ፕሮፋይሌን ክፈት', 'Open My Profile', 'Pirofaayile Fani')}</button>
        </form>
      </div>

      ${(code || phone) ? (member ? `
        <div class="p-card">
          <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
            ${member.photo_file ? `<img src="/files/${encodeURIComponent(member.photo_file)}" style="width:82px;height:82px;border-radius:16px;object-fit:cover;border:3px solid #2563eb;" />` : ''}
            <div>
              <h2 style="margin:0;">${esc(member.full_name)}</h2>
              <span class="yaye-pill yaye-pill-blue">ID: ${esc(member.member_code)}</span>
              <span class="yaye-pill yaye-pill-green">${esc(member.status || 'Active')}</span>
              <div style="margin-top:6px;font-size:0.88rem;">
                <strong>${L(lang,'ዘርፍ','Ministry','Soqqansho')}:</strong> ${esc(member.ministry || '-')} •
                <strong>${L(lang,'ቀጠና','Cell Group','Qaxana')}:</strong> ${esc(member.cell_group || '-')} •
                <strong>${L(lang,'ስልክ','Phone','Bilbila')}:</strong> ${esc(member.phone || '-')}
              </div>
            </div>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;">
          <div class="p-card">
            <h3 style="margin-top:0;">👨‍👩‍👧‍👦 ${L(lang, 'የቤተሰብ መረጃ', 'Household & Family', 'Maatete Borro')}</h3>
            ${families.length ? families.map(f => `<p><strong>${esc(f.head_name)}</strong> (${esc(f.family_code)})<br/>${L(lang,'ባለቤት','Spouse','Galooshshu')}: ${esc(f.spouse_name || '-')}<br/>${L(lang,'ልጆች','Children','Ooso')}: ${esc(f.children_names || '-')}</p>`).join('') : `<p>${L(lang, 'የተመዘገበ ቤተሰብ የለም።', 'No family linked yet.', 'Maate diborreessantino.')} <a href="/membership-form?lang=${lang}#sec-family">+ ${L(lang,'መዝግብ','Register','Borreessi')}</a></p>`}
          </div>

          <div class="p-card">
            <h3 style="margin-top:0;">🎁 ${L(lang, 'የአስራትና ልዩ ስጦታ ታሪክ', 'My Tithes & Special Gifts', 'Asiraatenna Baxxino Aatto')} (${gifts.length})</h3>
            ${gifts.length ? `<ul style="padding-left:18px;">${gifts.map(g => `<li>${esc(g.purpose)} — <strong>${money(g.amount)} ETB</strong> <span class="yaye-pill ${g.status === 'Approved' ? 'yaye-pill-green' : 'yaye-pill-gold'}">${esc(g.status)}</span></li>`).join('')}</ul>` : `<p>${L(lang, 'የተመዘገበ ስጦታ የለም።', 'No gifts recorded yet.', 'Aatto dino.')}</p>`}
          </div>

          <div class="p-card">
            <h3 style="margin-top:0;">🤝 ${L(lang, 'የልማት ቃል ኪዳኖች', 'My Pledges', 'Latishshu Qaale')} (${pledges.length})</h3>
            ${pledges.length ? `<ul style="padding-left:18px;">${pledges.map(p => `<li><strong>${esc(p.campaign)}</strong>: ${money(p.paid_amount)} / ${money(p.pledged_amount)} ETB</li>`).join('')}</ul>` : `<p>${L(lang, 'የተመዘገበ ቃል ኪዳን የለም።', 'No active pledges.', 'Qaale dino.')}</p>`}
          </div>

          <div class="p-card">
            <h3 style="margin-top:0;">🙏 ${L(lang, 'የጸሎት ጥያቄዎቼ', 'My Prayer Requests', 'Huucatto Xa\'mo')} (${prayers.length})</h3>
            ${prayers.length ? `<ul style="padding-left:18px;">${prayers.map(p => `<li>${esc(p.request_type)}: <strong>${esc(p.status)}</strong></li>`).join('')}</ul>` : `<p>${L(lang, 'የጸሎት ጥያቄ የለም።', 'No prayer requests.', 'Huucatto dino.')}</p>`}
          </div>
        </div>
        <div class="p-card" style="margin-top:14px;">
          <h3 style="margin-top:0;">✏️ ${L(lang, 'የግል መረጃዬን አስተካክል (Update My Profile)', 'Update My Contact & Ministry Info', 'Umi Mashalaqqe Haaroonshi')}</h3>
          <form method="POST" action="/my-portal/update?lang=${lang}" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">
            <input type="hidden" name="member_id" value="${member.id}" />
            <input type="hidden" name="member_code" value="${esc(member.member_code)}" />
            <input name="phone" value="${esc(member.phone || '')}" placeholder="${L(lang,'ስልክ ቁጥር *','Phone *','Bilbila *')}" required />
            <input name="address" value="${esc(member.address || '')}" placeholder="${L(lang,'መኖሪያ ሰፈር','Address','Darga')}" />
            <input name="ministry" value="${esc(member.ministry || '')}" placeholder="${L(lang,'የአገልግሎት ዘርፍ','Ministry','Soqqansho')}" />
            <input name="cell_group" value="${esc(member.cell_group || '')}" placeholder="${L(lang,'ቀጠና / ህብረት','Cell Group','Qaxana')}" />
            <button type="submit" class="btn-success">💾 ${L(lang, 'መረጃዬን አድስ', 'Save Changes', 'Haaroonshi')}</button>
          </form>
        </div>
      ` : `<div class="p-card" style="text-align:center;">❌ ${L(lang, 'በዚህ ID ወይም ስልክ ቁጥር የተመዘገበ አባል አልተገኘም።', 'No member found with that ID or phone.', 'Kuni miilu diafamino.')}</div>`) : ''}`;
    res.send(renderLayout(req, { title: L(lang, 'የአባላት የግል ገጽ', 'Member Portal', 'Miillate Qoola'), body }));
  });

  // ===========================================================================
  // #2 LIVE WORSHIP STREAM STAGE (/live)
  // ===========================================================================
  app.get('/live', async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const row = await qOne('SELECT * FROM live_stream_settings ORDER BY id DESC LIMIT 1') || { is_live: false, title: '', stream_url: '', platform: 'YouTube', amen_count: 1 };

    let embedHtml = `<div style="padding:36px;text-align:center;background:rgba(11,25,44,0.08);border-radius:16px;">
      <div style="font-size:46px;">📺</div>
      <h3>${L(lang, 'በአሁኑ ጊዜ የቀጥታ ስርጭት የለም — እሁድ ጠዋት 3:00 ይጠብቁን!', 'No Live Stream Right Now — Join Us Sunday 9:00 AM EAT!', 'Xa Kallaatti Magansi\'ra Dino — Sambata Soodo 3:00 Agadhi!')}</h3>
    </div>`;

    if (row.is_live && row.stream_url) {
      let ytId = '';
      const m1 = String(row.stream_url).match(/(?:v=|youtu\.be\/|live\/|embed\/)([A-Za-z0-9_-]{11})/);
      if (m1) ytId = m1[1];
      embedHtml = ytId
        ? `<div style="position:relative;padding-bottom:56.25%;height:0;overflow:hidden;border-radius:16px;background:#000;"><iframe src="https://www.youtube.com/embed/${ytId}?autoplay=0" style="position:absolute;top:0;left:0;width:100%;height:100%;border:0;" allowfullscreen></iframe></div>`
        : `<div style="padding:28px;text-align:center;background:linear-gradient(135deg,#7f1d1d,#dc2626);color:#fff;border-radius:16px;">
            <span class="yaye-pill yaye-pill-gold">🔴 LIVE ON ${esc(row.platform)}</span>
            <h2 style="margin:10px 0;">${esc(row.title)}</h2>
            <a href="${esc(row.stream_url)}" target="_blank" rel="noopener" class="btn-success" style="text-decoration:none;display:inline-block;">▶️ ${L(lang, 'ስርጭቱን ክፈት', 'Open Live Stream', 'Kallaatti Fani')}</a>
           </div>`;
    }

    const staffControls = hasRole(req, 'chairperson', 'secretary', 'deacon', 'elders') ? `
      <div class="p-card">
        <h3 style="margin-top:0;">🎛️ ${L(lang, 'የቀጥታ ስርጭት መቆጣጠሪያ (Staff)', 'Live Stream Control Panel', 'Kallaatti Qinaawisha')}</h3>
        <form method="POST" action="/live/update?lang=${lang}">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;">
            <input name="title" value="${esc(row.title || '')}" placeholder="${L(lang, 'የፕሮግራሙ ርዕስ (ለምሳሌ የእሁድ ዋና አምልኮ) *', 'Stream Title *', 'Prograamete Umo *')}" required />
            <input name="stream_url" value="${esc(row.stream_url || '')}" placeholder="YouTube / Facebook Live URL *" required />
            <select name="platform"><option value="YouTube" ${row.platform === 'YouTube' ? 'selected' : ''}>YouTube Live</option><option value="Facebook" ${row.platform === 'Facebook' ? 'selected' : ''}>Facebook Live</option><option value="Telegram" ${row.platform === 'Telegram' ? 'selected' : ''}>Telegram Live</option></select>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="submit" name="action" value="start" class="btn-primary" style="background:#dc2626 !important;">🔴 ${L(lang, 'ቀጥታ ስርጭት ጀምር (GO LIVE)', 'GO LIVE NOW', 'Kallaatti Hanafi')}</button>
            <button type="submit" name="action" value="stop" class="btn-success">⏹️ ${L(lang, 'ስርጭቱን ዝጋ (OFFLINE)', 'End Stream', 'Cufi')}</button>
          </div>
        </form>
      </div>` : '';

    const body = `
      ${eBar(req, '🔴 2. ' + L(lang, 'የቀጥታ አምልኮ ስርጭት (Live Worship Stage)', 'Live Worship Stream Stage', 'Kallaatti Magansi\'ra'), '/public-hub', lang)}
      ${staffControls}
      <div class="p-card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
          <h2 style="margin:0;">${row.is_live ? '🔴 LIVE: ' + esc(row.title) : '📺 ' + L(lang, 'የያዬ አጥቢያ ቀጥታ አምልኮ', 'Yaye Local Church Live', 'Yaye Axxibiya Kallaatti')}</h2>
          <form method="POST" action="/live/amen?lang=${lang}" style="margin:0;">
            <button type="submit" class="btn-success" style="border-radius:999px;">🙌 ${L(lang, 'አሜን! አብሬ እያመለኩ ነው', 'Amen! Worshipping Live', 'Ameen! Ledo Magansi\'reemmo')} (${row.amen_count || 1})</button>
          </form>
        </div>
        ${embedHtml}
      </div>`;
    res.send(renderLayout(req, { title: 'Live Worship', body }));
  });

  app.post('/live/update', requireRole('chairperson', 'secretary', 'deacon', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const isLive = req.body.action === 'start';
    const title = xss(req.body.title || '');
    const url = xss(req.body.stream_url || '');
    const platform = xss(req.body.platform || 'YouTube');
    const existing = await qOne('SELECT id FROM live_stream_settings ORDER BY id DESC LIMIT 1');
    if (existing) {
      await q('UPDATE live_stream_settings SET is_live=$1, title=$2, stream_url=$3, platform=$4, updated_by=$5, updated_at=NOW() WHERE id=$6', [isLive, title, url, platform, req.session.user.full_name, existing.id]);
    } else {
      await q('INSERT INTO live_stream_settings (is_live, title, stream_url, platform, updated_by) VALUES ($1,$2,$3,$4,$5)', [isLive, title, url, platform, req.session.user.full_name]);
    }
    await refreshEnterpriseCaches();
    if (isLive) { sendTelegramChannelBroadcast(`🔴 *ቀጥታ የአምልኮ ስርጭት ተጀምሯል!*\n${title}\n▶️ ${url}`); sendTelegramAlert(`🔴 Live started: ${title}`); }
    res.redirect(`/live?saved=1&lang=${lang}`);
  });

  app.post('/live/amen', async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const existing = await qOne('SELECT id FROM live_stream_settings ORDER BY id DESC LIMIT 1');
    if (existing) await q('UPDATE live_stream_settings SET amen_count = COALESCE(amen_count,1) + 1 WHERE id=$1', [existing.id]);
    res.redirect(`/live?lang=${lang}`);
  });

  // ===========================================================================
  // #3 SHAREABLE BIBLE VERSE POSTER STUDIO (/verse-poster)
  // ===========================================================================
  app.get('/verse-poster', (req, res) => {
    const lang = getActiveLang(req);
    const defaultVerse = L(lang,
      '«እግዚአብሔር እረኛዬ ነው፥ የሚያሳጣኝም የለም። በለመለመ መስክ ያሳድረኛል፤ በዕረፍት ውኃ ዘንድ ይመራኛል።»',
      '"The LORD is my shepherd; I shall not want. He makes me lie down in green pastures; He leads me beside still waters."',
      '"Kaaliiqi allaalaanchiyaati; mitturino dibannoe. Haaro haqqete giddo galchanoe; fooliishshote wayiwa massaganoe."'
    );
    const defaultRef = L(lang, 'መዝሙር 23:1–2', 'Psalm 23:1–2', 'Faarso 23:1–2');

    const body = `
      ${eBar(req, '🖼️ 3. ' + L(lang, 'የዕለቱ የመጽሐፍ ቅዱስ ጥቅስ ፖስተር አዘጋጅ (PNG)', 'Shareable Bible Verse Poster Studio', 'Qullaawu Maxaafi Qaale Poostere'), '/public-hub', lang)}
      <div class="p-card">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;margin-bottom:10px;">
          <textarea id="vpText" rows="2" oninput="updateVp()">${esc(defaultVerse)}</textarea>
          <div>
            <input id="vpRef" value="${esc(defaultRef)}" oninput="updateVp()" placeholder="Reference" />
            <select id="vpBg" onchange="updateVp()">
              <option value="linear-gradient(135deg,#0b192c,#1e3a8a,#b45309)">👑 Royal Navy & Gold</option>
              <option value="linear-gradient(135deg,#064e3b,#059669,#f59e0b)">🌿 Emerald & Sunrise</option>
              <option value="linear-gradient(135deg,#4c1d95,#7c3aed,#db2777)">✨ Sanctuary Orchid</option>
              <option value="linear-gradient(135deg,#7f1d1d,#b91c1c,#d97706)">🔥 Glory Crimson & Gold</option>
              <option value="linear-gradient(135deg,#0c4a6e,#0284c7,#06b6d4)">🌊 Peaceful Sky Azure</option>
            </select>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:16px;">
          <button type="button" onclick="dlPoster('vpCanvas','Yaye-Bible-Verse.png')" class="btn-success">⬇️ ${L(lang, 'ፖስተሩን አውርድ (PNG)', 'Download Poster PNG', 'Poostere PNG Fushshi')}</button>
          <button type="button" onclick="shareVerseText()" class="btn-primary">📤 ${L(lang, 'ጽሑፉን አጋራ / ኮፒ', 'Share / Copy Text', 'Beki / Koppi')}</button>
        </div>

        <div id="vpCanvas" style="max-width:440px;margin:0 auto;padding:30px 24px;border-radius:22px;color:#fff;text-align:center;background:linear-gradient(135deg,#0b192c,#1e3a8a,#b45309);border:3px solid #fde047;box-shadow:0 20px 44px rgba(0,0,0,0.32);">
          <img src="/logo.png" alt="Logo" style="width:62px;height:62px;border-radius:50%;border:2.5px solid #fde047;background:#fff;object-fit:cover;margin-bottom:10px;" onerror="this.style.display='none'" />
          <div style="font-size:0.74rem;font-weight:800;letter-spacing:1px;color:#fef08a;margin-bottom:12px;">✝️ ${L(lang, 'የዕለቱ የመጽሐፍ ቅዱስ ቃል', 'DAILY SCRIPTURE', 'TECHO QULLAAWU QAALE')}</div>
          <div id="vpOutText" style="font-size:1.18rem;font-weight:700;line-height:1.65;margin-bottom:14px;">${esc(defaultVerse)}</div>
          <div id="vpOutRef" style="display:inline-block;background:rgba(255,255,255,0.18);border:1px solid #fde047;padding:5px 16px;border-radius:999px;font-weight:800;color:#fef08a;font-size:0.9rem;">— ${esc(defaultRef)}</div>
          <div style="margin-top:20px;padding-top:12px;border-top:1px solid rgba(255,255,255,0.28);font-size:0.74rem;color:#f1f5f9;">
            <strong>የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን — ያዬ አጥቢያ</strong><br/>Ethiopia Misgana Evangelical Church • Yaye Local Church
          </div>
        </div>
      </div>
      <script src="https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js"></script>
      <script>
        function updateVp(){
          document.getElementById('vpOutText').textContent = document.getElementById('vpText').value;
          document.getElementById('vpOutRef').textContent = '— ' + document.getElementById('vpRef').value;
          document.getElementById('vpCanvas').style.background = document.getElementById('vpBg').value;
        }
        async function dlPoster(id, fname){
          var c = await html2canvas(document.getElementById(id), { scale: 3, useCORS: true });
          var a = document.createElement('a'); a.download = fname; a.href = c.toDataURL('image/png', 1.0); a.click();
        }
        function shareVerseText(){
          var txt = document.getElementById('vpText').value + '\\n— ' + document.getElementById('vpRef').value + '\\n⛪ Yaye Local Church';
          if (navigator.share) navigator.share({ text: txt }).catch(function(){});
          else { navigator.clipboard.writeText(txt); alert('Copied!'); }
        }
      </script>`;
    res.send(renderLayout(req, { title: 'Bible Verse Poster', body }));
  });

  // ===========================================================================
  // #4 BIRTHDAY & HOLIDAY GREETING CARD MAKER (/greeting-card)
  // ===========================================================================
  app.get('/greeting-card', (req, res) => {
    const lang = getActiveLang(req);
    const body = `
      ${eBar(req, '🎂 4. ' + L(lang, 'የልደት፣ ሠርግ እና በዓላት ካርድ አዘጋጅ (PNG)', 'Birthday & Holiday Greeting Card Maker', 'Ilama, Adhama nna Ayyaanu Kaarde'), '/public-hub', lang)}
      <div class="p-card">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin-bottom:10px;">
          <select id="gcType" onchange="updateGc()">
            <option value="🎂 መልካም ልደት! / Happy Birthday!|linear-gradient(135deg,#881337,#e11d48,#f59e0b)">🎂 ${L(lang, 'መልካም ልደት (Birthday)', 'Happy Birthday', 'Hagiirru Ilama Barra')}</option>
            <option value="💍 መልካም ጋብቻ! / Happy Wedding!|linear-gradient(135deg,#4c1d95,#7c3aed,#db2777)">💍 ${L(lang, 'መልካም ጋብቻ (Wedding)', 'Happy Wedding', 'Hagiirru Adhama')}</option>
            <option value="🎄 መልካም የገና በዓል! / Merry Christmas!|linear-gradient(135deg,#064e3b,#15803d,#b91c1c)">🎄 ${L(lang, 'መልካም የገና በዓል (Christmas)', 'Merry Christmas', 'Hagiirru Qillete Ayyaana')}</option>
            <option value="✝️ መልካም የፋሲካ በዓል! / Happy Easter!|linear-gradient(135deg,#0b192c,#1e3a8a,#d97706)">✝️ ${L(lang, 'መልካም ፋሲካ (Easter)', 'Happy Easter', 'Hagiirru Faasika')}</option>
            <option value="🌟 እንኳን ደስ አለዎት! / Congratulations!|linear-gradient(135deg,#0c4a6e,#0284c7,#0d9488)">🌟 ${L(lang, 'እንኳን ደስ አለዎት (Congrats)', 'Congratulations', 'Baga Hagiidhini')}</option>
          </select>
          <input id="gcName" value="${L(lang, 'ውድ ወንድማችን / እህታችን', 'Dear Brother / Sister', 'Baxille Rodo')}" oninput="updateGc()" placeholder="Recipient Name" />
          <input id="gcMsg" value="${L(lang, 'እግዚአብሔር ዘመንዎን በበረከት፣ በጤና እና በጸጋው ይሙላ!', 'May the LORD fill your year with grace, health, and abundant blessings!', 'Maganu dirokki maassotenninna keerunni wonsho!')}" oninput="updateGc()" />
        </div>
        <div style="text-align:center;margin-bottom:16px;">
          <button type="button" onclick="dlGc()" class="btn-success">⬇️ ${L(lang, 'ካርዱን አውርድ (PNG)', 'Download Greeting Card PNG', 'Kaarde PNG Fushshi')}</button>
        </div>

        <div id="gcCanvas" style="max-width:460px;margin:0 auto;padding:30px 24px;border-radius:24px;color:#fff;text-align:center;background:linear-gradient(135deg,#881337,#e11d48,#f59e0b);border:4px double #fef08a;box-shadow:0 20px 44px rgba(0,0,0,0.3);">
          <img src="/logo.png" style="width:62px;height:62px;border-radius:50%;border:2.5px solid #fef08a;background:#fff;object-fit:cover;margin-bottom:8px;" onerror="this.style.display='none'" />
          <div id="gcHead" style="font-size:1.28rem;font-weight:900;color:#fef08a;margin-bottom:8px;">🎂 መልካም ልደት! / Happy Birthday!</div>
          <div id="gcTo" style="font-size:1.5rem;font-weight:800;margin-bottom:10px;text-shadow:0 2px 8px rgba(0,0,0,0.25);">${L(lang, 'ውድ ወንድማችን / እህታችን', 'Dear Brother / Sister', 'Baxille Rodo')}</div>
          <p id="gcBody" style="font-size:0.96rem;line-height:1.6;background:rgba(0,0,0,0.18);padding:12px 14px;border-radius:14px;">${L(lang, 'እግዚአብሔር ዘመንዎን በበረከት፣ በጤና እና በጸጋው ይሙላ!', 'May the LORD fill your year with grace, health, and abundant blessings!', 'Maganu dirokki maassotenninna keerunni wonsho!')}</p>
          <div style="font-size:0.74rem;margin-top:14px;color:#fef9c3;font-weight:700;">⛪ የያዬ አጥቢያ ቤተክርስቲያን — Yaye Local Church</div>
        </div>
      </div>
      <script src="https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js"></script>
      <script>
        function updateGc(){
          var parts = document.getElementById('gcType').value.split('|');
          document.getElementById('gcHead').textContent = parts[0];
          document.getElementById('gcCanvas').style.background = parts[1];
          document.getElementById('gcTo').textContent = document.getElementById('gcName').value;
          document.getElementById('gcBody').textContent = document.getElementById('gcMsg').value;
        }
        async function dlGc(){
          var c = await html2canvas(document.getElementById('gcCanvas'), { scale: 3, useCORS: true });
          var a = document.createElement('a'); a.download = 'Yaye-Greeting-Card.png'; a.href = c.toDataURL('image/png', 1.0); a.click();
        }
      </script>`;
    res.send(renderLayout(req, { title: 'Greeting Card Maker', body }));
  });

  // ===========================================================================
  // #5 ASK THE PASTOR / BIBLE Q&A CORNER (/pastor-qa)
  // ===========================================================================
  app.get('/pastor-qa', async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const canAnswer = hasRole(req, 'chairperson', 'elders', 'secretary', 'deacon');
    const items = canAnswer
      ? await q('SELECT * FROM pastor_qa ORDER BY id DESC LIMIT 40')
      : await q('SELECT * FROM pastor_qa WHERE is_published = TRUE ORDER BY id DESC LIMIT 40');

    const body = `
      ${eBar(req, '❓ 5. ' + L(lang, 'የመጽሐፍ ቅዱስ ጥያቄና መልስ (Ask the Pastor Q&A)', 'Ask the Pastor — Bible Q&A Corner', 'Qullaawu Maxaafi Xa\'monna Dawaro'), '/elders-request', lang)}
      <div class="p-card">
        <h3 style="margin-top:0;">✍️ ${L(lang, 'መንፈሳዊ ወይም የመጽሐፍ ቅዱስ ጥያቄዎን ይጠይቁ', 'Ask a Bible or Spiritual Question', 'Ayyaanaamittete Xa\'mokki Xa\'mi')}</h3>
        <form method="POST" action="/pastor-qa/ask?lang=${lang}">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;">
            <input name="asker_name" placeholder="${L(lang, 'ስምዎ (ባዶ ከተዉት በስውር ይጠየቃል)', 'Your Name (Optional / Anonymous)', 'Su\'makki (Optional)')}" />
            <select name="category">
              <option value="Bible Study">${L(lang, 'የመጽሐፍ ቅዱስ ጥናት', 'Bible Study', 'Qullaawu Maxaafi Roso')}</option>
              <option value="Christian Living">${L(lang, 'ክርስቲያናዊ ሕይወት', 'Christian Living', 'Kiristaanimmate Heeshsho')}</option>
              <option value="Family & Youth">${L(lang, 'ቤተሰብና ወጣቶች', 'Family & Youth', 'Maate nna Wedella')}</option>
              <option value="Prayer & Fasting">${L(lang, 'ጾምና ጸሎት', 'Prayer & Fasting', 'Soomonna Huucatto')}</option>
            </select>
          </div>
          <textarea name="question" rows="2" placeholder="${L(lang, 'ጥያቄዎን እዚህ ይጻፉ *', 'Write your question here *', 'Xa\'mokki kowiicho borreessi *')}" required></textarea>
          <button type="submit" class="btn-primary">❓ ${L(lang, 'ጥያቄ ላክ', 'Submit Question', 'Xa\'mo Soyi')}</button>
        </form>
      </div>

      ${items.length ? items.map(r => `
        <div class="p-card">
          <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
            <span class="yaye-pill yaye-pill-blue">${esc(r.category)}</span>
            <span class="yaye-pill ${r.is_published ? 'yaye-pill-green' : 'yaye-pill-gold'}">${r.is_published ? L(lang, 'መልስ ተሰጥቷል', 'Answered', 'Dawarantino') : L(lang, 'መልስ በመጠበቅ ላይ', 'Pending Answer', 'Agadhe')}</span>
          </div>
          <h3 style="margin:8px 0 4px;">❓ ${esc(r.question)}</h3>
          <small style="color:#64748b;">— ${esc(r.asker_name || 'Anonymous')}</small>
          ${r.answer ? `<div style="margin-top:10px;padding:12px;border-left:4px solid #15803d;background:rgba(21,128,61,0.07);border-radius:10px;"><strong>📖 ${L(lang, 'መልስ', 'Answer', 'Dawaro')} (${esc(r.answered_by || 'Elders')}):</strong><p style="margin:6px 0 0;line-height:1.6;">${esc(r.answer)}</p></div>` : ''}
          ${canAnswer ? `
            <form method="POST" action="/pastor-qa/answer/${r.id}?lang=${lang}" style="margin-top:10px;">
              <textarea name="answer" rows="2" placeholder="${L(lang, 'መልስ ይጻፉና ለምዕመናን ያሳትሙ...', 'Write pastoral answer & publish...', 'Dawaro borreessi...')}" required>${esc(r.answer || '')}</textarea>
              <button type="submit" class="btn-success">✓ ${L(lang, 'መልስ አሳትም', 'Publish Answer', 'Dawaro Fushshi')}</button>
            </form>` : ''}
        </div>`).join('') : `<div class="p-card">${L(lang, 'እስካሁን የታተመ ጥያቄና መልስ የለም። የመጀመሪያውን ይጠይቁ!', 'No published Q&A yet. Ask the first question!', 'Xa geeshsha xa\'mo dino.')}</div>`}`;
    res.send(renderLayout(req, { title: 'Ask the Pastor Q&A', body }));
  });

  app.post('/pastor-qa/ask', async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    await q('INSERT INTO pastor_qa (asker_name, category, question) VALUES ($1,$2,$3)', [
      xss(req.body.asker_name || 'Anonymous') || 'Anonymous', xss(req.body.category || 'Bible Study'), xss(req.body.question || '')
    ]);
    res.redirect(`/pastor-qa?saved=1&lang=${lang}`);
  });

  app.post('/pastor-qa/answer/:id', requireRole('chairperson', 'elders', 'secretary', 'deacon'), async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    await q('UPDATE pastor_qa SET answer=$1, answered_by=$2, is_published=TRUE WHERE id=$3', [
      xss(req.body.answer || ''), req.session.user.full_name, req.params.id
    ]);
    res.redirect(`/pastor-qa?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #6 STAFF PAYROLL & PRINTABLE PAYSLIP (/treasurer/payroll & /treasurer/payslip/:id)
  // ===========================================================================
  app.get('/treasurer/payroll', requireRole('treasurer', 'chairperson', 'auditor'), async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const rows = await q('SELECT * FROM staff_payroll ORDER BY id DESC LIMIT 60');
    const totalPaid = rows.reduce((s, r) => s + Number(r.net_pay || 0), 0);
    const curMonth = new Date().toISOString().slice(0, 7);
    const canEdit = hasRole(req, 'treasurer', 'chairperson');

    const body = `
      ${eBar(req, '💼 6. ' + L(lang, 'የቋሚ አገልጋዮች ደመወዝና አበል መዝገብ (Staff Payroll & Payslips)', 'Staff Payroll & Printable Payslips', 'Soqqamaanote Mindaa nna Abela'), '/treasurer', lang)}
      ${canEdit ? `
        <div class="adm-card">
          <h3 style="margin-top:0;">+ ${L(lang, 'ወርሃዊ ደመወዝ / አበል መዝግብ (ጠቅላላ: ', 'Record Monthly Salary / Allowance (Total: ', 'Aganu Mindaa Borreessi (Xaphooma: ')}${money(totalPaid)} ETB)</h3>
          <form method="POST" action="/treasurer/payroll/add?lang=${lang}">
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">
              <input name="staff_name" placeholder="${L(lang, 'የአገልጋዩ ሙሉ ስም *', 'Staff / Minister Name *', 'Soqqamaanchu Su\'ma *')}" required />
              <input name="role_title" placeholder="${L(lang, 'የሥራ ድርሻ (ለምሳሌ መጋቢ / ዘበኛ)', 'Position (Pastor / Guard)', 'Looso')}" />
              <input type="month" name="pay_month" value="${curMonth}" required />
              <input type="number" step="0.01" name="base_salary" placeholder="${L(lang, 'መሠረታዊ ደመወዝ (ETB) *', 'Base Salary (ETB) *', 'Mindaa (ETB) *')}" required />
              <input type="number" step="0.01" name="allowance" placeholder="${L(lang, 'አበል (Allowance)', 'Allowance', 'Abela')}" value="0" />
              <input type="number" step="0.01" name="deduction" placeholder="${L(lang, 'ተቀናሽ (Deduction)', 'Deduction', 'Kaffalto')}" value="0" />
              <input name="reference_no" placeholder="${L(lang, 'ባንክ / ደረሰኝ Ref', 'Bank / Ref No', 'Ref')}" />
            </div>
            <label style="display:flex;align-items:center;gap:6px;font-size:0.84rem;margin:6px 0 10px;">
              <input type="checkbox" name="post_to_ledger" value="1" checked style="width:auto;margin:0;" />
              📒 ${L(lang, 'በቀጥታ ወደ ገንዘብ ያዥ ወጪ መዝገብ (በኢትዮጵያ ቀንና ሰዓት) አስገባ', 'Automatically post to Treasurer Expense Ledger (Ethiopian Date & Time)', 'Woxu Fulo Borrora Uminsa Eessi')}
            </label>
            <button type="submit" class="btn-success">💼 ${L(lang, 'ደመወዝ መዝግብ', 'Record Payroll', 'Mindaa Borreessi')}</button>
          </form>
        </div>` : ''}

      <div class="adm-card">
        <div class="yaye-scroll-x"><table class="adm-table">
          <tr><th>${L(lang,'ወር & ቀን','Month & Eth. Date','Agana & Barra')}</th><th>${L(lang,'አገልጋይ','Staff','Soqqamaanchu')}</th><th>${L(lang,'ደመወዝ','Base','Mindaa')}</th><th>${L(lang,'አበል','Allow.','Abela')}</th><th>${L(lang,'ተቀናሽ','Ded.','Kaff.')}</th><th>${L(lang,'የተጣራ (Net)','Net Pay','Xaphooma')}</th><th>${L(lang,'ወረቀት','Payslip','Woraqata')}</th></tr>
          ${rows.length ? rows.map(r => `
            <tr>
              <td><strong>${esc(r.pay_month)}</strong><br/><small>${esc(r.eth_date || '')}</small></td>
              <td><strong>${esc(r.staff_name)}</strong><br/><small>${esc(r.role_title || '')}</small></td>
              <td>${money(r.base_salary)}</td><td>${money(r.allowance)}</td><td>${money(r.deduction)}</td>
              <td><strong style="color:#15803d;">${money(r.net_pay)} ETB</strong></td>
              <td><a href="/treasurer/payslip/${r.id}?lang=${lang}" class="adm-btn-sm adm-btn-purple">🖨️ Payslip</a></td>
            </tr>`).join('') : `<tr><td colspan="7">${L(lang, 'የተመዘገበ ደመወዝ የለም።', 'No payroll records yet.', 'Mindaa borro dino.')}</td></tr>`}
        </table></div>
      </div>`;
    res.send(renderLayout(req, { title: 'Staff Payroll', body }));
  });

  app.post('/treasurer/payroll/add', requireRole('treasurer', 'chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const eth = getEthiopianNow();
    const staffName = xss(req.body.staff_name || '');
    const roleTitle = xss(req.body.role_title || '');
    const payMonth = xss(req.body.pay_month || new Date().toISOString().slice(0, 7));
    const base = parseFloat(req.body.base_salary) || 0;
    const allow = parseFloat(req.body.allowance) || 0;
    const ded = parseFloat(req.body.deduction) || 0;
    const net = Math.max(0, base + allow - ded);
    const refNo = xss(req.body.reference_no || '');
    const postLedger = Boolean(req.body.post_to_ledger);

    await q(
      `INSERT INTO staff_payroll (staff_name, role_title, pay_month, base_salary, allowance, deduction, net_pay, reference_no, posted_to_ledger, eth_date, eth_time, paid_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [staffName, roleTitle, payMonth, base, allow, ded, net, refNo, postLedger, eth.ethDateShort, eth.timeAm, req.session.user.full_name]
    );
    if (postLedger && net > 0) {
      await q(
        `INSERT INTO finance_records (tx_type, category, amount, payer_or_payee, reference_no, recorded_by, eth_date, eth_time, recorded_at_eat)
         VALUES ('Expense', $1, $2, $3, $4, $5, $6, $7, $8)`,
        [`Payroll (${payMonth})`, net, staffName, refNo || `PAY-${payMonth}`, req.session.user.full_name, eth.ethDateShort, eth.timeAm, eth.fullStampAm]
      );
    }
    await logActivity(req, 'STAFF_PAYROLL', `${staffName} (${payMonth}): ${net} ETB`);
    res.redirect(`/treasurer/payroll?saved=1&lang=${lang}`);
  });

  app.get('/treasurer/payslip/:id', requireRole('treasurer', 'chairperson', 'auditor'), async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const p = await qOne('SELECT * FROM staff_payroll WHERE id=$1', [req.params.id]);
    if (!p) return res.status(404).send('Payslip not found');
    const qrData = `Yaye Church Payslip | #${p.id} | ${p.staff_name} | ${p.pay_month} | ${p.net_pay} ETB`;
    res.send(`<!DOCTYPE html>
<html lang="${lang}"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /><title>Payslip #${p.id}</title>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Ethiopic:wght@400;700;800&display=swap" rel="stylesheet">
<style>body{font-family:'Noto Sans Ethiopic',sans-serif;background:#f1f5f9;padding:20px;color:#0f172a;} .slip{max-width:640px;margin:0 auto;background:#fff;border:3px double #047857;border-radius:14px;padding:24px;} .row{display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px dashed #cbd5e1;} .net{background:#ecfdf5;border:2px solid #059669;border-radius:10px;padding:12px 16px;margin:14px 0;display:flex;justify-content:space-between;font-size:1.15rem;font-weight:800;color:#065f46;} @media print{.no-print{display:none!important;} body{background:#fff;padding:0;}}</style>
</head><body>
  <div style="max-width:640px;margin:0 auto;">${renderLangSwitcherBar(req, lang)}</div>
  <div class="slip">
    <div style="text-align:center;border-bottom:2px solid #d4af37;padding-bottom:10px;margin-bottom:14px;">
      <img src="/logo.png" style="width:52px;height:52px;border-radius:50%;" onerror="this.style.display='none'" />
      <h3 style="margin:6px 0 2px;">${L(lang, 'የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን — ያዬ አጥቢያ', 'Ethiopia Misgana Evangelical Church — Yaye Local Church', 'Yaye Axxibiya Beetete Kiristaane')}</h3>
      <div style="color:#047857;font-weight:800;font-size:0.85rem;">${L(lang, 'ኦፊሴላዊ የወርሃዊ ደመወዝ ክፍያ ወረቀት (PAYSLIP)', 'OFFICIAL MONTHLY PAYSLIP', 'AGANU MINDAA WORAQATA')}</div>
    </div>
    <div class="row"><span>${L(lang,'አገልጋይ','Staff Name','Su\'ma')}:</span><strong>${esc(p.staff_name)} (${esc(p.role_title || '-')})</strong></div>
    <div class="row"><span>${L(lang,'የክፍያ ወር','Pay Month','Agana')}:</span><strong>${esc(p.pay_month)}</strong></div>
    <div class="row"><span>${L(lang,'የኢትዮጵያ ቀን & ሰዓት','Eth. Date & Time','Itiyophiyu Barrinna Saate')}:</span><strong>${esc(p.eth_date || '-')} • ${esc(p.eth_time || '')}</strong></div>
    <div class="row"><span>${L(lang,'መሠረታዊ ደመወዝ','Base Salary','Mindaa')}:</span><strong>${money(p.base_salary)} ETB</strong></div>
    <div class="row"><span>${L(lang,'አበል (Allowance)','Allowance','Abela')}:</span><strong>+ ${money(p.allowance)} ETB</strong></div>
    <div class="row"><span>${L(lang,'ተቀናሽ (Deduction)','Deduction','Kaffalto')}:</span><strong>- ${money(p.deduction)} ETB</strong></div>
    <div class="net"><span>${L(lang,'የተጣራ ክፍያ (Net Pay)','Net Salary Paid','Xaphooma Mindaa')}:</span><span>${money(p.net_pay)} ETB</span></div>
    <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:20px;">
      <img src="/qr.png?d=${encodeURIComponent(qrData)}" style="width:82px;height:82px;border:1px solid #cbd5e1;padding:3px;" />
      <div style="text-align:center;">_____________________<br/><strong>${L(lang,'ገንዘብ ያዥ','Treasurer','Woxu Amadaanchu')}</strong></div>
      <div style="text-align:center;">_____________________<br/><strong>${L(lang,'ተቀባይ ፊርማ','Recipient Signature','Adhannohu Furmaata')}</strong></div>
    </div>
  </div>
  <div class="no-print" style="text-align:center;margin-top:14px;"><button onclick="window.print()" style="background:#047857;color:#fff;border:none;padding:10px 20px;border-radius:999px;font-weight:700;cursor:pointer;">🖨️ Print / PDF</button> <a href="/treasurer/payroll?lang=${lang}" style="margin-left:10px;">&larr; Payroll</a></div>
</body></html>`);
  });

  // ===========================================================================
  // #7 ANNUAL FINANCIAL STATEMENT PDF (/treasurer/annual-report)
  // ===========================================================================
  app.get('/treasurer/annual-report', requireRole('chairperson', 'treasurer', 'auditor'), async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const yr = /^\d{4}$/.test(String(req.query.year || '')) ? String(req.query.year) : String(new Date().getFullYear());
    const byMonth = await q(`
      SELECT TO_CHAR(tx_date, 'YYYY-MM') AS ym,
             COALESCE(SUM(CASE WHEN tx_type='Income' THEN amount ELSE 0 END), 0) AS inc,
             COALESCE(SUM(CASE WHEN tx_type='Expense' THEN amount ELSE 0 END), 0) AS exp
      FROM finance_records WHERE TO_CHAR(tx_date, 'YYYY') = $1
      GROUP BY ym ORDER BY ym ASC
    `, [yr]);
    const incCats = await q(`SELECT category, COALESCE(SUM(amount),0) AS tot FROM finance_records WHERE tx_type='Income' AND TO_CHAR(tx_date,'YYYY')=$1 GROUP BY category ORDER BY tot DESC`, [yr]);
    const expCats = await q(`SELECT category, COALESCE(SUM(amount),0) AS tot FROM finance_records WHERE tx_type='Expense' AND TO_CHAR(tx_date,'YYYY')=$1 GROUP BY category ORDER BY tot DESC`, [yr]);
    const totInc = byMonth.reduce((s, r) => s + Number(r.inc), 0);
    const totExp = byMonth.reduce((s, r) => s + Number(r.exp), 0);
    const ethNow = getEthiopianNow();

    res.send(`<!DOCTYPE html>
<html lang="${lang}"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /><title>Annual Financial Statement ${yr}</title>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Ethiopic:wght@400;700;800&display=swap" rel="stylesheet">
<style>body{font-family:'Noto Sans Ethiopic',sans-serif;background:#f1f5f9;padding:18px;color:#0f172a;} .doc{max-width:860px;margin:0 auto;background:#fff;padding:30px;border:2.5px solid #1e3a8a;border-radius:14px;} .kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:16px 0;} .kpi{border:1px solid #cbd5e1;border-top:4px solid #d4af37;padding:12px;border-radius:10px;text-align:center;} table{width:100%;border-collapse:collapse;margin:10px 0 18px;font-size:0.86rem;} th,td{border:1px solid #cbd5e1;padding:8px;text-align:left;} th{background:#eff6ff;} @media print{.no-print{display:none!important;} body{background:#fff;padding:0;}}</style>
</head><body>
  <div style="max-width:860px;margin:0 auto;">${renderLangSwitcherBar(req, lang)}</div>
  <form method="GET" action="/treasurer/annual-report" class="no-print" style="max-width:860px;margin:0 auto 12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
    <input type="hidden" name="lang" value="${lang}" />
    <input name="year" value="${esc(yr)}" style="width:100px;padding:7px;border-radius:8px;border:1px solid #cbd5e1;" />
    <button type="submit" style="background:#1e3a8a;color:#fff;border:none;padding:8px 16px;border-radius:8px;font-weight:700;">${L(lang,'አሳይ','Load Year','Leellishi')}</button>
    <button type="button" onclick="window.print()" style="background:#15803d;color:#fff;border:none;padding:8px 16px;border-radius:8px;font-weight:700;">🖨️ Print / Save PDF</button>
    <a href="/treasurer?lang=${lang}" style="margin-left:auto;font-weight:700;">&larr; ${L(lang,'ገንዘብ ያዥ','Treasurer','Woxu Amadaanchu')}</a>
  </form>
  <div class="doc">
    <div style="text-align:center;border-bottom:3px double #d4af37;padding-bottom:12px;">
      <img src="/logo.png" style="width:60px;height:60px;border-radius:50%;" onerror="this.style.display='none'" />
      <h2 style="margin:6px 0 2px;">${L(lang, 'የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን — ያዬ አጥቢያ', 'Ethiopia Misgana Evangelical Church — Yaye Local Church', 'Yaye Axxibiya Beetete Kiristaane')}</h2>
      <div style="color:#1e3a8a;font-weight:800;">${L(lang, 'ዓመታዊ የሂሳብና ኦዲት ማጠቃለያ ሪፖርት', 'ANNUAL FINANCIAL & AUDIT STATEMENT', 'DIRU WOXU NNA ODIITE RIPPOORTE')} — ${esc(yr)}</div>
      <small>${L(lang,'የተዘጋጀበት ቀን','Generated','Qixxaawino Barra')}: ${esc(L(lang, ethNow.dateAm, ethNow.dateEn, ethNow.dateSid))}</small>
    </div>

    <div class="kpis">
      <div class="kpi"><strong style="font-size:1.25rem;color:#15803d;">${money(totInc)} ETB</strong><br/><small>${L(lang,'ዓመታዊ ጠቅላላ ገቢ','Total Annual Income','Diru Eo')}</small></div>
      <div class="kpi"><strong style="font-size:1.25rem;color:#dc2626;">${money(totExp)} ETB</strong><br/><small>${L(lang,'ዓመታዊ ጠቅላላ ወጪ','Total Annual Expense','Diru Fulo')}</small></div>
      <div class="kpi"><strong style="font-size:1.25rem;color:#1e3a8a;">${money(totInc - totExp)} ETB</strong><br/><small>${L(lang,'የተጣራ ቀሪ ሂሳብ','Net Annual Surplus','Gate Woxe')}</small></div>
    </div>

    <h3>1. ${L(lang,'የ12 ወራት ዝርዝር ማጠቃለያ','Monthly Breakdown','Aganu Tirto')}</h3>
    <table><tr><th>${L(lang,'ወር','Month','Agana')}</th><th>${L(lang,'ገቢ (ETB)','Income','Eo')}</th><th>${L(lang,'ወጪ (ETB)','Expense','Fulo')}</th><th>${L(lang,'ቀሪ (ETB)','Net','Gate')}</th></tr>
      ${byMonth.length ? byMonth.map(m => `<tr><td>${esc(m.ym)}</td><td>${money(m.inc)}</td><td>${money(m.exp)}</td><td><strong>${money(Number(m.inc) - Number(m.exp))}</strong></td></tr>`).join('') : '<tr><td colspan="4">-</td></tr>'}
    </table>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
      <div><h4>${L(lang,'የገቢ ምንጮች','Income by Category','Eo Gosa')}</h4><table><tr><th>${L(lang,'ምድብ','Category','Gosa')}</th><th>ETB</th></tr>${incCats.map(c => `<tr><td>${esc(c.category)}</td><td>${money(c.tot)}</td></tr>`).join('')}</table></div>
      <div><h4>${L(lang,'የወጪ ምድቦች','Expense by Category','Fulo Gosa')}</h4><table><tr><th>${L(lang,'ምድብ','Category','Gosa')}</th><th>ETB</th></tr>${expCats.map(c => `<tr><td>${esc(c.category)}</td><td>${money(c.tot)}</td></tr>`).join('')}</table></div>
    </div>

    <div style="display:flex;justify-content:space-around;margin-top:34px;text-align:center;">
      <div>_____________________<br/><strong>${L(lang,'ገንዘብ ያዥ','Treasurer','Woxu Amadaanchu')}</strong></div>
      <div>_____________________<br/><strong>${L(lang,'የውስጥ ኦዲተር','Internal Auditor','Odiitera')}</strong></div>
      <div>_____________________<br/><strong>${L(lang,'ሊቀመንበር','Chairperson','Umo')}</strong></div>
    </div>
  </div>
</body></html>`);
  });

  // ===========================================================================
  // #8 OFFICIAL DOCUMENT ARCHIVE VAULT (/secretary/documents)
  // ===========================================================================
  app.get('/secretary/documents', requireRole('secretary', 'chairperson', 'auditor', 'treasurer'), async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const docs = await q('SELECT * FROM church_documents ORDER BY id DESC LIMIT 60');
    const body = `
      ${eBar(req, '🗂️ 8. ' + L(lang, 'የቤተክርስቲያን ኦፊሴላዊ ሰነዶች ዲጂታል ካዝና (Document Vault)', 'Official Church Document Archive Vault', 'Beetete Kiristaane Sanadoote Kaazina'), '/secretary', lang)}
      <div class="adm-card">
        <h3 style="margin-top:0;">⬆️ ${L(lang, 'አዲስ ኦፊሴላዊ ሰነድ ጫን (PDF / ምስል / Word)', 'Upload Official Document', 'Haaro Sanade Fe\'i')}</h3>
        <form method="POST" action="/secretary/documents/upload?lang=${lang}" enctype="multipart/form-data">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;">
            <input name="title" placeholder="${L(lang,'የሰነዱ ርዕስ *','Document Title *','Sanadete Umo *')}" required />
            <select name="category">
              <option value="Bylaw / መተዳደሪያ ደንብ">${L(lang,'መተዳደሪያ ደንብ','Bylaw & Constitution','Seera')}</option>
              <option value="Land & Building / የሕንጻና መሬት ሰነድ">${L(lang,'የሕንጻና መሬት ሰነድ','Land & Building Deed','Mine nna Baatto')}</option>
              <option value="Incoming Letter / ገቢ ደብዳቤ">${L(lang,'ገቢ ኦፊሴላዊ ደብዳቤ','Incoming Letter','Eino Sokka')}</option>
              <option value="Outgoing Letter / ወጪ ደብዳቤ">${L(lang,'ወጪ ኦፊሴላዊ ደብዳቤ','Outgoing Letter','Fultino Sokka')}</option>
              <option value="Audit Report / የኦዲት ሪፖርት">${L(lang,'የኦዲት / የስብሰባ ሰነድ','Audit / Legal Record','Odiite Sanade')}</option>
            </select>
            <input name="ref_no" placeholder="${L(lang,'የፋይል / ቁጥር (Ref No)','Ref Number','Kiiro')}" />
            <input type="file" name="doc" required />
          </div>
          <input name="notes" placeholder="${L(lang,'አጭር ማስታወሻ...','Notes...','Xawishsha...')}" />
          <button type="submit" class="btn-primary">⬆️ ${L(lang,'ሰነድ አስቀምጥ', 'Archive Document', 'Sanade Maareessi')}</button>
        </form>
      </div>
      <div class="adm-card"><div class="yaye-scroll-x"><table class="adm-table">
        <tr><th>${L(lang,'ቀን','Date','Barra')}</th><th>${L(lang,'ርዕስ & ቁጥር','Title & Ref','Umo')}</th><th>${L(lang,'ምድብ','Category','Gosa')}</th><th>${L(lang,'ፋይል','Download','Fushshi')}</th><th></th></tr>
        ${docs.length ? docs.map(d => `<tr><td>${esc(d.eth_date || String(d.created_at || '').slice(0, 10))}</td><td><strong>${esc(d.title)}</strong><br/><small>${esc(d.ref_no || '')} ${esc(d.notes || '')}</small></td><td><span class="yaye-pill yaye-pill-blue">${esc(d.category)}</span></td><td><a href="/files/${encodeURIComponent(d.doc_file)}" target="_blank" class="adm-btn-sm adm-btn-green">📥 ${L(lang,'ክፈት','Open','Fani')}</a></td><td><form method="POST" action="/secretary/documents/delete/${d.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td></tr>`).join('') : `<tr><td colspan="5">${L(lang,'የተቀመጠ ሰነድ የለም።','No archived documents yet.','Sanade dino.')}</td></tr>`}
      </table></div></div>`;
    res.send(renderLayout(req, { title: 'Document Vault', body }));
  });

  app.post('/secretary/documents/upload', requireRole('secretary', 'chairperson', 'treasurer', 'auditor'), upload.single('doc'), async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const fname = await saveFileToDb(req.file);
    if (fname) {
      const eth = getEthiopianNow();
      await q('INSERT INTO church_documents (title, category, ref_no, doc_file, notes, uploaded_by, eth_date) VALUES ($1,$2,$3,$4,$5,$6,$7)', [
        xss(req.body.title || 'Document'), xss(req.body.category || 'Official'), xss(req.body.ref_no || ''), fname, xss(req.body.notes || ''), req.session.user.full_name, eth.ethDateShort
      ]);
      await logActivity(req, 'ARCHIVE_DOCUMENT', req.body.title);
    }
    res.redirect(`/secretary/documents?saved=1&lang=${lang}`);
  });
  app.post('/secretary/documents/delete/:id', requireRole('secretary', 'chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('DELETE FROM church_documents WHERE id=$1', [req.params.id]);
    res.redirect(`/secretary/documents?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #9 ANNUAL PLAN & TASK KANBAN BOARD (/chairperson/plans)
  // ===========================================================================
  app.get('/chairperson/plans', requireRole('chairperson', 'secretary', 'treasurer', 'auditor', 'deacon', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const plans = await q('SELECT * FROM annual_plans ORDER BY id DESC LIMIT 60');
    const cols = [
      ['Planned', '📋 ' + L(lang, 'የታቀደ (Planned)', 'Planned', 'Mixxinoonni'), '#1e3a8a'],
      ['In Progress', '⚡ ' + L(lang, 'በሂደት ላይ (In Progress)', 'In Progress', 'Loosamanni No'), '#d97706'],
      ['Completed', '✅ ' + L(lang, 'የተጠናቀቀ (Completed)', 'Completed', 'Jeefamino'), '#15803d']
    ];
    const body = `
      ${eBar(req, '🎯 9. ' + L(lang, 'የዓመቱ ዕቅድና ሥራዎች ክትትል ቦርድ (Annual Plan Kanban)', 'Annual Plan & Task Kanban Board', 'Diru Mixo nna Loosu Harunsa'), '/chairperson', lang)}
      <div class="adm-card">
        <h3 style="margin-top:0;">+ ${L(lang, 'አዲስ ዕቅድ / ተግባር ጨምር', 'Add Annual Goal / Task', 'Haaro Mixo Ledi')}</h3>
        <form method="POST" action="/chairperson/plans/add?lang=${lang}">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">
            <input name="title" placeholder="${L(lang,'የዕቅዱ ርዕስ *','Goal / Task Title *','Mixote Umo *')}" required />
            <input name="department" placeholder="${L(lang,'ክፍል (ወንጌል/ሕንጻ/ወጣቶች)','Department','Kifle')}" />
            <input name="owner_name" placeholder="${L(lang,'ኃላፊ ስም','Owner','Massagaanchu')}" />
            <input name="target_date" placeholder="${L(lang,'የማጠናቀቂያ ቀን','Target Date','Jeefo Barra')}" />
            <select name="status"><option value="Planned">Planned</option><option value="In Progress">In Progress</option><option value="Completed">Completed</option></select>
          </div>
          <button type="submit" class="btn-primary">+ ${L(lang,'ዕቅድ መዝግብ','Add to Board','Ledi')}</button>
        </form>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;">
        ${cols.map(([st, lbl, clr]) => {
          const list = plans.filter(p => p.status === st);
          return `<div class="adm-card" style="border-top:5px solid ${clr} !important;">
            <h3 style="color:${clr};">${lbl} (${list.length})</h3>
            ${list.length ? list.map(p => `
              <div style="border:1px solid rgba(148,163,184,0.35);border-radius:12px;padding:12px;margin-bottom:10px;background:rgba(248,250,252,0.85);">
                <strong>${esc(p.title)}</strong><br/>
                <small>${esc(p.department || '-')} • 👤 ${esc(p.owner_name || '-')} • 📅 ${esc(p.target_date || '-')}</small>
                <div class="adm-bar-bg"><div class="adm-bar-fill" style="width:${p.progress || 0}%;background:${clr};"></div></div>
                <form method="POST" action="/chairperson/plans/update/${p.id}?lang=${lang}" style="display:flex;gap:4px;margin-top:8px;flex-wrap:wrap;align-items:center;">
                  <input type="number" name="progress" value="${p.progress || 0}" min="0" max="100" style="width:58px;padding:3px;margin:0;" />%
                  <select name="status" style="width:auto;padding:3px;margin:0;font-size:0.75rem;"><option value="Planned" ${p.status === 'Planned' ? 'selected' : ''}>Planned</option><option value="In Progress" ${p.status === 'In Progress' ? 'selected' : ''}>In Progress</option><option value="Completed" ${p.status === 'Completed' ? 'selected' : ''}>Completed</option></select>
                  <button class="adm-btn-sm adm-btn-green">Save</button>
                </form>
              </div>`).join('') : `<small>-</small>`}
          </div>`;
        }).join('')}
      </div>`;
    res.send(renderLayout(req, { title: 'Annual Plan Board', body }));
  });

  app.post('/chairperson/plans/add', requireRole('chairperson', 'secretary', 'treasurer', 'auditor', 'deacon', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const st = xss(req.body.status || 'Planned');
    const prog = st === 'Completed' ? 100 : (st === 'In Progress' ? 40 : 0);
    await q('INSERT INTO annual_plans (title, department, owner_name, target_date, progress, status, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7)', [
      xss(req.body.title || ''), xss(req.body.department || ''), xss(req.body.owner_name || ''), xss(req.body.target_date || ''), prog, st, req.session.user.full_name
    ]);
    res.redirect(`/chairperson/plans?saved=1&lang=${lang}`);
  });
  app.post('/chairperson/plans/update/:id', requireRole('chairperson', 'secretary', 'treasurer', 'auditor', 'deacon', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('UPDATE annual_plans SET progress=$1, status=$2 WHERE id=$3', [Math.min(100, Math.max(0, parseInt(req.body.progress, 10) || 0)), xss(req.body.status || 'Planned'), req.params.id]);
    res.redirect(`/chairperson/plans?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #10 BULK A4 ID SHEET PRINTER (/secretary/id-cards/bulk-print) — Secretary ONLY
  // ===========================================================================
  app.get('/secretary/id-cards/bulk-print', requireRole('secretary', 'chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const group = String(req.query.group || 'members');
    const host = `${req.protocol}://${req.get('host')}`;
    let cards = [];
    if (group === 'leaders') {
      cards = await q("SELECT card_code AS code, full_name, role_title AS ministry, '' AS cell_group, phone, photo_file, 'leader' AS tier FROM official_id_cards WHERE tier='leader' ORDER BY id ASC LIMIT 8");
    } else if (group === 'deacons') {
      cards = await q("SELECT card_code AS code, full_name, role_title AS ministry, '' AS cell_group, phone, photo_file, 'deacon' AS tier FROM official_id_cards WHERE tier='deacon' ORDER BY id DESC LIMIT 12");
    } else {
      cards = await q("SELECT member_code AS code, full_name, ministry, cell_group, phone, photo_file, 'member' AS tier FROM members WHERE status='Active' ORDER BY id DESC LIMIT 12");
    }

    const cardTile = (c) => {
      const grad = c.tier === 'leader' ? 'linear-gradient(115deg,#07142b,#172554,#d97706)' : (c.tier === 'deacon' ? 'linear-gradient(115deg,#064e3b,#047857,#d97706)' : 'linear-gradient(112deg,#1e40af,#2563eb,#b45309)');
      const border = c.tier === 'leader' ? '#d4af37' : (c.tier === 'deacon' ? '#059669' : '#f59e0b');
      const badge = c.tier === 'leader' ? '👑 LEADER ID' : (c.tier === 'deacon' ? '🧺 DEACON ID' : 'MEMBER ID');
      const photo = c.photo_file ? `/files/${encodeURIComponent(c.photo_file)}` : '/logo.png';
      const qr = `/qr.png?d=${encodeURIComponent(`${host}/verify-member/${c.code}`)}`;
      return `
        <div class="b-card" style="border:2px solid ${border};">
          <div style="display:flex;height:5px;"><span style="flex:1;background:#15803d;"></span><span style="flex:1;background:#facc15;"></span><span style="flex:1;background:#dc2626;"></span></div>
          <div style="background:${grad};color:#fff;padding:7px 9px;display:flex;align-items:center;justify-content:space-between;gap:6px;">
            <img src="/logo.png" style="width:32px;height:32px;border-radius:50%;background:#fff;border:1.5px solid #fef08a;" onerror="this.style.display='none'" />
            <div style="flex:1;line-height:1.15;text-align:left;"><div style="font-size:0.65rem;font-weight:800;">የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን</div><div style="font-size:0.5rem;color:#fef08a;">YAYE LOCAL CHURCH</div></div>
            <span style="background:#fef3c7;color:#0b192c;padding:2px 6px;border-radius:999px;font-size:0.5rem;font-weight:900;">${badge}</span>
          </div>
          <div style="display:flex;align-items:center;gap:9px;padding:9px;background:#fff;">
            <img src="${photo}" style="width:66px;height:80px;border-radius:8px;object-fit:cover;border:2px solid ${border};flex-shrink:0;" />
            <div style="flex:1;text-align:left;min-width:0;line-height:1.35;">
              <div style="font-size:0.78rem;font-weight:800;color:#0b192c;">${esc(c.full_name)}</div>
              <div style="font-size:0.65rem;font-weight:800;color:#b45309;">ID: ${esc(c.code)}</div>
              <div style="font-size:0.62rem;">${esc(c.ministry || '-')} ${c.cell_group ? '• ' + esc(c.cell_group) : ''}</div>
              <div style="font-size:0.62rem;">📞 ${esc(c.phone || '-')}</div>
            </div>
            <img src="${qr}" style="width:52px;height:52px;border:1px solid #cbd5e1;padding:2px;border-radius:6px;flex-shrink:0;" />
          </div>
          <div style="background:#0b1730;color:#fde68a;font-size:0.54rem;font-weight:700;padding:4px 9px;display:flex;justify-content:space-between;">
            <span>Property of Yaye Local Church</span><span>OFFICIAL ID</span>
          </div>
        </div>`;
    };

    res.send(`<!DOCTYPE html>
<html lang="${lang}"><head><meta charset="UTF-8" /><title>Bulk A4 ID Sheet</title>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Ethiopic:wght@400;700;800&display=swap" rel="stylesheet">
<style>
  body{font-family:'Noto Sans Ethiopic',sans-serif;background:#e2e8f0;padding:16px;margin:0;}
  .sheet{max-width:210mm;margin:0 auto;background:#fff;padding:10mm;display:grid;grid-template-columns:1fr 1fr;gap:8mm;box-sizing:border-box;box-shadow:0 12px 30px rgba(0,0,0,0.15);}
  .b-card{border-radius:12px;overflow:hidden;page-break-inside:avoid;break-inside:avoid;}
  @media print{ @page{size:A4 portrait;margin:6mm;} body{background:#fff;padding:0;} .no-print{display:none!important;} .sheet{box-shadow:none;padding:0;} .b-card{-webkit-print-color-adjust:exact;print-color-adjust:exact;} }
</style>
</head><body>
  <div class="no-print" style="max-width:210mm;margin:0 auto 12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;background:#0b192c;color:#fff;padding:10px 14px;border-radius:12px;">
    <strong>🖨️ ${L(lang,'በአንድ A4 ወረቀት ብዙ ID ማተሚያ (Bulk A4 Sheet)','Bulk A4 ID Card Sheet Printer','A4 Woraqata ID Attama')}</strong>
    <a href="/secretary/id-cards/bulk-print?group=leaders&lang=${lang}" style="color:#fde047;font-weight:700;">👑 7 Leaders</a>
    <a href="/secretary/id-cards/bulk-print?group=deacons&lang=${lang}" style="color:#6ee7b7;font-weight:700;">🧺 Deacons</a>
    <a href="/secretary/id-cards/bulk-print?group=members&lang=${lang}" style="color:#93c5fd;font-weight:700;">🪪 Members</a>
    <button onclick="window.print()" style="margin-left:auto;background:#15803d;color:#fff;border:none;padding:7px 16px;border-radius:999px;font-weight:800;cursor:pointer;">🖨️ Print A4 / PDF</button>
    <a href="/secretary/id-cards?lang=${lang}" style="color:#fff;">&larr; ID Studio</a>
  </div>
  <div class="sheet">${cards.length ? cards.map(cardTile).join('') : '<div style="grid-column:1/-1;text-align:center;padding:30px;">No ID cards found in this category.</div>'}</div>
</body></html>`);
  });

  // ===========================================================================
  // #11 PRE-MARITAL & WEDDING REGISTRY (/elders/weddings)
  // ===========================================================================
  app.get('/elders/weddings', requireRole('elders', 'secretary', 'chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const rows = await q('SELECT * FROM wedding_registry ORDER BY id DESC LIMIT 50');
    const body = `
      ${eBar(req, '💍 11. ' + L(lang, 'የቅድመ-ጋብቻ ትምህርትና የሠርግ መዝገብ (Wedding Registry)', 'Pre-Marital Counseling & Wedding Registry', 'Adhamate Roso nna Borro'), '/elders', lang)}
      <div class="adm-card">
        <form method="POST" action="/elders/weddings/add?lang=${lang}" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">
          <input name="groom_name" placeholder="${L(lang,'የሙሽራው (ወንድ) ስም *','Groom Full Name *','Adhamaanchu (Labbaa) *')}" required />
          <input name="bride_name" placeholder="${L(lang,'የሙሽሪት (ሴት) ስም *','Bride Full Name *','Adhamanchu (Meento) *')}" required />
          <input name="phone" placeholder="${L(lang,'ስልክ','Phone','Bilbila')}" />
          <input name="wedding_date" placeholder="${L(lang,'የሠርግ ቀን','Wedding Date','Adhamate Barra')}" />
          <input name="officiant" placeholder="${L(lang,'ጋብቻውን የሚፈጽም መጋቢ/ሽማግሌ','Officiating Minister','Cimeessa')}" />
          <button type="submit" class="btn-primary">+ ${L(lang,'ጥንዶችን መዝግብ','Register Couple','Borreessi')}</button>
        </form>
      </div>
      <div class="adm-card"><div class="yaye-scroll-x"><table class="adm-table">
        <tr><th>${L(lang,'ሙሽራው & ሙሽሪት','Couple','Adhamaano')}</th><th>${L(lang,'የሠርግ ቀን','Wedding Date','Barra')}</th><th>${L(lang,'የምክር ክፍለ ጊዜ (ከ6)','Counseling (1–6)','Amaale')}</th><th>${L(lang,'ሰርተፊኬት','Certificate','Sartifikeete')}</th></tr>
        ${rows.length ? rows.map(w => `
          <tr>
            <td><strong>${esc(w.groom_name)} &amp; ${esc(w.bride_name)}</strong><br/><small>📞 ${esc(w.phone || '-')} • ${esc(w.officiant || '')}</small></td>
            <td>${esc(w.wedding_date || '-')}</td>
            <td>
              <form method="POST" action="/elders/weddings/update/${w.id}?lang=${lang}" style="display:flex;gap:4px;margin:0;align-items:center;">
                <input type="number" name="sessions_done" value="${w.sessions_done || 1}" min="0" max="6" style="width:52px;padding:3px;margin:0;" />/6
                <select name="status" style="width:auto;padding:3px;margin:0;"><option value="Counseling" ${w.status === 'Counseling' ? 'selected' : ''}>Counseling</option><option value="Approved" ${w.status === 'Approved' ? 'selected' : ''}>Approved</option><option value="Married" ${w.status === 'Married' ? 'selected' : ''}>Married</option></select>
                <button class="adm-btn-sm adm-btn-green">Save</button>
              </form>
            </td>
            <td><a href="/certificate?name=${encodeURIComponent(w.groom_name + ' & ' + w.bride_name)}&type=${encodeURIComponent('የቅዱስ ጋብቻ የምስክር ወረቀት')}&lang=${lang}" class="adm-btn-sm adm-btn-amber">📜 ${L(lang,'የጋብቻ ሰርተፊኬት','Marriage Cert','Sartifikeete')}</a></td>
          </tr>`).join('') : `<tr><td colspan="4">-</td></tr>`}
      </table></div></div>`;
    res.send(renderLayout(req, { title: 'Wedding Registry', body }));
  });
  app.post('/elders/weddings/add', requireRole('elders', 'secretary', 'chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('INSERT INTO wedding_registry (groom_name, bride_name, phone, wedding_date, officiant) VALUES ($1,$2,$3,$4,$5)', [
      xss(req.body.groom_name || ''), xss(req.body.bride_name || ''), xss(req.body.phone || ''), xss(req.body.wedding_date || ''), xss(req.body.officiant || '')
    ]);
    res.redirect(`/elders/weddings?saved=1&lang=${lang}`);
  });
  app.post('/elders/weddings/update/:id', requireRole('elders', 'secretary', 'chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('UPDATE wedding_registry SET sessions_done=$1, status=$2 WHERE id=$3', [parseInt(req.body.sessions_done, 10) || 1, xss(req.body.status || 'Counseling'), req.params.id]);
    res.redirect(`/elders/weddings?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #12 EVANGELISM & NEW CONVERTS TRACKER (/elders/converts)
  // ===========================================================================
  app.get('/elders/converts', requireRole('elders', 'secretary', 'chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const rows = await q('SELECT * FROM new_converts ORDER BY id DESC LIMIT 80');
    const body = `
      ${eBar(req, '✝️ 12. ' + L(lang, 'የወንጌል ስርጭትና አዲስ አማኞች ክትትል (New Converts)', 'Evangelism & New Converts Tracker', 'Wongela Lallawa nna Haaro Amma\'naano'), '/elders', lang)}
      <div class="adm-card">
        <form method="POST" action="/elders/converts/add?lang=${lang}" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">
          <input name="full_name" placeholder="${L(lang,'የአዲሱ አማኝ ስም *','New Believer Name *','Haaro Amma\'naanchu *')}" required />
          <input name="phone" placeholder="${L(lang,'ስልክ','Phone','Bilbila')}" />
          <input name="location" placeholder="${L(lang,'ሰፈር / አድራሻ','Location','Darga')}" />
          <input name="outreach_event" placeholder="${L(lang,'የተቀበለበት ፕሮግራም','Outreach / Service','Prograame')}" />
          <input name="mentor_name" placeholder="${L(lang,'ተከታታይ ሽማግሌ / አስተማሪ','Assigned Mentor','Harunsaanchu')}" />
          <button type="submit" class="btn-success">+ ${L(lang,'መዝግብ','Add Convert','Borreessi')}</button>
        </form>
      </div>
      <div class="adm-card"><div class="yaye-scroll-x"><table class="adm-table">
        <tr><th>${L(lang,'ቀን','Date','Barra')}</th><th>${L(lang,'ስም & ስልክ','Name & Phone','Su\'ma')}</th><th>${L(lang,'ፕሮግራም','Outreach','Prograame')}</th><th>${L(lang,'ተከታታይ & ሁኔታ','Mentor & Status','Harunsa & Gara')}</th></tr>
        ${rows.length ? rows.map(c => `
          <tr>
            <td>${esc(c.eth_date || String(c.created_at || '').slice(0, 10))}</td>
            <td><strong>${esc(c.full_name)}</strong><br/><small>📞 ${esc(c.phone || '-')} • ${esc(c.location || '')}</small></td>
            <td>${esc(c.outreach_event || '-')}</td>
            <td>
              <form method="POST" action="/elders/converts/update/${c.id}?lang=${lang}" style="display:flex;gap:4px;margin:0;flex-wrap:wrap;">
                <input name="mentor_name" value="${esc(c.mentor_name || '')}" placeholder="Mentor" style="width:105px;padding:3px;margin:0;" />
                <select name="status" style="width:auto;padding:3px;margin:0;"><option value="New Convert" ${c.status === 'New Convert' ? 'selected' : ''}>New Convert</option><option value="Contacted" ${c.status === 'Contacted' ? 'selected' : ''}>Contacted</option><option value="In Class" ${c.status === 'In Class' ? 'selected' : ''}>In Class</option><option value="Established" ${c.status === 'Established' ? 'selected' : ''}>Established</option></select>
                <button class="adm-btn-sm adm-btn-blue">Save</button>
              </form>
            </td>
          </tr>`).join('') : `<tr><td colspan="4">-</td></tr>`}
      </table></div></div>`;
    res.send(renderLayout(req, { title: 'New Converts Tracker', body }));
  });
  app.post('/elders/converts/add', requireRole('elders', 'secretary', 'chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    const eth = getEthiopianNow();
    await q('INSERT INTO new_converts (full_name, phone, location, outreach_event, mentor_name, eth_date) VALUES ($1,$2,$3,$4,$5,$6)', [
      xss(req.body.full_name || ''), xss(req.body.phone || ''), xss(req.body.location || ''), xss(req.body.outreach_event || ''), xss(req.body.mentor_name || ''), eth.ethDateShort
    ]);
    res.redirect(`/elders/converts?saved=1&lang=${lang}`);
  });
  app.post('/elders/converts/update/:id', requireRole('elders', 'secretary', 'chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('UPDATE new_converts SET mentor_name=$1, status=$2 WHERE id=$3', [xss(req.body.mentor_name || ''), xss(req.body.status || 'Contacted'), req.params.id]);
    res.redirect(`/elders/converts?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #13 CHOIR MANAGEMENT MODULE (/secretary/choir)
  // ===========================================================================
  app.get('/secretary/choir', requireRole('secretary', 'deacon', 'chairperson', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const rows = await q('SELECT * FROM choir_records ORDER BY id DESC LIMIT 60');
    const body = `
      ${eBar(req, '🎼 13. ' + L(lang, 'የመዘምራን አስተዳደር፣ ዝማሬ ፕሮግራምና ልብስ ርክክብ (Choir Module)', 'Choir Schedule & Robe Inventory Manager', 'Faarsaanote Gashshoote'), '/secretary', lang)}
      <div class="adm-card">
        <form method="POST" action="/secretary/choir/add?lang=${lang}" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">
          <select name="record_type">
            <option value="Song Schedule">🎵 ${L(lang,'የሳምንቱ ዝማሬ መርሃ-ግብር','Weekly Song Schedule','Faarso Prograame')}</option>
            <option value="Choir Robe">👘 ${L(lang,'የመዘምራን ልብስ ርክክብ (Robe)','Choir Robe Checkout','Uddano Borro')}</option>
            <option value="Rehearsal">📅 ${L(lang,'የልምምድ ክትትል','Rehearsal Note','Rosso')}</option>
          </select>
          <input name="choir_group" placeholder="${L(lang,'የመዘምራን ቡድን (ዋና / ወጣቶች) *','Choir Group *','Faarsaanote Gaamo *')}" required />
          <input name="item_title" placeholder="${L(lang,'መዝሙር / ልብስ ቁጥር / ርዕስ *','Song / Robe No / Title *','Umo *')}" required />
          <input name="assigned_person" placeholder="${L(lang,'መሪ / የተረከበው ስም','Assigned Member','Adhinohu')}" />
          <input name="schedule_date" placeholder="${L(lang,'ቀን','Date','Barra')}" />
          <button type="submit" class="btn-primary">+ ${L(lang,'መዝግብ','Add Record','Borreessi')}</button>
        </form>
      </div>
      <div class="adm-card"><div class="yaye-scroll-x"><table class="adm-table">
        <tr><th>${L(lang,'ዓይነት','Type','Dana')}</th><th>${L(lang,'ቡድን','Group','Gaamo')}</th><th>${L(lang,'ዝርዝር','Item / Song','Tirto')}</th><th>${L(lang,'ኃላፊ/ተረካቢ','Member','Miila')}</th><th>${L(lang,'ቀን','Date','Barra')}</th><th></th></tr>
        ${rows.length ? rows.map(r => `<tr><td><span class="yaye-pill yaye-pill-blue">${esc(r.record_type)}</span></td><td><strong>${esc(r.choir_group)}</strong></td><td>${esc(r.item_title)}</td><td>${esc(r.assigned_person || '-')}</td><td>${esc(r.schedule_date || '-')}</td><td><form method="POST" action="/secretary/choir/delete/${r.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td></tr>`).join('') : `<tr><td colspan="6">-</td></tr>`}
      </table></div></div>`;
    res.send(renderLayout(req, { title: 'Choir Management', body }));
  });
  app.post('/secretary/choir/add', requireRole('secretary', 'deacon', 'chairperson', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('INSERT INTO choir_records (record_type, choir_group, item_title, assigned_person, schedule_date) VALUES ($1,$2,$3,$4,$5)', [
      xss(req.body.record_type || 'Song Schedule'), xss(req.body.choir_group || ''), xss(req.body.item_title || ''), xss(req.body.assigned_person || ''), xss(req.body.schedule_date || '')
    ]);
    res.redirect(`/secretary/choir?saved=1&lang=${lang}`);
  });
  app.post('/secretary/choir/delete/:id', requireRole('secretary', 'deacon', 'chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('DELETE FROM choir_records WHERE id=$1', [req.params.id]);
    res.redirect(`/secretary/choir?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #14 DIGITAL E-BOOKS & STUDY MODULES LIBRARY (/library)
  // ===========================================================================
  app.get('/library', async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const books = await q('SELECT * FROM study_library ORDER BY id DESC LIMIT 50');
    const staffForm = hasRole(req, 'chairperson', 'secretary', 'treasurer', 'auditor', 'deacon', 'elders') ? `
      <div class="p-card">
        <h3 style="margin-top:0;">⬆️ ${L(lang, 'አዲስ መጽሐፍ / የጥናት ማስታወሻ ጫን (Staff)', 'Upload E-Book / Study Guide', 'Haaro Maxaafa Fe\'i')}</h3>
        <form method="POST" action="/library/upload?lang=${lang}" enctype="multipart/form-data">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">
            <input name="title" placeholder="${L(lang,'የመጽሐፉ / ትምህርቱ ርዕስ *','Book / Module Title *','Maxaafu Umo *')}" required />
            <input name="author" placeholder="${L(lang,'ደራሲ / አዘጋጅ','Author / Teacher','Borreessaanchu')}" />
            <select name="category"><option value="Bible Study">Bible Study / የመጽሐፍ ቅዱስ ጥናት</option><option value="Discipleship">Discipleship / ደቀመዝሙርነት</option><option value="Sunday School">Sunday School / ሰንበት ት/ቤት</option><option value="Leadership">Leadership / አመራር</option></select>
            <select name="language"><option value="አማርኛ">አማርኛ</option><option value="English">English</option><option value="Sidaamu Afoo">Sidaamu Afoo</option></select>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;">
            <input name="external_url" placeholder="${L(lang,'የማውረጃ ሊንክ (Optional)','External Link (Optional)','Linke')}" />
            <input type="file" name="ebook" accept=".pdf,.doc,.docx,.ppt,.pptx,image/*" />
          </div>
          <input name="description" placeholder="${L(lang,'አጭር መግለጫ...','Short Description...','Tirto...')}" />
          <button type="submit" class="btn-primary">📚 ${L(lang,'ቤተ-መጻሕፍት ውስጥ ጨምር','Publish to Library','Fushshi')}</button>
        </form>
      </div>` : '';

    const body = `
      ${eBar(req, '📚 14. ' + L(lang, 'የዲጂታል መጻሕፍትና የጥናት ማውረጃ ቤተ-መጻሕፍት (E-Books Library)', 'Digital E-Books & Study Modules Library', 'Dijitaale Maxaaffa nna Roso Ga\'re'), '/public-hub', lang)}
      ${staffForm}
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:14px;">
        ${books.length ? books.map(b => `
          <div class="p-card">
            <span class="yaye-pill yaye-pill-blue">${esc(b.category)}</span> <span class="yaye-pill yaye-pill-gold">${esc(b.language)}</span>
            <h3 style="margin:8px 0 4px;">📖 ${esc(b.title)}</h3>
            <div style="font-size:0.82rem;color:#64748b;margin-bottom:8px;">✍️ ${esc(b.author || 'Yaye Church')}</div>
            <p style="font-size:0.86rem;line-height:1.5;">${esc(b.description || '')}</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
              ${b.file_name ? `<a href="/files/${encodeURIComponent(b.file_name)}" target="_blank" class="btn-success" style="text-decoration:none;font-size:0.8rem;">⬇️ ${L(lang,'አውርድ (Download)','Download File','Fushshi')}</a>` : ''}
              ${b.external_url ? `<a href="${esc(b.external_url)}" target="_blank" rel="noopener" class="btn-primary" style="text-decoration:none;font-size:0.8rem;">🔗 ${L(lang,'ክፈት','Open Link','Fani')}</a>` : ''}
            </div>
          </div>`).join('') : `<div class="p-card">${L(lang, 'እስካሁን የተጫነ መጽሐፍ የለም — ጸሐፊው ወይም ሽማግሌዎች ሲጭኑ እዚህ ይታያል።', 'No study guides uploaded yet.', 'Xa geeshsha maxaafu dino.')}</div>`}
      </div>`;
    res.send(renderLayout(req, { title: 'Digital Library', body }));
  });

  app.post('/library/upload', requireRole('chairperson', 'secretary', 'treasurer', 'auditor', 'deacon', 'elders'), upload.single('ebook'), async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const fname = await saveFileToDb(req.file);
    await q('INSERT INTO study_library (title, author, category, language, file_name, external_url, description, uploaded_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)', [
      xss(req.body.title || ''), xss(req.body.author || ''), xss(req.body.category || 'Bible Study'), xss(req.body.language || 'አማርኛ'),
      fname, xss(req.body.external_url || ''), xss(req.body.description || ''), req.session.user.full_name
    ]);
    res.redirect(`/library?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #15 CARE & SUPPORT COORDINATOR (/elders/care — Sickness, Birth, Bereavement)
  // ===========================================================================
  app.get('/elders/care', requireRole('elders', 'deacon', 'chairperson', 'secretary'), async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const rows = await q('SELECT * FROM care_support ORDER BY id DESC LIMIT 50');
    const body = `
      ${eBar(req, '🤝 15. ' + L(lang, 'የሕመም፣ ወሊድ እና ሐዘን መረዳጃ ማስተባበሪያ (Care Coordinator)', 'Sickness, Birth & Bereavement Care Coordinator', 'Xisso, Ilama nna Wi\'la Kaa\'lo'), '/elders', lang)}
      <div class="adm-card">
        <form method="POST" action="/elders/care/add?lang=${lang}" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">
          <input name="member_name" placeholder="${L(lang,'የአባሉ / ቤተሰቡ ስም *','Member / Family Name *','Miilu / Maate *')}" required />
          <input name="phone" placeholder="${L(lang,'ስልክ','Phone','Bilbila')}" />
          <select name="care_type">
            <option value="Sickness / ሕመም">🏥 ${L(lang,'ሕመም / ሆስፒታል ጉብኝት','Sickness / Hospital','Xisso')}</option>
            <option value="New Baby / ወሊድ">👶 ${L(lang,'ወሊድ / አዲስ ሕፃን','New Baby / Maternity','Ilama')}</option>
            <option value="Bereavement / ሐዘን">🕊️ ${L(lang,'ሐዘን / መጽናናት','Bereavement / Condolence','Wi\'la')}</option>
          </select>
          <input name="visit_team" placeholder="${L(lang,'የተመደበ የጉብኝት ቡድን','Assigned Visit Team','Daawwanno Gaamo')}" />
          <input name="support_given" placeholder="${L(lang,'የተደረገ ድጋፍ / ጸሎት','Support Provided','Kaa\'lo')}" />
          <button type="submit" class="btn-primary">+ ${L(lang,'መዝግብ','Add Case','Borreessi')}</button>
        </form>
      </div>
      <div class="adm-card"><div class="yaye-scroll-x"><table class="adm-table">
        <tr><th>${L(lang,'ቀን','Date','Barra')}</th><th>${L(lang,'አባል & ዓይነት','Member & Care Type','Miila & Gosa')}</th><th>${L(lang,'ቡድን & ድጋፍ','Team & Support','Gaamo & Kaa\'lo')}</th><th>${L(lang,'ሁኔታ','Status','Gara')}</th></tr>
        ${rows.length ? rows.map(c => `
          <tr>
            <td>${esc(c.eth_date || String(c.created_at || '').slice(0, 10))}</td>
            <td><strong>${esc(c.member_name)}</strong> (${esc(c.phone || '-')})<br/><span class="yaye-pill yaye-pill-gold">${esc(c.care_type)}</span></td>
            <td>👥 ${esc(c.visit_team || '-')}<br/><small>${esc(c.support_given || '')}</small></td>
            <td>
              <form method="POST" action="/elders/care/status/${c.id}?lang=${lang}" style="display:flex;gap:4px;margin:0;">
                <select name="status" style="width:auto;padding:3px;margin:0;"><option value="Active" ${c.status === 'Active' ? 'selected' : ''}>Active</option><option value="Visited" ${c.status === 'Visited' ? 'selected' : ''}>Visited</option><option value="Completed" ${c.status === 'Completed' ? 'selected' : ''}>Completed</option></select>
                <button class="adm-btn-sm adm-btn-green">OK</button>
              </form>
            </td>
          </tr>`).join('') : `<tr><td colspan="4">-</td></tr>`}
      </table></div></div>`;
    res.send(renderLayout(req, { title: 'Care & Support', body }));
  });
  app.post('/elders/care/add', requireRole('elders', 'deacon', 'chairperson', 'secretary'), async (req, res) => {
    const lang = getActiveLang(req);
    const eth = getEthiopianNow();
    await q('INSERT INTO care_support (member_name, phone, care_type, visit_team, support_given, eth_date) VALUES ($1,$2,$3,$4,$5,$6)', [
      xss(req.body.member_name || ''), xss(req.body.phone || ''), xss(req.body.care_type || ''), xss(req.body.visit_team || ''), xss(req.body.support_given || ''), eth.ethDateShort
    ]);
    res.redirect(`/elders/care?saved=1&lang=${lang}`);
  });
  app.post('/elders/care/status/:id', requireRole('elders', 'deacon', 'chairperson', 'secretary'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('UPDATE care_support SET status=$1 WHERE id=$2', [xss(req.body.status || 'Visited'), req.params.id]);
    res.redirect(`/elders/care?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #16 GLOBAL SMART SEARCH BAR (/admin/search — Across All Church Tables)
  // ===========================================================================
  app.get('/admin/search', requireRole('chairperson', 'secretary', 'treasurer', 'auditor', 'deacon', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const term = String(req.query.q || '').trim();
    let resMembers = [], resFamilies = [], resFinance = [], resMinutes = [], resDocs = [], resAnn = [];

    if (term.length >= 2) {
      const like = `%${term}%`;
      resMembers = await q('SELECT member_code, full_name, phone, ministry, cell_group FROM members WHERE full_name ILIKE $1 OR phone ILIKE $1 OR member_code ILIKE $1 OR cell_group ILIKE $1 LIMIT 20', [like]);
      resFamilies = await q('SELECT family_code, head_name, spouse_name, phone, ketena FROM families WHERE head_name ILIKE $1 OR spouse_name ILIKE $1 OR phone ILIKE $1 LIMIT 15', [like]);
      resFinance = await q('SELECT id, tx_type, category, amount, payer_or_payee, eth_date FROM finance_records WHERE category ILIKE $1 OR payer_or_payee ILIKE $1 OR reference_no ILIKE $1 ORDER BY id DESC LIMIT 15', [like]);
      resMinutes = await q('SELECT meeting_date, title, decisions, status FROM meeting_minutes WHERE title ILIKE $1 OR decisions ILIKE $1 ORDER BY id DESC LIMIT 10', [like]);
      resDocs = await q('SELECT title, category, doc_file, eth_date FROM church_documents WHERE title ILIKE $1 OR notes ILIKE $1 ORDER BY id DESC LIMIT 10', [like]);
      resAnn = await q('SELECT title, event_date, body FROM announcements WHERE title ILIKE $1 OR body ILIKE $1 ORDER BY id DESC LIMIT 10', [like]);
    }

    const body = `
      ${eBar(req, '🔎 16. ' + L(lang, 'ሁለገብ ፈጣን ፍለጋ (Global Smart Search)', 'Global Smart Search Across All Records', 'Xaphooma Rakkino Hasa'), '/' + req.session.user.role, lang)}
      <div class="adm-card">
        <form method="GET" action="/admin/search" style="display:flex;gap:8px;flex-wrap:wrap;">
          <input type="hidden" name="lang" value="${lang}" />
          <input name="q" value="${esc(term)}" placeholder="${L(lang, 'ስም፣ ስልክ፣ ID፣ የሂሳብ ምድብ፣ ቃለ-ጉባኤ ወይም ሰነድ ይጻፉ...', 'Type any name, phone, ID, finance category, minute or document...', 'Su\'ma, bilbila, ID woy sanade borreessi...')}" style="flex:1;min-width:200px;margin:0;" required />
          <button type="submit" class="btn-primary">🔎 ${L(lang, 'ፈልግ', 'Search All', 'Baala Hasi')}</button>
        </form>
      </div>
      ${term ? `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:14px;">
          <div class="adm-card"><h3 style="margin-top:0;">🪪 ${L(lang,'አባላት','Members','Miilla')} (${resMembers.length})</h3>${resMembers.length ? `<ul>${resMembers.map(m => `<li><strong>${esc(m.full_name)}</strong> (<code>${esc(m.member_code)}</code>) — ${esc(m.phone || '-')}</li>`).join('')}</ul>` : '<small>-</small>'}</div>
          <div class="adm-card"><h3 style="margin-top:0;">👨‍👩‍👧‍👦 ${L(lang,'ቤተሰቦች','Families','Maate')} (${resFamilies.length})</h3>${resFamilies.length ? `<ul>${resFamilies.map(f => `<li><strong>${esc(f.head_name)}</strong> (${esc(f.family_code)}) — ${esc(f.phone || '-')}</li>`).join('')}</ul>` : '<small>-</small>'}</div>
          <div class="adm-card"><h3 style="margin-top:0;">💰 ${L(lang,'ሂሳብ','Finance','Woxe')} (${resFinance.length})</h3>${resFinance.length ? `<ul>${resFinance.map(f => `<li>${esc(f.tx_type)} • ${esc(f.category)} — <strong>${money(f.amount)} ETB</strong> (${esc(f.payer_or_payee || '-')})</li>`).join('')}</ul>` : '<small>-</small>'}</div>
          <div class="adm-card"><h3 style="margin-top:0;">📝 ${L(lang,'ቃለ-ጉባኤ','Minutes','Qale-Gubae')} (${resMinutes.length})</h3>${resMinutes.length ? `<ul>${resMinutes.map(m => `<li><strong>${esc(m.title)}</strong>: ${esc(m.decisions)}</li>`).join('')}</ul>` : '<small>-</small>'}</div>
          <div class="adm-card"><h3 style="margin-top:0;">🗂️ ${L(lang,'ሰነዶች','Documents','Sanadoote')} (${resDocs.length})</h3>${resDocs.length ? `<ul>${resDocs.map(d => `<li><a href="/files/${encodeURIComponent(d.doc_file)}" target="_blank"><strong>${esc(d.title)}</strong></a> (${esc(d.category)})</li>`).join('')}</ul>` : '<small>-</small>'}</div>
          <div class="adm-card"><h3 style="margin-top:0;">📢 ${L(lang,'ማስታወቂያ','Announcements','Egensiissa')} (${resAnn.length})</h3>${resAnn.length ? `<ul>${resAnn.map(a => `<li><strong>${esc(a.title)}</strong> (${esc(a.event_date || '-')})</li>`).join('')}</ul>` : '<small>-</small>'}</div>
        </div>` : ''}`;
    res.send(renderLayout(req, { title: 'Global Smart Search', body }));
  });

  // ===========================================================================
  // #17 LOGIN SECURITY & INTRUSION ALERTS LOG (/chairperson/security)
  // ===========================================================================
  app.get('/chairperson/security', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const logs = await q('SELECT * FROM login_security_logs ORDER BY id DESC LIMIT 80');
    const failedCount = logs.filter(l => !l.success).length;
    const body = `
      ${eBar(req, '🛡️ 17. ' + L(lang, 'የደህንነትና የመግቢያ ታሪክ (Login Security & Intrusion Alerts)', 'Login Security Audit & Intrusion Alerts', 'Agarooshshu nna E\'ote Keeshsho'), '/chairperson', lang)}
      <div class="adm-card">
        <p style="margin:0;font-size:0.88rem;">🔔 ${L(lang, 'ማንኛውም መሪ ሲገባ ወይም 3+ ጊዜ የተሳሳተ ፓስወርድ ሲሞከር ወዲያውኑ ወደ ሊቀመንበሩ ቴሌግራም ማስጠንቀቂያ ይላካል።', 'Automatic Telegram alerts fire on every staff login and whenever 3+ failed password attempts occur from an IP.', 'Massagaanchu eino woy 3+ soorro paasworde wo\'naalanto yannara Telegramiinni kulanno.')} <strong>(${L(lang,'ያልተሳኩ ሙከራዎች','Failed Attempts','Fashalino')}: ${failedCount})</strong></p>
      </div>
      <div class="adm-card"><div class="yaye-scroll-x"><table class="adm-table">
        <tr><th>${L(lang,'የኢትዮጵያ ቀን & ሰዓት','Eth. Date & Time','Itiyophiyu Barrinna Saate')}</th><th>${L(lang,'ድርሻ','Role','Looso')}</th><th>Username</th><th>IP</th><th>${L(lang,'ውጤት','Status','Gara')}</th></tr>
        ${logs.length ? logs.map(l => `
          <tr style="${!l.success ? 'background:#fef2f2;' : ''}">
            <td><strong>${esc(l.eth_date || String(l.created_at || '').slice(0, 10))}</strong><br/><small>${esc(l.eth_time || '')}</small></td>
            <td>${esc(l.role || '-')}</td>
            <td><code>${esc(l.username || '-')}</code></td>
            <td><small>${esc(l.ip_address || '-')}</small></td>
            <td>${l.success ? '<span class="yaye-pill yaye-pill-green">✅ Success</span>' : `<span class="yaye-pill yaye-pill-red">🚨 Failed (${esc(l.reason || 'Invalid')})</span>`}</td>
          </tr>`).join('') : `<tr><td colspan="5">-</td></tr>`}
      </table></div></div>`;
    res.send(renderLayout(req, { title: 'Login Security', body }));
  });

  // ===========================================================================
  // #18 ONE-CLICK JSON BACKUP RESTORE (/chairperson/restore)
  // ===========================================================================
  app.get('/chairperson/restore', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    const msg = req.query.restored ? `<div style="background:#dcfce7;color:#166534;padding:12px;border-radius:10px;margin-bottom:14px;font-weight:700;">✅ ${L(lang, 'ባክአፕ መልሶ መጫን ተሳክቷል! የተመለሱ መዝገቦች:', 'Backup restored successfully! Restored rows:', 'Baakappe garunni higgino!')} <strong>${esc(req.query.restored)}</strong></div>` : '';
    const body = `
      ${eBar(req, '♻️ 18. ' + L(lang, 'የባክአፕ መልሶ መጫኛ (One-Click JSON Backup Restore)', 'One-Click JSON Backup Restore', 'JSON Baakappe Qolli'), '/chairperson', lang)}
      ${msg}
      <div class="adm-card">
        <h3 style="margin-top:0;">📤 ${L(lang, 'ቀደም ሲል ያወረዱትን .json ባክአፕ ፋይል መልሰው ይጫኑ', 'Upload a previously exported .json backup file to safely restore records', 'Alba fushshito JSON baakappe qolte fe\'i')}</h3>
        <p style="font-size:0.86rem;color:#475569;">${L(lang, 'ነባር መረጃዎችን ሳያጠፋ የጎደሉትን አባላት፣ ሂሳብ፣ ቃለ-ጉባኤ፣ ንብረት እና ማስታወቂያዎች በደህንነት ይመልሳል።', 'Safely merges missing members, finance, minutes, assets, announcements & ministries without duplicating existing entries.', 'Noo mashalaqqe dihunanno; baino borro calla qolanno.')}</p>
        <form method="POST" action="/chairperson/restore?lang=${lang}" enctype="multipart/form-data">
          <input type="file" name="backup_file" accept=".json,application/json" required />
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px;">
            <button type="submit" class="btn-success">♻️ ${L(lang, 'ባክአፑን መልሰህ ጫን (Restore Now)', 'Restore Backup Now', 'Baakappe Qolli')}</button>
            <a href="/chairperson/backup.json" class="btn-primary" style="text-decoration:none;">💾 ${L(lang, 'አዲስ ባክአፕ አውርድ', 'Download Fresh Backup', 'Haaro Baakappe Fushshi')}</a>
          </div>
        </form>
      </div>`;
    res.send(renderLayout(req, { title: 'Backup Restore', body }));
  });

  app.post('/chairperson/restore', requireRole('chairperson'), upload.single('backup_file'), async (req, res) => {
    const lang = getActiveLang(req);
    const fs = require('fs');
    let restored = 0;
    try {
      await entReady;
      if (req.file && req.file.path) {
        const raw = fs.readFileSync(req.file.path, 'utf-8');
        const data = JSON.parse(raw);
        const allowTables = {
          members: ['member_code', 'full_name', 'gender', 'phone', 'address', 'ministry', 'cell_group', 'status'],
          bank_accounts: ['bank_name', 'account_name', 'account_number', 'is_active'],
          announcements: ['title', 'body', 'category', 'event_date', 'created_by'],
          church_assets: ['asset_code', 'item_name', 'quantity', 'condition', 'assigned_to'],
          meeting_minutes: ['committee', 'title', 'decisions', 'action_owner', 'status', 'created_by'],
          families: ['family_code', 'head_name', 'spouse_name', 'children_names', 'members_count', 'phone', 'ketena'],
          cell_groups: ['group_name', 'leader_name', 'leader_phone', 'meeting_day', 'location'],
          hymns: ['hymn_no', 'title', 'language', 'choir_group', 'lyrics']
        };
        for (const [tbl, cols] of Object.entries(allowTables)) {
          if (!Array.isArray(data[tbl])) continue;
          for (const row of data[tbl]) {
            try {
              const vals = cols.map(c => (typeof row[c] !== 'undefined' ? row[c] : null));
              const ph = cols.map((_, i) => `$${i + 1}`).join(',');
              await q(`INSERT INTO ${tbl} (${cols.join(',')}) VALUES (${ph}) ON CONFLICT DO NOTHING`, vals);
              restored++;
            } catch (_) {}
          }
        }
        await logActivity(req, 'BACKUP_RESTORE', `Restored ${restored} rows from JSON`);
      }
    } catch (err) { console.error('[Restore Error]', err.message); }
    res.redirect(`/chairperson/restore?restored=${restored}&lang=${lang}`);
  });

  // ===========================================================================
  // #19 SMART 3-LANGUAGE BROADCAST TEMPLATES (/secretary/templates)
  // ===========================================================================
  app.get('/secretary/templates', requireRole('chairperson', 'secretary', 'treasurer', 'auditor', 'deacon', 'elders'), (req, res) => {
    const lang = getActiveLang(req);
    const templates = [
      {
        title: L(lang, '📢 የእሁድ አምልኮ ጥሪ', '📢 Sunday Worship Invite', '📢 Sambata Magansi\'ra Woshsha'),
        am: '⛪ ሰላም ውድ የያዬ አጥቢያ ቤተክርስቲያን ቤተሰቦች! ነገ እሁድ ጠዋት 3:00 ሰዓት ላይ በዋናው የአምልኮ ፕሮግራማችን በደስታ እንገናኝ። እግዚአብሔር ይባርካችሁ!',
        en: '⛪ Dear Yaye Local Church family, join us tomorrow Sunday at 9:00 AM EAT for our main worship service. God bless you!',
        sid: '⛪ Keere baxille Yaye Axxibiya Beetete Kiristaane maate! Ga\'a Sambata soodo 3:00 aana magansi\'rate prograamera xaandeemmo. Maganu maassi\'ro\'ne!'
      },
      {
        title: L(lang, '📋 የአመራር ስብሰባ ጥሪ', '📋 Leadership Meeting Call', '📋 Massaagaanote Gambooshshe'),
        am: '🔔 የተከበራችሁ የያዬ አጥቢያ መሪዎችና አገልጋዮች፦ በቀጣዩ ቀን አስቸኳይ የአመራር ስብሰባ ስላለን በሰዓቱ እንድትገኙ በጌታ ፍቅር እናሳስባለን።',
        en: '🔔 Dear Yaye Local Church Leaders, kindly attend our scheduled leadership board meeting on time. Thank you for your faithful service.',
        sid: '🔔 Ayirrissino Yaye Axxibiya massaagaano, qixxaawino gambooshshera yannatenni afantinanni gede Mootichu baxillinni qaagiissineemmo.'
      },
      {
        title: L(lang, '🎂 የልደት መልካም ምኞት', '🎂 Birthday Blessing', '🎂 Ilama Barra Maasso'),
        am: '🎂 መልካም ልደት! የያዬ አጥቢያ ቤተክርስቲያን በዛሬው የልደት ቀንዎ እግዚአብሔር ረጅም ዕድሜ፣ ጤናና የጸጋ ብዛት እንዲሰጥዎ ትመኛለች!',
        en: '🎂 Happy Birthday from Yaye Local Church! May the LORD bless your new year with good health, joy, and abundant grace!',
        sid: '🎂 Hagiirru Ilama Barra! Yaye Axxibiya Beetete Kiristaane techo barra Maganu fayyimmanna maasso aannohe gede huuccitanno!'
      },
      {
        title: L(lang, '🎁 የልዩ ስጦታ ምስጋና', '🎁 Special Gift Thank-You', '🎁 Baxxino Aatto Galata'),
        am: '🎁 ለያዬ አጥቢያ ቤተክርስቲያን አገልግሎት ላበረከቱት ልዩ ስጦታ ከልብ እናመሰግናለን! እግዚአብሔር እጥፍ ድርብ አድርጎ ይባርክዎ (2ኛ ቆሮ 9:7)።',
        en: '🎁 Thank you deeply for your generous gift to Yaye Local Church! May God multiply your seed sown in His kingdom (2 Cor 9:7).',
        sid: '🎁 Yaye Axxibiya Beetete Kiristaane soqqanshora uytino aattora wodaninni galaxxineemmo! Maganu kume kume assi maassi\'rohe.'
      }
    ];

    const body = `
      ${eBar(req, '✉️ 19. ' + L(lang, 'ዝግጁ የ3-ቋንቋ መልዕክት ቅጾች (Smart Broadcast Templates)', 'Smart 3-Language Broadcast Templates', '3 Afiinni Qixxaawino Sokka'), '/secretary', lang)}
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:14px;">
        ${templates.map((tp, idx) => `
          <div class="adm-card">
            <h3 style="margin-top:0;">${tp.title}</h3>
            <textarea id="tpl-${idx}" rows="4">${esc(L(lang, tp.am, tp.en, tp.sid))}</textarea>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
              <button type="button" onclick="document.getElementById('tpl-${idx}').value=${JSON.stringify(tp.am)}" class="adm-btn-sm adm-btn-blue">🇪🇹 አማርኛ</button>
              <button type="button" onclick="document.getElementById('tpl-${idx}').value=${JSON.stringify(tp.en)}" class="adm-btn-sm adm-btn-blue">🇬🇧 English</button>
              <button type="button" onclick="document.getElementById('tpl-${idx}').value=${JSON.stringify(tp.sid)}" class="adm-btn-sm adm-btn-blue">🌿 Sidaamu</button>
              <button type="button" onclick="navigator.clipboard.writeText(document.getElementById('tpl-${idx}').value);if(window.showYayeToast)showYayeToast('📋 Copied!');" class="adm-btn-sm adm-btn-green">📋 ${L(lang,'ኮፒ','Copy','Koppi')}</button>
            </div>
            <form method="POST" action="/secretary/templates/send?lang=${lang}" style="margin-top:8px;" onsubmit="this.msg.value=document.getElementById('tpl-${idx}').value;">
              <input type="hidden" name="msg" />
              <button type="submit" class="adm-btn-sm adm-btn-purple">✈️ ${L(lang,'በቴሌግራም ላክ','Send to Telegram','Telegramiinni Soyi')}</button>
            </form>
          </div>`).join('')}
      </div>`;
    res.send(renderLayout(req, { title: 'Broadcast Templates', body }));
  });

  app.post('/secretary/templates/send', requireRole('chairperson', 'secretary', 'treasurer', 'auditor', 'deacon', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    const msg = xss(req.body.msg || '').slice(0, 1500);
    if (msg) { await sendTelegramChannelBroadcast(msg); await sendTelegramAlert(msg); }
    res.redirect(`/secretary/templates?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #20 CONTACT, CALL & GOOGLE MAP SETTINGS (/chairperson/contact-settings)
  // ===========================================================================
  app.get('/chairperson/contact-settings', requireRole('chairperson', 'secretary'), async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const c = contactCache;
    const body = `
      ${eBar(req, '📍 20. ' + L(lang, 'የቤተክርስቲያን አድራሻ፣ ስልክ እና ካርታ ማስተካከያ (Contact & Map Card)', 'Church Contact, Call & Google Map Settings', 'Beetete Kiristaane Darga nna Kaarta'), '/chairperson', lang)}
      <div class="adm-card">
        <form method="POST" action="/chairperson/contact-settings/save?lang=${lang}">
          <label><strong>📍 Address (አማርኛ)</strong></label><input name="address_am" value="${esc(c.address_am)}" required />
          <label><strong>📍 Address (English)</strong></label><input name="address_en" value="${esc(c.address_en)}" required />
          <label><strong>📍 Address (Sidaamu Afoo)</strong></label><input name="address_sid" value="${esc(c.address_sid)}" required />
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;">
            <div><label><strong>📞 Phone</strong></label><input name="phone" value="${esc(c.phone)}" required /></div>
            <div><label><strong>✈️ Telegram Channel URL</strong></label><input name="telegram_url" value="${esc(c.telegram_url)}" /></div>
            <div><label><strong>🗺️ Google Maps URL</strong></label><input name="map_url" value="${esc(c.map_url)}" /></div>
          </div>
          <label><strong>🕒 Service Times (አማርኛ)</strong></label><input name="service_times_am" value="${esc(c.service_times_am)}" />
          <label><strong>🕒 Service Times (English)</strong></label><input name="service_times_en" value="${esc(c.service_times_en)}" />
          <button type="submit" class="btn-success">💾 ${L(lang, 'አስቀምጥ (በዋናው ገጽ ላይ ይታያል)', 'Save Contact & Map Card', 'Maareessi')}</button>
        </form>
      </div>
      ${ctx.renderChurchContactCard(lang)}`;
    res.send(renderLayout(req, { title: 'Contact & Map Settings', body }));
  });

  app.post('/chairperson/contact-settings/save', requireRole('chairperson', 'secretary'), async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const existing = await qOne('SELECT id FROM church_contact_settings ORDER BY id DESC LIMIT 1');
    const vals = [
      xss(req.body.address_am || ''), xss(req.body.address_en || ''), xss(req.body.address_sid || ''),
      xss(req.body.phone || ''), xss(req.body.telegram_url || ''), xss(req.body.map_url || ''),
      xss(req.body.service_times_am || ''), xss(req.body.service_times_en || '')
    ];
    if (existing) {
      await q('UPDATE church_contact_settings SET address_am=$1, address_en=$2, address_sid=$3, phone=$4, telegram_url=$5, map_url=$6, service_times_am=$7, service_times_en=$8, updated_at=NOW() WHERE id=$9', [...vals, existing.id]);
    } else {
      await q('INSERT INTO church_contact_settings (address_am, address_en, address_sid, phone, telegram_url, map_url, service_times_am, service_times_en) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)', vals);
    }
    await refreshEnterpriseCaches();
    res.redirect(`/chairperson/contact-settings?saved=1&lang=${lang}`);
  });

  // Member Self-Service Profile Update (#1)
  app.post('/my-portal/update', async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const id = parseInt(req.body.member_id, 10);
    const mcode = String(req.body.member_code || '').trim();
    if (id && mcode) {
      await q(
        'UPDATE members SET phone=$1, address=$2, ministry=$3, cell_group=$4 WHERE id=$5 AND member_code=$6',
        [xss(req.body.phone || ''), xss(req.body.address || ''), xss(req.body.ministry || ''), xss(req.body.cell_group || ''), id, mcode]
      );
      return res.redirect(`/my-portal?code=${encodeURIComponent(mcode)}&saved=1&lang=${lang}`);
    }
    res.redirect(`/my-portal?lang=${lang}`);
  });

  // Delete routes for Pastor Q&A, Library & Annual Plans (Staff)
  app.post('/pastor-qa/delete/:id', requireRole('chairperson', 'elders', 'secretary'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('DELETE FROM pastor_qa WHERE id=$1', [req.params.id]);
    res.redirect(`/pastor-qa?saved=1&lang=${lang}`);
  });
  app.post('/library/delete/:id', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('DELETE FROM study_library WHERE id=$1', [req.params.id]);
    res.redirect(`/library?saved=1&lang=${lang}`);
  });
  app.post('/chairperson/plans/delete/:id', requireRole('chairperson', 'secretary'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('DELETE FROM annual_plans WHERE id=$1', [req.params.id]);
    res.redirect(`/chairperson/plans?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // SHARED STAFF HUB A: EXPENSE REQUESTS (/staff/expense-requests — ALL 6 ROLES)
  // ===========================================================================
  app.get('/staff/expense-requests', requireRole('chairperson', 'secretary', 'treasurer', 'auditor', 'deacon', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const rows = await q('SELECT * FROM expense_requests ORDER BY id DESC LIMIT 60');
    const canApprove = hasRole(req, 'chairperson', 'treasurer');
    const u = req.session.user;

    const body = `
      ${eBar(req, '💳 ' + L(lang, 'የጋራ የወጪ መጠየቂያ እና ማጽደቂያ ማዕከል (All 6 Leadership Roles)', 'Shared Department Expense Requests Hub', 'Xaphooma Fulo Xa\'mo Ma\'ikela'), '/' + u.role, lang)}
      <div class="adm-card">
        <h3 style="margin-top:0;">+ ${L(lang, 'አዲስ የወጪ ጥያቄ አቅርብ', 'Submit Department Expense Request', 'Haaro Fulo Xa\'mi')}</h3>
        <form method="POST" action="/expense-requests/create?back=/staff/expense-requests&lang=${lang}" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">
          <input name="department" placeholder="${L(lang,'የአገልግሎት ክፍል (መዘምራን/ዲያቆናት/ሽማግሌዎች) *','Department *','Kifle *')}" required />
          <input name="purpose" placeholder="${L(lang,'የወጪው ምክንያት *','Expense Purpose *','Hajo *')}" required />
          <input type="number" step="0.01" name="amount" placeholder="${L(lang,'መጠን (ETB) *','Amount (ETB) *','ETB *')}" required />
          <button type="submit" class="btn-primary">📤 ${L(lang,'ጥያቄ ላክ','Submit Request','Soyi')}</button>
        </form>
      </div>
      <div class="adm-card"><div class="yaye-scroll-x"><table class="adm-table">
        <tr><th>${L(lang,'ጠያቂ & ክፍል','Requester & Dept','Xa\'minohu')}</th><th>${L(lang,'ምክንያት','Purpose','Hajo')}</th><th>ETB</th><th>${L(lang,'ሁኔታ','Status','Gara')}</th><th>${L(lang,'እርምጃ / ውሳኔ','Action / Decision','Gumulo')}</th></tr>
        ${rows.length ? rows.map(r => `
          <tr>
            <td><strong>${esc(r.requester_name)}</strong><br/><small>${esc(r.department)}</small></td>
            <td>${esc(r.purpose)}</td>
            <td><strong>${money(r.amount)}</strong></td>
            <td><span class="yaye-pill ${r.status === 'Approved' ? 'yaye-pill-green' : (r.status === 'Rejected' ? 'yaye-pill-red' : 'yaye-pill-gold')}">${esc(r.status)}</span></td>
            <td style="display:flex;gap:4px;flex-wrap:wrap;">
              ${canApprove && r.status === 'Pending' ? `
                <form method="POST" action="/expense-requests/decide/${r.id}?act=approve&back=/staff/expense-requests&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-green">✓ ${L(lang,'አጽድቅ','Approve','Kaajjishi')}</button></form>
                <form method="POST" action="/expense-requests/decide/${r.id}?act=reject&back=/staff/expense-requests&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form>
              ` : `<small>${esc(r.reviewed_by || '')}</small>`}
              ${(r.status === 'Pending' && (r.requester_name === u.full_name || u.role === 'chairperson')) ? `
                <form method="POST" action="/staff/expense-requests/delete/${r.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">🗑️</button></form>
              ` : ''}
            </td>
          </tr>`).join('') : `<tr><td colspan="5">-</td></tr>`}
      </table></div></div>`;
    res.send(renderLayout(req, { title: 'Shared Expense Requests', body }));
  });

  app.post('/staff/expense-requests/delete/:id', requireRole('chairperson', 'secretary', 'treasurer', 'auditor', 'deacon', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    await q("DELETE FROM expense_requests WHERE id=$1 AND status='Pending'", [req.params.id]);
    res.redirect(`/staff/expense-requests?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // SHARED STAFF HUB B: MEETING MINUTES (/staff/minutes — ALL 6 ROLES VIEW, CHAIR/SEC EDIT)
  // ===========================================================================
  app.get('/staff/minutes', requireRole('chairperson', 'secretary', 'treasurer', 'auditor', 'deacon', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const minutes = await q('SELECT * FROM meeting_minutes ORDER BY id DESC LIMIT 60');
    const canEdit = hasRole(req, 'chairperson', 'secretary', 'elders');
    const u = req.session.user;

    const body = `
      ${eBar(req, '📝 ' + L(lang, 'የጋራ የአመራር ስብሰባ ቃለ-ጉባኤ እና ውሳኔዎች (Shared Minutes)', 'Shared Leadership Meeting Minutes & Decisions', 'Xaphooma Qale-Gubae nna Gumulo'), '/' + u.role, lang)}
      ${canEdit ? `
        <div class="adm-card">
          <h3 style="margin-top:0;">+ ${L(lang, 'አዲስ ቃለ-ጉባኤ መዝግብ', 'Record New Meeting Minute', 'Haaro Qale-Gubae Borreessi')}</h3>
          <form method="POST" action="/staff/minutes/add?lang=${lang}">
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">
              <input name="title" placeholder="${L(lang,'የስብሰባው ርዕስ *','Meeting Title *','Umo *')}" required />
              <input name="committee" value="${L(lang,'የአጥቢያ ቦርድ','Church Board','Komite')}" placeholder="Committee" />
              <input name="action_owner" placeholder="${L(lang,'ፈጻሚ አካል','Action Owner','Loosaanchu')}" />
            </div>
            <textarea name="decisions" rows="2" placeholder="${L(lang,'የተላለፉ ውሳኔዎች *','Key Decisions *','Gumulo *')}" required></textarea>
            <button type="submit" class="btn-primary">+ ${L(lang,'ቃለ-ጉባኤ አስቀምጥ','Save Minute','Maareessi')}</button>
          </form>
        </div>` : ''}
      <div class="adm-card"><div class="yaye-scroll-x"><table class="adm-table">
        <tr><th>${L(lang,'ቀን','Date','Barra')}</th><th>${L(lang,'ኮሚቴ & ርዕስ','Committee & Title','Komite & Umo')}</th><th>${L(lang,'ውሳኔዎች','Decisions','Gumulo')}</th><th>${L(lang,'ሁኔታ','Status','Gara')}</th>${canEdit ? '<th></th>' : ''}</tr>
        ${minutes.length ? minutes.map(m => `
          <tr>
            <td>${esc(String(m.meeting_date || '').slice(0, 10))}</td>
            <td><strong>${esc(m.title)}</strong><br/><small>${esc(m.committee || '')} • ${esc(m.action_owner || '')}</small></td>
            <td>${esc(m.decisions)}</td>
            <td>
              ${canEdit ? `<form method="POST" action="/staff/minutes/toggle/${m.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm ${m.status === 'Completed' ? 'adm-btn-green' : 'adm-btn-amber'}">${esc(m.status)}</button></form>` : `<span class="yaye-pill yaye-pill-blue">${esc(m.status)}</span>`}
            </td>
            ${canEdit ? `<td><form method="POST" action="/staff/minutes/delete/${m.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td>` : ''}
          </tr>`).join('') : `<tr><td colspan="5">-</td></tr>`}
      </table></div></div>`;
    res.send(renderLayout(req, { title: 'Shared Meeting Minutes', body }));
  });

  app.post('/staff/minutes/add', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('INSERT INTO meeting_minutes (committee, title, decisions, action_owner, created_by) VALUES ($1,$2,$3,$4,$5)', [
      xss(req.body.committee || 'Board'), xss(req.body.title || ''), xss(req.body.decisions || ''), xss(req.body.action_owner || ''), req.session.user.full_name
    ]);
    res.redirect(`/staff/minutes?saved=1&lang=${lang}`);
  });
  app.post('/staff/minutes/toggle/:id', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    await q("UPDATE meeting_minutes SET status = CASE WHEN status='Completed' THEN 'Pending' ELSE 'Completed' END WHERE id=$1", [req.params.id]);
    res.redirect(`/staff/minutes?saved=1&lang=${lang}`);
  });
  app.post('/staff/minutes/delete/:id', requireRole('chairperson', 'secretary'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('DELETE FROM meeting_minutes WHERE id=$1', [req.params.id]);
    res.redirect(`/staff/minutes?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // SHARED STAFF HUB C: CHURCH ASSETS (/staff/assets — ALL 6 ROLES VIEW, EDITABLE)
  // ===========================================================================
  app.get('/staff/assets', requireRole('chairperson', 'secretary', 'treasurer', 'auditor', 'deacon', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const assets = await q('SELECT * FROM church_assets ORDER BY id DESC LIMIT 80');
    const canEdit = hasRole(req, 'chairperson', 'secretary', 'treasurer', 'deacon');
    const u = req.session.user;

    const body = `
      ${eBar(req, '🏛️ ' + L(lang, 'የጋራ የቤተክርስቲያን ንብረት መዝገብ (Shared Church Assets)', 'Shared Church Assets & Inventory', 'Xaphooma Beetete Kiristaane Jajja'), '/' + u.role, lang)}
      ${canEdit ? `
        <div class="adm-card">
          <form method="POST" action="/staff/assets/add?lang=${lang}" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;">
            <input name="item_name" placeholder="${L(lang,'የንብረቱ ስም *','Asset Name *','Jajju Su\'ma *')}" required />
            <input name="asset_code" placeholder="${L(lang,'ኮድ (YAYE-EQ-01)','Asset Code','Koode')}" />
            <input type="number" name="quantity" value="1" min="1" />
            <select name="condition"><option value="Good">Good</option><option value="Needs Repair">Needs Repair</option><option value="Damaged">Damaged</option></select>
            <input name="assigned_to" placeholder="${L(lang,'ተረካቢ ክፍል/ሰው','Assigned To','Adhinohu')}" />
            <button type="submit" class="btn-success">+ ${L(lang,'መዝግብ','Add Asset','Ledi')}</button>
          </form>
        </div>` : ''}
      <div class="adm-card"><div class="yaye-scroll-x"><table class="adm-table">
        <tr><th>${L(lang,'ንብረት & ኮድ','Item & Code','Jajja')}</th><th>${L(lang,'ብዛት & ሁኔታ & ተረካቢ (Edit)','Qty, Condition & Custodian','Gara')}</th>${canEdit ? '<th></th>' : ''}</tr>
        ${assets.length ? assets.map(a => `
          <tr>
            <td><strong>${esc(a.item_name)}</strong><br/><small><code>${esc(a.asset_code || '-')}</code></small></td>
            <td>
              ${canEdit ? `
                <form method="POST" action="/staff/assets/edit/${a.id}?lang=${lang}" style="display:flex;gap:4px;flex-wrap:wrap;margin:0;align-items:center;">
                  <input type="number" name="quantity" value="${a.quantity}" min="0" style="width:58px;padding:3px;margin:0;" />
                  <select name="condition" style="width:auto;padding:3px;margin:0;"><option value="Good" ${a.condition === 'Good' ? 'selected' : ''}>Good</option><option value="Needs Repair" ${a.condition === 'Needs Repair' ? 'selected' : ''}>Needs Repair</option><option value="Damaged" ${a.condition === 'Damaged' ? 'selected' : ''}>Damaged</option></select>
                  <input name="assigned_to" value="${esc(a.assigned_to || '')}" placeholder="Assigned" style="width:110px;padding:3px;margin:0;" />
                  <button class="adm-btn-sm adm-btn-green">Save</button>
                </form>` : `${a.quantity} • <span class="yaye-pill yaye-pill-blue">${esc(a.condition)}</span> • ${esc(a.assigned_to || '-')}`}
            </td>
            ${canEdit ? `<td><form method="POST" action="/staff/assets/delete/${a.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td>` : ''}
          </tr>`).join('') : `<tr><td colspan="3">-</td></tr>`}
      </table></div></div>`;
    res.send(renderLayout(req, { title: 'Shared Assets Registry', body }));
  });

  app.post('/staff/assets/add', requireRole('chairperson', 'secretary', 'treasurer', 'deacon'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('INSERT INTO church_assets (asset_code, item_name, quantity, condition, assigned_to) VALUES ($1,$2,$3,$4,$5)', [
      xss(req.body.asset_code || ''), xss(req.body.item_name || ''), parseInt(req.body.quantity, 10) || 1, xss(req.body.condition || 'Good'), xss(req.body.assigned_to || '')
    ]);
    res.redirect(`/staff/assets?saved=1&lang=${lang}`);
  });
  app.post('/staff/assets/edit/:id', requireRole('chairperson', 'secretary', 'treasurer', 'deacon'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('UPDATE church_assets SET quantity=$1, condition=$2, assigned_to=$3 WHERE id=$4', [
      parseInt(req.body.quantity, 10) || 1, xss(req.body.condition || 'Good'), xss(req.body.assigned_to || ''), req.params.id
    ]);
    res.redirect(`/staff/assets?saved=1&lang=${lang}`);
  });
  app.post('/staff/assets/delete/:id', requireRole('chairperson', 'secretary', 'treasurer', 'deacon'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('DELETE FROM church_assets WHERE id=$1', [req.params.id]);
    res.redirect(`/staff/assets?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // SHARED HUB D: WEEKLY DUTY ROSTER (/weekly-roster — PUBLIC VIEW + STAFF EDIT)
  // ===========================================================================
  app.get('/weekly-roster', async (req, res) => {
    const lang = getActiveLang(req);
    await entReady;
    const rosters = await q('SELECT * FROM duty_rosters ORDER BY id DESC LIMIT 15');
    const canEdit = hasRole(req, 'chairperson', 'secretary', 'deacon', 'elders');
    const backHref = isStaff(req) ? '/' + req.session.user.role : '/public-hub';

    const body = `
      ${eBar(req, '📅 ' + L(lang, 'የሳምንቱ የአገልጋዮች ተረኛ ሰንጠረዥ (Shared Weekly Roster)', 'Shared Weekly Duty & Service Roster', 'Lamalate Soqqamaano Hooro'), backHref, lang)}
      ${canEdit ? `
        <div class="adm-card">
          <h3 style="margin-top:0;">+ ${L(lang, 'አዲስ የሳምንት ተረኛ መዝግብ', 'Add Weekly Roster', 'Haaro Hooro Borreessi')}</h3>
          <form method="POST" action="/weekly-roster/add?lang=${lang}" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;">
            <input name="service_date" placeholder="${L(lang,'ቀን (ለምሳሌ እሁድ) *','Date *','Barra *')}" required />
            <input name="worship_leader" placeholder="${L(lang,'መድረክ መሪ','Worship Leader','Massagaanchu')}" />
            <input name="preacher" placeholder="${L(lang,'ሰባኪ','Preacher','Lallawaanchu')}" />
            <input name="choir_group" placeholder="${L(lang,'መዘምራን','Choir','Faarsaano')}" />
            <input name="sound_tech" placeholder="${L(lang,'የድምፅ ባለሙያ','Sound Tech','Huuro')}" />
            <input name="ushers" placeholder="${L(lang,'ዲያቆናት / አስተናጋጅ','Ushers / Deacons','Diyaaqoona')}" />
            <button type="submit" class="btn-success">+ ${L(lang,'ተረኛ መዝግብ','Save Roster','Maareessi')}</button>
          </form>
        </div>` : ''}
      <div class="adm-card"><div class="yaye-scroll-x"><table class="adm-table">
        <tr><th>${L(lang,'ቀን','Date','Barra')}</th><th>${L(lang,'መድረክ መሪ','Leader','Massagaanchu')}</th><th>${L(lang,'ሰባኪ','Preacher','Lallawaanchu')}</th><th>${L(lang,'መዘምራን','Choir','Faarsaano')}</th><th>${L(lang,'ድምፅ','Sound','Huuro')}</th><th>${L(lang,'አስተናጋጅ','Ushers','Diyaaqoona')}</th>${canEdit ? '<th></th>' : ''}</tr>
        ${rosters.length ? rosters.map(r => `<tr><td><strong>${esc(r.service_date)}</strong></td><td>${esc(r.worship_leader || '-')}</td><td>${esc(r.preacher || '-')}</td><td>${esc(r.choir_group || '-')}</td><td>${esc(r.sound_tech || '-')}</td><td>${esc(r.ushers || '-')}</td>${canEdit ? `<td><form method="POST" action="/weekly-roster/delete/${r.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td>` : ''}</tr>`).join('') : `<tr><td colspan="7">-</td></tr>`}
      </table></div></div>`;
    res.send(renderLayout(req, { title: 'Weekly Duty Roster', body }));
  });

  app.post('/weekly-roster/add', requireRole('chairperson', 'secretary', 'deacon', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('INSERT INTO duty_rosters (service_date, service_type, worship_leader, preacher, choir_group, sound_tech, ushers, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)', [
      xss(req.body.service_date || ''), 'Sunday Service', xss(req.body.worship_leader || ''), xss(req.body.preacher || ''), xss(req.body.choir_group || ''), xss(req.body.sound_tech || ''), xss(req.body.ushers || ''), req.session.user.full_name
    ]);
    res.redirect(`/weekly-roster?saved=1&lang=${lang}`);
  });
  app.post('/weekly-roster/delete/:id', requireRole('chairperson', 'secretary', 'deacon', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('DELETE FROM duty_rosters WHERE id=$1', [req.params.id]);
    res.redirect(`/weekly-roster?saved=1&lang=${lang}`);
  });
};
