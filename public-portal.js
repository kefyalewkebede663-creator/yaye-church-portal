const { renderPublicHeroBanner, sendTelegramAlert } = require('./upgrade-middleware');
/**
 * public-portal.js — Portal Home (10 Dashboards), Staff Login, & 5 Integrated Public Dashboards:
 *  #6 /special-gifts   — Giving + Fundraising Progress (#16) + Member Pledges (#17) + Personal Giving Lookup (#19)
 *  #7 /suggestions     — Suggestion Box + Live Church Polls (#23) + Testimonies & Praise Wall (#4)
 *  #8 /elders-request  — Pastoral Request + Fasting Guide (#5) + Baptism Class Sign-Up (#9) + Cell Groups & Reports (#7)
 *  #9 /membership-form — Member Registration + Family Grouping (#6) + Sunday School (#8) + Volunteers (#10) + Transfer Letter (#21)
 *  #10 /public-hub     — Announcements + Duty Roster + Sermons (#1) + Digital Hymn Book (#2) + Daily Bible Plan (#3) + Calendar (#14) + Photo Gallery (#15) + Ministry Summary (#25)
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const xss = require('xss');
const bwipjs = require('bwip-js');
const rateLimit = require('express-rate-limit');
const { t, DICT, getVerseOfTheDay, addisNowIso } = require('./i18n');
const { esc, money, getLang, renderLayout } = require('./ui-theme');

module.exports = function mountPublicPortal(app, ctx) {
    const { pool, q, qOne, ready, upload, uploadDir, saveFileToDb, logActivity } = ctx;

    const formLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 60, standardHeaders: true, legacyHeaders: false });
    const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 25, standardHeaders: true, legacyHeaders: false });

    const roleRoute = (role) => ({
        chairperson: '/chairperson',
        secretary: '/secretary',
        treasurer: '/treasurer',
        auditor: '/auditor',
        deacon: '/deacon',
        elders: '/elders'
    })[role] || '/';

    const pubTabsStyle = `
      <style>
        .p-nav { display:flex; gap:7px; flex-wrap:wrap; margin-bottom:16px; background:rgba(11,25,44,0.88); padding:10px 12px; border-radius:14px; border:1px solid rgba(212,175,55,0.45); }
        .p-nav a { color:#fff; text-decoration:none; font-size:0.78rem; font-weight:700; padding:6px 12px; border-radius:999px; background:rgba(255,255,255,0.14); border:1px solid rgba(255,255,255,0.22); }
        .p-nav a:hover { background:#d4af37; color:#0b192c; }
        .p-card { background:rgba(255,255,255,0.96); color:#0f172a; border:1px solid rgba(212,175,55,0.38); border-radius:18px; padding:20px; margin-bottom:18px; box-shadow:0 10px 24px rgba(0,0,0,0.14); }
        html.yaye-dark .p-card { background:rgba(15,23,42,0.94); color:#f8fafc; }
        .p-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:14px; }
        .p-row { display:grid; grid-template-columns:repeat(auto-fit,minmax(170px,1fr)); gap:8px; align-items:end; }
        .p-bar { background:#e2e8f0; border-radius:999px; height:14px; overflow:hidden; margin:8px 0; }
        .p-fill { height:100%; background:linear-gradient(90deg,#15803d,#22c55e,#d4af37); border-radius:999px; }
      </style>
    `;

    // ---- Persistent file serving (Disk + PostgreSQL fallback) ----
    app.get('/files/:name', async (req, res) => {
        const name = path.basename(String(req.params.name || ''));
        if (!name || name.startsWith('.')) return res.status(404).end();
        const fp = path.join(uploadDir, name);
        if (fs.existsSync(fp)) {
            res.setHeader('Cache-Control', 'public, max-age=86400');
            return res.sendFile(fp);
        }
        try {
            await ready;
            const row = await qOne('SELECT mime, data FROM stored_files WHERE name=$1', [name]);
            if (!row) return res.status(404).end();
            try { fs.writeFileSync(fp, row.data); } catch (_) {}
            res.setHeader('Cache-Control', 'public, max-age=86400');
            res.type(row.mime || path.extname(name) || 'bin').send(row.data);
        } catch (_) { res.status(404).end(); }
    });

    // ---- Cached QR PNG generator ----
    const qrCache = new Map();
    app.get('/qr.png', async (req, res) => {
        const txt = String(req.query.d || '').slice(0, 300);
        if (!txt) return res.status(400).end();
        if (qrCache.has(txt)) {
            res.setHeader('Cache-Control', 'public, max-age=86400');
            return res.type('png').send(qrCache.get(txt));
        }
        try {
            const png = await bwipjs.toBuffer({ bcid: 'qrcode', text: txt, scale: 4, paddingwidth: 2, paddingheight: 2, backgroundcolor: 'FFFFFF', barcolor: '000000' });
            if (qrCache.size > 200) qrCache.delete(qrCache.keys().next().value);
            qrCache.set(txt, png);
            res.setHeader('Cache-Control', 'public, max-age=86400');
            res.type('png').send(png);
        } catch (_) { res.status(500).end(); }
    });

    // ---- HOME: 10-Dashboard Master Portal Hub ----
    app.get('/', async (req, res) => {
        const lang = getLang(req);
        let stats = { members: 0, prayers: 0, announcements: 0 };
        try {
            await ready;
            const mRow = await qOne('SELECT COUNT(*)::int AS c FROM members');
            const pRow = await qOne('SELECT COUNT(*)::int AS c FROM elders_requests');
            const aRow = await qOne('SELECT COUNT(*)::int AS c FROM announcements');
            stats = { members: mRow ? mRow.c : 0, prayers: pRow ? pRow.c : 0, announcements: aRow ? aRow.c : 0 };
        } catch (_) {}

        const cards = [
            { num: 1, icon: '👑', title: t(lang, 'd1Title'), desc: t(lang, 'd1Desc') + ' • Emergency Alert, Polls, Analytics, Approvals, Backup', href: `/chairperson?lang=${lang}`, badge: t(lang, 'staffBadge'), grad: 'linear-gradient(135deg,#0f172a 0%,#1e3a8a 60%,#b45309 100%)' },
            { num: 2, icon: '📝', title: t(lang, 'd2Title'), desc: t(lang, 'd2Desc') + ' • Families, Sunday School, Volunteers, Letters, Calendar, Gallery, Sermons', href: `/secretary?lang=${lang}`, badge: t(lang, 'staffBadge'), grad: 'linear-gradient(135deg,#1e3a8a 0%,#2563eb 60%,#0284c7 100%)' },
            { num: 3, icon: '💰', title: t(lang, 'd3Title'), desc: t(lang, 'd3Desc') + ' • Budgets, Fundraising, Pledges, Receipts, Expense Workflow, Charity', href: `/treasurer?lang=${lang}`, badge: t(lang, 'staffBadge'), grad: 'linear-gradient(135deg,#064e3b 0%,#059669 60%,#d97706 100%)' },
            { num: 4, icon: '🔍', title: t(lang, 'd4Title'), desc: t(lang, 'd4Desc') + ' • Red-Flag Audit, Fundraising/Pledge & Charity Verification', href: `/auditor?lang=${lang}`, badge: t(lang, 'staffBadge'), grad: 'linear-gradient(135deg,#4c1d95 0%,#7c3aed 60%,#2563eb 100%)' },
            { num: 5, icon: '🧺', title: t(lang, 'd5Title'), desc: t(lang, 'd5Desc') + ' • Attendance Charts, QR Check-In, Charity Aid, Volunteers', href: `/deacon?lang=${lang}`, badge: t(lang, 'staffBadge'), grad: 'linear-gradient(135deg,#7c2d12 0%,#d97706 65%,#f59e0b 100%)' },
            { num: 6, icon: '🎁', title: t(lang, 'd6Title'), desc: t(lang, 'd6Desc') + ' • Fundraising Progress Bar, Pledges & Personal Giving Lookup', href: `/special-gifts?lang=${lang}`, badge: t(lang, 'openBadge'), grad: 'linear-gradient(135deg,#881337 0%,#e11d48 60%,#f59e0b 100%)' },
            { num: 7, icon: '💬', title: t(lang, 'd7Title'), desc: t(lang, 'd7Desc') + ' • Live Church Polls & Testimonies Praise Wall', href: `/suggestions?lang=${lang}`, badge: t(lang, 'openBadge'), grad: 'linear-gradient(135deg,#134e4a 0%,#0d9488 60%,#0284c7 100%)' },
            { num: 8, icon: '🙏', title: t(lang, 'd8Title'), desc: t(lang, 'd8Desc') + ' • Fasting Guide, Baptism Class (1–8) & Cell Groups (Ketena)', href: `/elders-request?lang=${lang}`, badge: t(lang, 'openPlusLogin'), grad: 'linear-gradient(135deg,#581c87 0%,#9333ea 60%,#db2777 100%)' },
            { num: 9, icon: '🪪', title: t(lang, 'd9Title'), desc: t(lang, 'd9Desc') + ' • Family Registry, Sunday School, Volunteers & Transfer Letter', href: `/membership-form?lang=${lang}`, badge: t(lang, 'openBadge'), grad: 'linear-gradient(135deg,#14532d 0%,#16a34a 60%,#0d9488 100%)' },
            { num: 10, icon: '📢', title: t(lang, 'd10Title'), desc: t(lang, 'd10Desc') + ' • Sermons, Hymn Book, Bible Plan, Calendar, Photo Gallery & Stats', href: `/public-hub?lang=${lang}`, badge: t(lang, 'openBadge'), grad: 'linear-gradient(135deg,#991b1b 0%,#b45309 55%,#1e3a8a 100%)' }
        ];

        const gridHtml = cards.map(c => `
            <a class="hub-card" href="${c.href}" style="background:${c.grad}">
              <div>
                <div class="ic">${c.icon}</div>
                <h3>${esc(c.title)}</h3>
                <p>${esc(c.desc)}</p>
              </div>
              <div class="foot">
                <span class="tag-pill">${esc(c.badge)}</span>
                <span style="font-weight:900;font-size:13px">${esc(t(lang, 'enterPortal'))}</span>
              </div>
            </a>`).join('');

        const body = `
          ${renderPublicHeroBanner({ verse: esc(getVerseOfTheDay(lang)), stats })}
          <div class="hub-grid">${gridHtml}</div>`;
        res.send(renderLayout(req, { title: t(lang, 'churchName'), body }));
    });

    // ---- UNIFIED STAFF LOGIN ----
    app.get('/login', (req, res) => {
        const lang = getLang(req);
        const preRole = String(req.query.role || '').toLowerCase();
        const err = req.query.err ? t(lang, 'invalidLogin') : '';
        const roleOpts = [
            ['chairperson', '👑 1. ' + t(lang, 'd1Title')],
            ['secretary', '📝 2. ' + t(lang, 'd2Title')],
            ['treasurer', '💰 3. ' + t(lang, 'd3Title')],
            ['auditor', '🔍 4. ' + t(lang, 'd4Title')],
            ['deacon', '🧺 5. ' + t(lang, 'd5Title')],
            ['elders', '🙏 8. ' + t(lang, 'd8Title') + ' (Elders Login)']
        ].map(([val, label]) => `<option value="${val}" ${preRole === val ? 'selected' : ''}>${esc(label)}</option>`).join('');

        const body = `
          <div class="card" style="max-width:480px;margin:24px auto;padding:24px;">
            <h2 style="margin-top:0;">🔐 ${esc(t(lang, 'staffLoginTitle') || 'Staff & Elders Login')}</h2>
            ${err ? `<div style="background:#fee2e2;color:#991b1b;padding:10px;border-radius:8px;margin-bottom:12px;">${esc(err)}</div>` : ''}
            <form method="POST" action="/login?lang=${lang}">
              <label style="display:block;font-weight:700;margin-bottom:6px;">Select Role / የኃላፊነት ድርሻ</label>
              <select name="role" required>${roleOpts}</select>
              <label style="display:block;font-weight:700;margin-bottom:6px;">Username / መለያ ስም</label>
              <input name="username" required autocomplete="username" />
              <label style="display:block;font-weight:700;margin-bottom:6px;">Password / የይለፍ ቃል</label>
              <input type="password" name="password" required autocomplete="current-password" />
              <button type="submit" class="btn-primary" style="width:100%;">Login / ግባ</button>
            </form>
            <div style="margin-top:16px;text-align:center;"><a href="/?lang=${lang}">&larr; ${esc(t(lang, 'backHome') || 'Home')}</a></div>
          </div>`;
        res.send(renderLayout(req, { title: 'Staff Login', body }));
    });

    app.post('/login', loginLimiter, async (req, res) => {
        const lang = getLang(req);
        const role = String(req.body.role || '').trim().toLowerCase();
        const username = String(req.body.username || '').trim();
        const password = String(req.body.password || '');
        try {
            await ready;
            const user = await qOne('SELECT * FROM staff_users WHERE role = $1 AND LOWER(username) = LOWER($2)', [role, username]);
            if (!user || !(await bcrypt.compare(password, user.password_hash))) {
                return res.redirect(`/login?role=${encodeURIComponent(role)}&err=1&lang=${lang}`);
            }
            req.session.user = { id: user.id, role: user.role, username: user.username, full_name: user.full_name };
            await logActivity(req, 'LOGIN', `Role ${user.role} logged in`);
            res.redirect(`${roleRoute(user.role)}?lang=${lang}`);
        } catch (err) {
            console.error('[Login Error]', err);
            res.redirect(`/login?role=${encodeURIComponent(role)}&err=1&lang=${lang}`);
        }
    });

    app.get('/logout', (req, res) => {
        const lang = getLang(req);
        if (req.session) req.session.destroy(() => {});
        res.redirect(`/?lang=${lang}`);
    });

    // =========================================================================
    // DASHBOARD #6: SPECIAL GIFTS + FUNDRAISING (#16) + PLEDGES (#17) + MY GIVING (#19)
    // =========================================================================
    app.get('/special-gifts', async (req, res) => {
        const lang = getLang(req);
        await ready;
        const banks = await q('SELECT * FROM bank_accounts WHERE is_active = TRUE ORDER BY id ASC');
        const campaigns = await q('SELECT * FROM fundraising_campaigns ORDER BY id DESC');
        const lookupPhone = String(req.query.lookup_phone || '').trim();
        let myGifts = [];
        let myPledges = [];
        if (lookupPhone.length >= 6) {
            myGifts = await q('SELECT * FROM special_gifts WHERE phone ILIKE $1 ORDER BY id DESC LIMIT 20', [`%${lookupPhone}%`]);
            myPledges = await q('SELECT * FROM member_pledges WHERE phone ILIKE $1 ORDER BY id DESC LIMIT 15', [`%${lookupPhone}%`]);
        }

        const bankHtml = banks.length
            ? banks.map(b => `<li><strong>${esc(b.bank_name)}:</strong> ${esc(b.account_name)} — <code>${esc(b.account_number)}</code></li>`).join('')
            : '<li><strong>CBE / Telebirr:</strong> Yaye Local Church</li>';

        const ok = (req.query.ok || req.query.saved) ? `<div style="background:#dcfce7;color:#166534;padding:12px;border-radius:10px;margin-bottom:14px;font-weight:700;">✅ መረጃዎ በተሳካ ሁኔታ ተመዝግቧል! እግዚአብሔር ይባርክዎ።</div>` : '';

        const body = `
          ${pubTabsStyle}
          <div class="p-nav">
            <a href="#sec-give">🎁 ልዩ ስጦታ</a>
            <a href="#sec-fundraising">🏗️ የልማት ገቢ ባር</a>
            <a href="#sec-pledge">🤝 ቃል ኪዳን ግባ</a>
            <a href="#sec-mygiving">🧾 የግል አስራት ታሪክ</a>
            <a href="/?lang=${lang}" style="margin-left:auto;">🏠 ዋና ገጽ</a>
          </div>
          ${ok}

          <div id="sec-fundraising" class="p-card">
            <h3 style="margin-top:0;">🏗️ የሕንጻና ልማት ገቢ ማሰባሰቢያ ሂደት (Fundraising Progress)</h3>
            ${campaigns.length ? campaigns.map(c => {
              const tgt = Number(c.target_amount) || 1;
              const rsd = Number(c.raised_amount) || 0;
              const pct = Math.min(100, Math.round((rsd / tgt) * 100));
              return `
                <div style="margin-bottom:14px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;font-weight:700;">
                    <span>${esc(c.title)}</span>
                    <span class="yaye-pill yaye-pill-green">${pct}%</span>
                  </div>
                  <div class="p-bar"><div class="p-fill" style="width:${pct}%;"></div></div>
                  <div style="display:flex;justify-content:space-between;font-size:0.84rem;">
                    <span>የተሰበሰበ: <strong>${money(rsd)} ETB</strong></span>
                    <span>ዒላማ: <strong>${money(tgt)} ETB</strong></span>
                  </div>
                </div>`;
            }).join('') : '<p style="font-size:0.88rem;">ገንዘብ ያዡ የልማት ዘመቻ ሲከፍት የገቢ ሂደቱ እዚህ በቀጥታ ይታያል።</p>'}
          </div>

          <div id="sec-give" class="p-card">
            <h2 style="margin-top:0;">🎁 ${esc(t(lang, 'd6Title'))}</h2>
            <div style="background:#eff6ff;color:#0f172a;border-left:4px solid #1e3a8a;padding:12px 16px;border-radius:8px;margin-bottom:16px;">
              <strong>🏦 የቤተክርስቲያን የባንክና ቴሌብር አካውንቶች፦</strong>
              <ul style="margin:6px 0 0;padding-left:20px;">${bankHtml}</ul>
            </div>
            <form method="POST" action="/special-gifts?lang=${lang}" enctype="multipart/form-data">
              <div class="p-row">
                <div><label><strong>Donor Name / ስም</strong></label><input name="donor_name" placeholder="ስም ወይም Anonymous" /></div>
                <div><label><strong>Phone / ስልክ</strong></label><input name="phone" placeholder="09..." /></div>
              </div>
              <div class="p-row">
                <div><label><strong>Purpose / ዓላማ</strong></label>
                  <select name="purpose">
                    <option value="Tithe / አስራት">Tithe / አስራት</option>
                    <option value="Thanksgiving / የምስጋና መባ">Thanksgiving / የምስጋና መባ</option>
                    <option value="Building & Development / ለሕንጻና ልማት">Building & Development / ለሕንጻና ልማት</option>
                    <option value="Charity & Needy / ለድሆች መርጃ">Charity & Needy / ለድሆች መርጃ</option>
                  </select>
                </div>
                <div><label><strong>Amount (ETB) / መጠን *</strong></label><input type="number" step="0.01" name="amount" required /></div>
              </div>
              <div class="p-row">
                <div><label><strong>Bank/Telebirr Reference</strong></label><input name="transaction_ref" placeholder="FT26... / Telebirr Ref" /></div>
                <div><label><strong>Receipt Photo (Optional)</strong></label><input type="file" name="receipt" accept="image/*,.pdf" /></div>
              </div>
              <button type="submit" class="btn-primary" style="width:100%;">🎁 ስጦታውን መዝግብ (Submit Gift)</button>
            </form>
          </div>

          <div class="p-grid">
            <div id="sec-pledge" class="p-card">
              <h3 style="margin-top:0;">🤝 የልማት ቃል ኪዳን ይግቡ (Member Pledge)</h3>
              <form method="POST" action="/pledges/add?back=/special-gifts&lang=${lang}">
                <input name="member_name" placeholder="ሙሉ ስም *" required />
                <input name="phone" placeholder="ስልክ ቁጥር *" required />
                <input name="campaign" placeholder="የልማቱ ስም (ለምሳሌ ሕንጻ ግንባታ) *" required />
                <input type="number" step="0.01" name="pledged_amount" placeholder="ቃል የገቡት መጠን (ETB) *" required />
                <button type="submit" class="btn-success" style="width:100%;">🤝 ቃል ኪዳን መዝግብ</button>
              </form>
            </div>

            <div id="sec-mygiving" class="p-card">
              <h3 style="margin-top:0;">🧾 የግል አስራትና ስጦታ ታሪክ ማረጋገጫ</h3>
              <form method="GET" action="/special-gifts#sec-mygiving" class="p-row">
                <input name="lookup_phone" value="${esc(lookupPhone)}" placeholder="ስልክ ቁጥርዎን ያስገቡ (09...)" required />
                <button type="submit" class="btn-primary">🔍 ታሪኬን አሳይ</button>
              </form>
              ${lookupPhone ? `
                <div style="margin-top:10px;font-size:0.86rem;">
                  <strong>🎁 ስጦታዎች (${myGifts.length}):</strong>
                  <ul style="padding-left:18px;">${myGifts.length ? myGifts.map(g => `<li>${esc(g.purpose)} — <strong>${money(g.amount)} ETB</strong> (${esc(g.status)})</li>`).join('') : '<li>የተመዘገበ ስጦታ አልተገኘም።</li>'}</ul>
                  <strong>🤝 ቃል ኪዳኖች (${myPledges.length}):</strong>
                  <ul style="padding-left:18px;">${myPledges.length ? myPledges.map(p => `<li>${esc(p.campaign)}: ቃል ${money(p.pledged_amount)} | የተከፈለ ${money(p.paid_amount)}</li>`).join('') : '<li>የተመዘገበ ቃል ኪዳን የለም።</li>'}</ul>
                </div>` : ''}
            </div>
          </div>`;
        res.send(renderLayout(req, { title: t(lang, 'd6Title'), body }));
    });

    app.post('/special-gifts', formLimiter, upload.single('receipt'), async (req, res) => {
        const lang = getLang(req);
        try {
            await ready;
            const receiptFile = await saveFileToDb(req.file);
            const donor = xss(String(req.body.donor_name || 'Anonymous').trim()).slice(0, 120);
            const phone = xss(String(req.body.phone || '').trim()).slice(0, 40);
            const purpose = xss(String(req.body.purpose || 'Special Gift').trim()).slice(0, 120);
            const amount = parseFloat(req.body.amount) || 0;
            const ref = xss(String(req.body.transaction_ref || '').trim()).slice(0, 120);
            await q('INSERT INTO special_gifts (donor_name, phone, purpose, amount, payment_method, transaction_ref, receipt_file) VALUES ($1,$2,$3,$4,$5,$6,$7)', [
                donor, phone, purpose, amount, 'Bank/Telebirr', ref, receiptFile
            ]);
            sendTelegramAlert(`🎁 *አዲስ ልዩ ስጦታ!*\nሰጪ: ${donor}\nመጠን: ${amount} ETB\nዓላማ: ${purpose}`);
            res.redirect(`/special-gifts?ok=1&lang=${lang}`);
        } catch (_) { res.redirect(`/special-gifts?lang=${lang}`); }
    });

    // =========================================================================
    // DASHBOARD #7: SUGGESTION BOX + LIVE CHURCH POLLS (#23) + TESTIMONIES WALL (#4)
    // =========================================================================
    app.get('/suggestions', async (req, res) => {
        const lang = getLang(req);
        await ready;
        const polls = await q('SELECT * FROM church_polls WHERE is_open = TRUE ORDER BY id DESC LIMIT 10');
        const testimonies = await q('SELECT * FROM testimonies WHERE is_approved = TRUE ORDER BY id DESC LIMIT 20');
        const ok = (req.query.ok || req.query.saved) ? `<div style="background:#dcfce7;color:#166534;padding:12px;border-radius:10px;margin-bottom:14px;font-weight:700;">✅ መልዕክትዎ / ድምፅዎ በተሳካ ሁኔታ ተመዝግቧል!</div>` : '';

        const body = `
          ${pubTabsStyle}
          <div class="p-nav">
            <a href="#sec-suggest">💬 የአስተያየት ሳጥን</a>
            <a href="#sec-polls">🗳️ የምዕመናን ድምፅ መስጫ</a>
            <a href="#sec-testimonies">🙌 የምስክርነት ግድግዳ</a>
            <a href="/?lang=${lang}" style="margin-left:auto;">🏠 ዋና ገጽ</a>
          </div>
          ${ok}

          <div id="sec-suggest" class="p-card">
            <h2 style="margin-top:0;">💬 ${esc(t(lang, 'd7Title'))}</h2>
            <form method="POST" action="/suggestions?lang=${lang}">
              <div class="p-row">
                <input name="sender_name" placeholder="ስምዎ (ባዶ ከተዉት በስውር ይላካል)" />
                <select name="category">
                  <option value="General / አጠቃላይ ሀሳብ">General / አጠቃላይ ሀሳብ</option>
                  <option value="Worship & Choir / አምልኮና መዘምራን">Worship & Choir / አምልኮና መዘምራን</option>
                  <option value="Youth & Sunday School / ወጣቶችና ሰንበት ት/ቤት">Youth & Sunday School / ወጣቶችና ሰንበት ት/ቤት</option>
                  <option value="Administration / አስተዳደር">Administration / አስተዳደር</option>
                </select>
              </div>
              <textarea name="message" rows="3" placeholder="ሀሳብዎን ወይም ጥቆማዎን እዚህ ይጻፉ *" required></textarea>
              <button type="submit" class="btn-primary" style="width:100%;">💬 ሀሳብ ላክ</button>
            </form>
          </div>

          <div id="sec-polls" class="p-card">
            <h3 style="margin-top:0;">🗳️ የምዕመናን የድምፅ መስጫ (Live Church Polls)</h3>
            ${polls.length ? polls.map(p => {
              const tot = Math.max(1, (p.votes1 || 0) + (p.votes2 || 0) + (p.votes3 || 0));
              const opts = [[1, p.opt1, p.votes1 || 0], [2, p.opt2, p.votes2 || 0], ...(p.opt3 ? [[3, p.opt3, p.votes3 || 0]] : [])];
              return `
                <div style="border:1px solid rgba(148,163,184,0.35);border-radius:12px;padding:14px;margin-bottom:12px;">
                  <strong>🗳️ ${esc(p.question)}</strong>
                  ${opts.map(([idx, lbl, v]) => {
                    const pct = Math.round((v / tot) * 100);
                    return `
                      <div style="margin-top:8px;">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                          <span style="font-size:0.88rem;">${esc(lbl)} — <strong>${pct}%</strong> (${v})</span>
                          <form method="POST" action="/polls/vote/${p.id}?opt=${idx}&back=/suggestions&lang=${lang}" style="margin:0;">
                            <button type="submit" class="btn-primary" style="padding:4px 12px;font-size:0.78rem;">ድምፅ ስጥ</button>
                          </form>
                        </div>
                        <div class="p-bar" style="height:8px;"><div class="p-fill" style="width:${pct}%;"></div></div>
                      </div>`;
                  }).join('')}
                </div>`;
            }).join('') : '<p style="font-size:0.88rem;">በአሁኑ ጊዜ የተከፈተ የድምፅ መስጫ የለም።</p>'}
          </div>

          <div id="sec-testimonies" class="p-card">
            <h3 style="margin-top:0;">🙌 የምስክርነት ግድግዳ (Testimonies & Praise Wall)</h3>
            <form method="POST" action="/testimonies/submit?back=/suggestions&lang=${lang}" style="margin-bottom:16px;">
              <div class="p-row">
                <input name="author_name" placeholder="ስምዎ (ወይም Anonymous) *" required />
                <input name="title" placeholder="የምስክርነቱ ርዕስ *" required />
              </div>
              <textarea name="story" rows="2" placeholder="የእግዚአብሔርን ድንቅ ሥራ እዚህ ይመስክሩ *" required></textarea>
              <button type="submit" class="btn-success">🙌 ምስክርነት ላክ (በሽማግሌዎች ሲጸድቅ ይታያል)</button>
            </form>
            ${testimonies.length ? testimonies.map(r => `
              <div style="border-left:4px solid #d4af37;background:rgba(30,58,138,0.05);padding:12px 14px;border-radius:10px;margin-bottom:10px;">
                <strong>🙌 ${esc(r.title)}</strong> <small style="color:#64748b;">— ${esc(r.author_name)}</small>
                <p style="margin:6px 0 8px;line-height:1.55;">${esc(r.story)}</p>
                <form method="POST" action="/testimonies/praise/${r.id}?back=/suggestions&lang=${lang}" style="margin:0;">
                  <button type="submit" class="btn-primary" style="padding:4px 12px;font-size:0.78rem;border-radius:999px;">🙌 አሜን! ክብር ለጌታ (${r.praise_count || 1})</button>
                </form>
              </div>`).join('') : '<p style="font-size:0.88rem;">የመጀመሪያውን ምስክርነት ይላኩ!</p>'}
          </div>`;
        res.send(renderLayout(req, { title: t(lang, 'd7Title'), body }));
    });

    app.post('/suggestions', formLimiter, async (req, res) => {
        const lang = getLang(req);
        try {
            await ready;
            const sender = xss(String(req.body.sender_name || 'Anonymous').trim()).slice(0, 100) || 'Anonymous';
            const category = xss(String(req.body.category || 'General').trim()).slice(0, 80);
            const message = xss(String(req.body.message || '').trim()).slice(0, 2000);
            if (message) await q('INSERT INTO suggestions (sender_name, category, message) VALUES ($1,$2,$3)', [sender, category, message]);
            res.redirect(`/suggestions?ok=1&lang=${lang}`);
        } catch (_) { res.redirect(`/suggestions?lang=${lang}`); }
    });

    // =========================================================================
    // DASHBOARD #8 (PUBLIC): ELDERS REQUEST + FASTING GUIDE (#5) + BAPTISM CLASS (#9) + CELL GROUPS (#7)
    // =========================================================================
    app.get('/elders-request', async (req, res) => {
        const lang = getLang(req);
        await ready;
        const fasting = await q('SELECT * FROM fasting_guides ORDER BY day_order ASC');
        const groups = await q('SELECT * FROM cell_groups ORDER BY id ASC');
        const ok = (req.query.ok || req.query.saved) ? `<div style="background:#dcfce7;color:#166534;padding:12px;border-radius:10px;margin-bottom:14px;font-weight:700;">✅ መረጃዎ በተሳካ ሁኔታ ተመዝግቧል!</div>` : '';

        const body = `
          ${pubTabsStyle}
          <div class="p-nav">
            <a href="#sec-elder-req">🙏 የጸሎት/ጉብኝት ጥያቄ</a>
            <a href="#sec-fasting">🕊️ የሳምንቱ ጾምና ጸሎት</a>
            <a href="#sec-baptism">💧 የጥምቀት ትምህርት ምዝገባ</a>
            <a href="#sec-ketena">🏘️ የቤት ህብረት (ቀጠና)</a>
            <a href="/login?role=elders&lang=${lang}" style="background:#7c3aed;">🔐 Elders Login</a>
            <a href="/?lang=${lang}" style="margin-left:auto;">🏠 ዋና ገጽ</a>
          </div>
          ${ok}

          <div id="sec-elder-req" class="p-card">
            <h2 style="margin-top:0;">🙏 ${esc(t(lang, 'd8Title'))}</h2>
            <form method="POST" action="/elders-request?lang=${lang}">
              <div class="p-row">
                <input name="requester_name" placeholder="ሙሉ ስም *" required />
                <input name="phone" placeholder="ስልክ ቁጥር" />
                <select name="request_type">
                  <option value="Prayer Request / የጸሎት ጥያቄ">Prayer Request / የጸሎት ጥያቄ</option>
                  <option value="Home Visit / የቤት ጉብኝት">Home Visit / የቤት ጉብኝት</option>
                  <option value="Pastoral Counseling / መንፈሳዊ ምክር">Pastoral Counseling / መንፈሳዊ ምክር</option>
                  <option value="Sick Visit / የታመመ መጠየቅ">Sick Visit / የታመመ መጠየቅ</option>
                </select>
              </div>
              <textarea name="details" rows="3" placeholder="ዝርዝር የጸሎት ወይም የጉብኝት ጥያቄ *" required></textarea>
              <button type="submit" class="btn-primary" style="width:100%;">🙏 ጥያቄውን ላክ</button>
            </form>
            <div style="margin-top:10px;"><a href="/prayer-wall" style="font-weight:700;">🙏 የምዕመናን የጸሎት ግድግዳ ክፈት &rarr;</a></div>
          </div>

          <div id="sec-fasting" class="p-card">
            <h3 style="margin-top:0;">🕊️ የሳምንቱ የጾምና ጸሎት መመሪያ (Mon–Sun Fasting Guide)</h3>
            <div class="p-grid">
              ${fasting.map(d => `
                <div style="border:1px solid rgba(212,175,55,0.45);border-top:4px solid #d4af37;border-radius:12px;padding:12px;">
                  <span class="yaye-pill yaye-pill-gold">${esc(d.day_name)}</span>
                  <div style="font-weight:800;margin-top:6px;">${esc(d.theme)}</div>
                  <div style="font-size:0.82rem;color:#1e3a8a;font-weight:700;">📖 ${esc(d.verse || '')}</div>
                  <p style="font-size:0.84rem;margin:6px 0 0;">🙏 ${esc(d.prayer_points || '')}</p>
                </div>`).join('')}
            </div>
          </div>

          <div class="p-grid">
            <div id="sec-baptism" class="p-card">
              <h3 style="margin-top:0;">💧 የጥምቀትና አዲስ አማኞች ትምህርት ምዝገባ</h3>
              <form method="POST" action="/baptism-class/add?back=/elders-request&lang=${lang}">
                <input name="student_name" placeholder="ሙሉ ስም *" required />
                <input name="phone" placeholder="ስልክ ቁጥር *" required />
                <input name="teacher_name" placeholder="የሚመርጡት ቀን / አስተማሪ (Optional)" />
                <button type="submit" class="btn-success" style="width:100%;">💧 ለጥምቀት ትምህርት ተመዝገብ</button>
              </form>
            </div>

            <div id="sec-ketena" class="p-card">
              <h3 style="margin-top:0;">🏘️ የቤት ህብረት (ቀጠና) ሳምንታዊ ሪፖርት ላክ</h3>
              <form method="POST" action="/cell-groups/report?back=/elders-request&lang=${lang}">
                <input name="group_name" placeholder="የቀጠናው ስም (ለምሳሌ ቀጠና 1) *" required />
                <div class="p-row">
                  <input type="number" name="attendance" placeholder="የተገኙ ሰዎች ብዛት *" required />
                  <input type="number" step="0.01" name="offering" placeholder="የህብረት መባ (ETB)" value="0" />
                </div>
                <textarea name="summary" rows="2" placeholder="የሳምንቱ ህብረት ማጠቃለያ..."></textarea>
                <button type="submit" class="btn-primary" style="width:100%;">📤 የቀጠና ሪፖርት ላክ</button>
              </form>
            </div>
          </div>

          ${groups.length ? `
            <div class="p-card">
              <h3 style="margin-top:0;">🏘️ የያዬ አጥቢያ የቤት ህብረቶች (ቀጠናዎች)</h3>
              <table>
                <tr><th>ቀጠና</th><th>መሪ</th><th>ስልክ</th><th>የስብሰባ ቀን</th><th>ቦታ</th></tr>
                ${groups.map(g => `<tr><td><strong>${esc(g.group_name)}</strong></td><td>${esc(g.leader_name)}</td><td>${esc(g.leader_phone || '-')}</td><td>${esc(g.meeting_day || '-')}</td><td>${esc(g.location || '-')}</td></tr>`).join('')}
              </table>
            </div>` : ''}`;
        res.send(renderLayout(req, { title: t(lang, 'd8Title'), body }));
    });

    app.post('/elders-request', formLimiter, async (req, res) => {
        const lang = getLang(req);
        try {
            await ready;
            const name = xss(String(req.body.requester_name || '').trim()).slice(0, 120);
            const phone = xss(String(req.body.phone || '').trim()).slice(0, 40);
            const rtype = xss(String(req.body.request_type || 'Prayer Request').trim()).slice(0, 100);
            const details = xss(String(req.body.details || '').trim()).slice(0, 2000);
            if (name && details) {
                await q('INSERT INTO elders_requests (requester_name, phone, request_type, details) VALUES ($1,$2,$3,$4)', [name, phone, rtype, details]);
                sendTelegramAlert(`🙏 *አዲስ የጸሎት/ጉብኝት ጥያቄ!*\nስም: ${name}\nዓይነት: ${rtype}`);
            }
            res.redirect(`/elders-request?ok=1&lang=${lang}`);
        } catch (_) { res.redirect(`/elders-request?lang=${lang}`); }
    });

    // =========================================================================
    // DASHBOARD #9: MEMBERSHIP + FAMILIES (#6) + SUNDAY SCHOOL (#8) + VOLUNTEERS (#10) + TRANSFER LETTER (#21)
    // =========================================================================
    app.get('/membership-form', (req, res) => {
        const lang = getLang(req);
        const code = req.query.code ? String(req.query.code) : '';
        const ok = code ? `
          <div style="background:#dcfce7;color:#166534;padding:14px;border-radius:10px;margin-bottom:14px;">
            ✅ <strong>ምዝገባዎ ተጠናቋል!</strong> መለያ ቁጥርዎ: <strong>${esc(code)}</strong><br/>
            <a href="/member-card/${encodeURIComponent(code)}" class="btn-primary" style="display:inline-block;margin-top:8px;text-decoration:none;">🪪 ዲጂታል መታወቂያዎን ይመልከቱ</a>
          </div>` : (req.query.saved ? `<div style="background:#dcfce7;color:#166534;padding:12px;border-radius:10px;margin-bottom:14px;font-weight:700;">✅ ምዝገባዎ / ጥያቄዎ በተሳካ ሁኔታ ተመዝግቧል!</div>` : '');

        const body = `
          ${pubTabsStyle}
          <div class="p-nav">
            <a href="#sec-member">🪪 የአባልነት ምዝገባ</a>
            <a href="#sec-family">👨‍👩‍👧‍👦 የቤተሰብ ምዝገባ</a>
            <a href="#sec-kids">🧒 የሰንበት ት/ቤት ሕፃናት</a>
            <a href="#sec-volunteer">🤝 የበጎ ፈቃድ አገልጋይ</a>
            <a href="#sec-letter">✉️ የሸኚ ደብዳቤ ጥያቄ</a>
            <a href="/?lang=${lang}" style="margin-left:auto;">🏠 ዋና ገጽ</a>
          </div>
          ${ok}

          <div id="sec-member" class="p-card">
            <h2 style="margin-top:0;">🪪 ${esc(t(lang, 'd9Title'))}</h2>
            <form method="POST" action="/membership-form?lang=${lang}" enctype="multipart/form-data">
              <div class="p-row">
                <input name="full_name" placeholder="ሙሉ ስም ከነአያት *" required />
                <select name="gender"><option value="Male / ወንድ">Male / ወንድ</option><option value="Female / ሴት">Female / ሴት</option></select>
                <input name="phone" placeholder="ስልክ ቁጥር *" required />
              </div>
              <div class="p-row">
                <input name="address" placeholder="መኖሪያ ሰፈር" />
                <select name="ministry">
                  <option value="Congregation / ምዕመን">Congregation / ምዕመን</option>
                  <option value="Choir / መዘምራን">Choir / መዘምራን</option>
                  <option value="Sunday School / ሰንበት ትምህርት ቤት">Sunday School / ሰንበት ትምህርት ቤት</option>
                  <option value="Prayer Team / የጸሎት ቡድን">Prayer Team / የጸሎት ቡድን</option>
                  <option value="Deacons & Ushers / ዲያቆናትና አስተናጋጆች">Deacons & Ushers / ዲያቆናትና አስተናጋጆች</option>
                  <option value="Youth / ወጣቶች">Youth / ወጣቶች</option>
                </select>
                <input name="cell_group" placeholder="የቤት ህብረት (ቀጠና)" />
              </div>
              <label style="font-size:0.85rem;font-weight:700;">የመታወቂያ ፎቶ (Optional):</label>
              <input type="file" name="photo" accept="image/*" />
              <button type="submit" class="btn-success" style="width:100%;">🪪 አባል ሆነህ ተመዝገብ</button>
            </form>
          </div>

          <div class="p-grid">
            <div id="sec-family" class="p-card">
              <h3 style="margin-top:0;">👨‍👩‍👧‍👦 የቤተሰብ ትስስር ምዝገባ (Family Grouping)</h3>
              <form method="POST" action="/families/add?back=/membership-form&lang=${lang}">
                <input name="head_name" placeholder="የአባወራ / ቤተሰብ መሪ ሙሉ ስም *" required />
                <input name="spouse_name" placeholder="የባለቤት ስም (Optional)" />
                <input name="children_names" placeholder="የልጆች ስም (በኮማ ይለዩ)" />
                <div class="p-row">
                  <input type="number" name="members_count" value="2" min="1" placeholder="የቤተሰብ ብዛት" />
                  <input name="phone" placeholder="ስልክ ቁጥር *" required />
                  <input name="ketena" placeholder="ቀጠና" />
                </div>
                <button type="submit" class="btn-primary" style="width:100%;">👨‍👩‍👧‍👦 ቤተሰብ መዝግብ</button>
              </form>
            </div>

            <div id="sec-kids" class="p-card">
              <h3 style="margin-top:0;">🧒 የሰንበት ት/ቤት ሕፃናት ምዝገባ</h3>
              <form method="POST" action="/sunday-school/add?back=/membership-form&lang=${lang}">
                <input name="child_name" placeholder="የልጁ ሙሉ ስም *" required />
                <div class="p-row">
                  <input type="number" name="age" min="2" max="17" placeholder="ዕድሜ *" required />
                  <select name="age_group">
                    <option value="ጀማሪ (4–7 ዓመት)">ጀማሪ (4–7 ዓመት)</option>
                    <option value="መካከለኛ (8–11 ዓመት)">መካከለኛ (8–11 ዓመት)</option>
                    <option value="ታዳጊ (12–15 ዓመት)">ታዳጊ (12–15 ዓመት)</option>
                  </select>
                </div>
                <input name="parent_name" placeholder="የወላጅ ሙሉ ስም *" required />
                <input name="parent_phone" placeholder="የወላጅ ስልክ *" required />
                <button type="submit" class="btn-success" style="width:100%;">🧒 ሕፃን መዝግብ</button>
              </form>
            </div>
          </div>

          <div class="p-grid">
            <div id="sec-volunteer" class="p-card">
              <h3 style="margin-top:0;">🤝 የበጎ ፈቃድ አገልጋይ ምዝገባ</h3>
              <form method="POST" action="/volunteers/apply?back=/membership-form&lang=${lang}">
                <input name="full_name" placeholder="ሙሉ ስም *" required />
                <input name="phone" placeholder="ስልክ ቁጥር *" required />
                <select name="ministry">
                  <option value="መዘምራን / Choir">መዘምራን / Choir</option>
                  <option value="ሚዲያና ድምፅ / Media & Sound">ሚዲያና ድምፅ / Media & Sound</option>
                  <option value="አስተናጋጅና ጽዳት / Ushers">አስተናጋጅና ጽዳት / Ushers</option>
                  <option value="ወንጌል ስርጭት / Evangelism">ወንጌል ስርጭት / Evangelism</option>
                  <option value="ሰንበት ት/ቤት / Sunday School">ሰንበት ት/ቤት / Sunday School</option>
                </select>
                <input name="availability" placeholder="የሚመችዎት ቀን (እሁድ / ቅዳሜ)" />
                <button type="submit" class="btn-primary" style="width:100%;">🤝 ለአገልግሎት ተመዝገብ</button>
              </form>
            </div>

            <div id="sec-letter" class="p-card">
              <h3 style="margin-top:0;">✉️ የመዘዋወሪያ / የምስክርነት ደብዳቤ ጥያቄ</h3>
              <form method="POST" action="/transfer-letter/request?back=/membership-form&lang=${lang}">
                <input name="member_name" placeholder="ሙሉ ስም *" required />
                <input name="member_code" placeholder="የአባልነት መለያ ኮድ (Optional)" />
                <input name="destination_church" placeholder="የሚሄዱበት ቤተክርስቲያን / አድራሻ *" required />
                <select name="letter_type">
                  <option value="የአባልነት መዘዋወሪያ (ሸኚ) ደብዳቤ">የመዘዋወሪያ (ሸኚ) ደብዳቤ</option>
                  <option value="የመልካም ምስክርነት ደብዳቤ">የምስክርነት ደብዳቤ</option>
                </select>
                <button type="submit" class="btn-success" style="width:100%;">✉️ ደብዳቤ ጠይቅ (ጸሐፊው ያትምልዎታል)</button>
              </form>
            </div>
          </div>`;
        res.send(renderLayout(req, { title: t(lang, 'd9Title'), body }));
    });

    app.post('/membership-form', formLimiter, upload.single('photo'), async (req, res) => {
        const lang = getLang(req);
        try {
            await ready;
            const photoFile = await saveFileToDb(req.file);
            const fullName = xss(String(req.body.full_name || '').trim()).slice(0, 120);
            const gender = xss(String(req.body.gender || '').trim()).slice(0, 30);
            const phone = xss(String(req.body.phone || '').trim()).slice(0, 40);
            const address = xss(String(req.body.address || '').trim()).slice(0, 150);
            const ministry = xss(String(req.body.ministry || '').trim()).slice(0, 100);
            const cellGroup = xss(String(req.body.cell_group || '').trim()).slice(0, 80);
            const memberCode = 'YAYE-' + new Date().getFullYear() + '-' + crypto.randomInt(1000, 9999);
            await q('INSERT INTO members (member_code, full_name, gender, phone, address, ministry, cell_group, photo_file) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)', [
                memberCode, fullName, gender, phone, address, ministry, cellGroup, photoFile
            ]);
            sendTelegramAlert(`🪪 *አዲስ አባል ተመዝግቧል!*\nስም: ${fullName}\nመለያ: ${memberCode}`);
            res.redirect(`/membership-form?code=${encodeURIComponent(memberCode)}&lang=${lang}`);
        } catch (_) { res.redirect(`/membership-form?lang=${lang}`); }
    });

    // =========================================================================
    // DASHBOARD #10: PUBLIC HUB + SERMONS (#1) + HYMNS (#2) + BIBLE PLAN (#3) + CALENDAR (#14) + GALLERY (#15) + SUMMARY (#25)
    // =========================================================================
    app.get('/public-hub', async (req, res) => {
        const lang = getLang(req);
        await ready;
        const announcements = await q('SELECT * FROM announcements ORDER BY id DESC LIMIT 15');
        const sermons = await q('SELECT * FROM sermons ORDER BY id DESC LIMIT 12');
        const hymnQ = String(req.query.hq || '').trim();
        const hymns = hymnQ
            ? await q('SELECT * FROM hymns WHERE title ILIKE $1 OR lyrics ILIKE $1 ORDER BY id DESC LIMIT 20', [`%${hymnQ}%`])
            : await q('SELECT * FROM hymns ORDER BY id DESC LIMIT 12');
        const calendar = await q('SELECT * FROM church_calendar ORDER BY event_date ASC, id DESC LIMIT 15');
        const photos = await q('SELECT * FROM gallery_photos ORDER BY id DESC LIMIT 12');
        const rosters = await q('SELECT * FROM duty_rosters ORDER BY id DESC LIMIT 5');
        const banks = await q('SELECT * FROM bank_accounts WHERE is_active = TRUE ORDER BY id ASC');
        const mCount = (await qOne('SELECT COUNT(*)::int AS c FROM members'))?.c || 0;
        const fCount = (await qOne('SELECT COUNT(*)::int AS c FROM families'))?.c || 0;
        const kCount = (await qOne('SELECT COUNT(*)::int AS c FROM sunday_school'))?.c || 0;

        const bibleDays = [
            ['ቀን 1', 'ዘፍጥረት 1–3 • መዝ 1'], ['ቀን 2', 'ማቴዎስ 1–3 • መዝ 8'], ['ቀን 3', 'ማቴዎስ 4–6 • መዝ 23'],
            ['ቀን 4', 'ዮሐንስ 1–3 • መዝ 27'], ['ቀን 5', 'ዮሐንስ 4–6 • መዝ 34'], ['ቀን 6', 'ዮሐንስ 10–12 • መዝ 51'],
            ['ቀን 7', 'ዮሐንስ 14–16 • መዝ 91'], ['ቀን 8', 'ሮሜ 1–4 • መዝ 103'], ['ቀን 9', 'ሮሜ 5–8 • መዝ 121'],
            ['ቀን 10', 'ኤፌሶን 1–3 • ምሳሌ 3'], ['ቀን 11', 'ፊልጵስዩስ 1–4 • ኢሳ 40'], ['ቀን 12', 'ቆላስይስ 1–4 • መዝ 150']
        ];

        const body = `
          ${pubTabsStyle}
          ${renderPublicHeroBanner({ verse: esc(getVerseOfTheDay(lang)) })}
          <div class="p-nav">
            <a href="#hub-ann">📢 ማስታወቂያ</a>
            <a href="#hub-sermons">🎧 ስብከቶች</a>
            <a href="#hub-hymns">🎵 መዝሙር ደብተር</a>
            <a href="#hub-bible">📖 የንባብ ዕቅድ</a>
            <a href="#hub-cal">📅 ካላንደር</a>
            <a href="#hub-gallery">🖼️ ፎቶ ጋለሪ</a>
            <a href="#hub-roster">📋 ተረኛ</a>
            <a href="/?lang=${lang}" style="margin-left:auto;">🏠 ዋና ገጽ</a>
          </div>

          <div class="yaye-stats-row">
            <div class="yaye-stat-card"><div class="yaye-stat-val" data-count="${mCount}">${mCount}</div><div class="yaye-stat-lbl">አባላት</div></div>
            <div class="yaye-stat-card"><div class="yaye-stat-val" data-count="${fCount}">${fCount}</div><div class="yaye-stat-lbl">ቤተሰቦች</div></div>
            <div class="yaye-stat-card"><div class="yaye-stat-val" data-count="${kCount}">${kCount}</div><div class="yaye-stat-lbl">ሰንበት ት/ቤት</div></div>
          </div>

          <div id="hub-ann" class="p-card">
            <h2 style="margin-top:0;">📢 የቤተክርስቲያን ማስታወቂያዎች</h2>
            ${announcements.length ? announcements.map(a => `
              <div style="border-left:4px solid #1e3a8a;background:rgba(30,58,138,0.05);padding:12px 14px;border-radius:10px;margin-bottom:10px;">
                <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
                  <strong>${esc(a.title)}</strong>
                  <span class="yaye-pill yaye-pill-gold">${esc(a.category || 'ማስታወቂያ')} ${a.event_date ? '• ' + esc(a.event_date) : ''}</span>
                </div>
                <p style="margin:6px 0 0;line-height:1.55;">${esc(a.body)}</p>
              </div>`).join('') : '<p>አዲስ ማስታወቂያ የለም።</p>'}
          </div>

          <div id="hub-sermons" class="p-card">
            <h3 style="margin-top:0;">🎧 የስብከትና መዝሙር ቤተ-መጻሕፍት (Sermons & Media)</h3>
            <div class="p-grid">
              ${sermons.length ? sermons.map(s => `
                <div style="border:1px solid rgba(148,163,184,0.35);border-radius:12px;padding:12px;">
                  <span class="yaye-pill yaye-pill-blue">${esc(s.category)}</span>
                  <h4 style="margin:8px 0 4px;">${esc(s.title)}</h4>
                  <div style="font-size:0.8rem;color:#b45309;font-weight:700;">🎙️ ${esc(s.preacher || '-')} • ${esc(s.service_date || '')}</div>
                  <p style="font-size:0.84rem;margin:6px 0;">${esc(s.notes || '')}</p>
                  ${s.media_url ? `<a href="${esc(s.media_url)}" target="_blank" rel="noopener" class="btn-success" style="text-decoration:none;display:inline-block;padding:5px 12px;font-size:0.8rem;">▶️ አዳምጥ / እይ</a>` : ''}
                </div>`).join('') : '<p>ጸሐፊው ወይም ሽማግሌዎች ስብከቶችን ሲጭኑ እዚህ ይታያሉ።</p>'}
            </div>
          </div>

          <div id="hub-hymns" class="p-card">
            <h3 style="margin-top:0;">🎵 ዲጂታል የመዝሙር ደብተር (Hymns & Lyrics)</h3>
            <form method="GET" action="/public-hub#hub-hymns" class="p-row" style="margin-bottom:12px;">
              <input name="hq" value="${esc(hymnQ)}" placeholder="በመዝሙር ርዕስ ወይም ግጥም ፈልግ..." />
              <button type="submit" class="btn-primary">🔍 ፈልግ</button>
            </form>
            ${hymns.map(h => `
              <details style="border:1px solid rgba(148,163,184,0.35);border-radius:10px;padding:10px 12px;margin-bottom:8px;">
                <summary style="cursor:pointer;font-weight:800;">🎵 #${esc(h.hymn_no || h.id)} — ${esc(h.title)} <span class="yaye-pill yaye-pill-gold">${esc(h.language)}</span></summary>
                <pre style="white-space:pre-wrap;font-family:inherit;line-height:1.7;margin:10px 0 0;font-size:0.92rem;">${esc(h.lyrics)}</pre>
              </details>`).join('')}
          </div>

          <div id="hub-bible" class="p-card">
            <h3 style="margin-top:0;">📖 የዕለቱ የመጽሐፍ ቅዱስ ንባብ ዕቅድ (<span id="hubBpPct" style="color:#15803d;">0%</span>)</h3>
            <div class="p-bar"><div id="hubBpBar" class="p-fill" style="width:0%;"></div></div>
            <div class="p-grid" style="margin-top:10px;">
              ${bibleDays.map(([d, ch], i) => `
                <div style="border:1px solid rgba(148,163,184,0.35);border-radius:10px;padding:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
                  <div><strong>${d}</strong><br/><small>${ch}</small></div>
                  <button type="button" class="btn-primary hub-bp-btn" data-i="${i}" onclick="toggleHubBp(${i})" style="padding:5px 10px;font-size:0.76rem;">✓ አንብቤያለሁ</button>
                </div>`).join('')}
            </div>
            <script>
              (function(){
                var k='yaye-hub-bp-v1', arr=JSON.parse(localStorage.getItem(k)||'[]'), tot=${bibleDays.length};
                function draw(){
                  document.querySelectorAll('.hub-bp-btn').forEach(function(b){
                    var i=Number(b.getAttribute('data-i'));
                    if(arr.indexOf(i)!==-1){ b.style.background='#15803d'; b.textContent='✅ ተነቧል'; }
                    else { b.style.background='#1e3a8a'; b.textContent='✓ አንብቤያለሁ'; }
                  });
                  var p=Math.round((arr.length/tot)*100);
                  document.getElementById('hubBpPct').textContent=p+'%';
                  document.getElementById('hubBpBar').style.width=p+'%';
                }
                window.toggleHubBp=function(i){ var x=arr.indexOf(i); if(x===-1)arr.push(i); else arr.splice(x,1); localStorage.setItem(k,JSON.stringify(arr)); draw(); };
                draw();
              })();
            </script>
          </div>

          <div id="hub-cal" class="p-card">
            <h3 style="margin-top:0;">📅 የቤተክርስቲያን ዓመታዊ ካላንደር (Upcoming Events)</h3>
            <div class="p-grid">
              ${calendar.length ? calendar.map(e => `
                <div style="border-left:4px solid #b45309;background:rgba(212,175,55,0.08);padding:10px 12px;border-radius:10px;">
                  <span class="yaye-pill yaye-pill-blue">📅 ${esc(e.event_date)}</span>
                  ${e.ethiopian_date ? `<small style="color:#b45309;font-weight:700;"> 🇪🇹 ${esc(e.ethiopian_date)}</small>` : ''}
                  <div style="font-weight:800;margin-top:5px;">${esc(e.title)}</div>
                  <div style="font-size:0.84rem;">${esc(e.details || '')}</div>
                </div>`).join('') : '<p>የካላንደር ፕሮግራሞች ሲመዘገቡ እዚህ ይታያሉ።</p>'}
            </div>
          </div>

          <div id="hub-gallery" class="p-card">
            <h3 style="margin-top:0;">🖼️ የቤተክርስቲያን ፎቶ ጋለሪ (Photo Gallery)</h3>
            <div class="p-grid">
              ${photos.length ? photos.map(p => `
                <div style="border:1px solid rgba(148,163,184,0.3);border-radius:12px;overflow:hidden;">
                  <img src="/files/${encodeURIComponent(p.photo_file)}" alt="${esc(p.caption)}" style="width:100%;height:180px;object-fit:cover;display:block;" />
                  <div style="padding:8px 10px;"><span class="yaye-pill yaye-pill-gold">${esc(p.album)}</span><div style="font-weight:700;margin-top:4px;font-size:0.86rem;">${esc(p.caption)}</div></div>
                </div>`).join('') : '<p>ጸሐፊው ፎቶዎችን ሲጭን እዚህ ይታያሉ።</p>'}
            </div>
          </div>

          <div id="hub-roster" class="p-card">
            <h3 style="margin-top:0;">📋 የሳምንቱ የአገልጋዮች ተረኛ ሰንጠረዥ</h3>
            <table>
              <tr><th>ቀን</th><th>መድረክ መሪ</th><th>ሰባኪ</th><th>መዘምራን</th><th>ድምፅ</th><th>አስተናጋጅ</th></tr>
              ${rosters.length ? rosters.map(r => `<tr><td><strong>${esc(r.service_date)}</strong></td><td>${esc(r.worship_leader || '-')}</td><td>${esc(r.preacher || '-')}</td><td>${esc(r.choir_group || '-')}</td><td>${esc(r.sound_tech || '-')}</td><td>${esc(r.ushers || '-')}</td></tr>`).join('') : '<tr><td colspan="6">ተረኛ ገና አልተመዘገበም።</td></tr>'}
            </table>
          </div>

          <div class="p-card">
            <h3 style="margin-top:0;">🏦 የአስራትና ልዩ ስጦታ ባንክ አካውንቶች</h3>
            <ul>${banks.length ? banks.map(b => `<li><strong>${esc(b.bank_name)}:</strong> ${esc(b.account_name)} — <code>${esc(b.account_number)}</code></li>`).join('') : '<li>የባንክ አካውንት መረጃ በቅርቡ ይጨመራል።</li>'}</ul>
            <a href="/special-gifts?lang=${lang}" class="btn-success" style="text-decoration:none;display:inline-block;">🎁 ልዩ ስጦታ / ቃል ኪዳን ለመላክ &rarr;</a>
          </div>`;
        res.send(renderLayout(req, { title: t(lang, 'd10Title'), body }));
    });

    // ---- VERIFY MEMBER QR ENDPOINT ----
    app.get('/verify-member/:code', async (req, res) => {
        const lang = getLang(req);
        const code = String(req.params.code || '').trim();
        let member = null;
        try {
            await ready;
            member = await qOne('SELECT * FROM members WHERE member_code = $1', [code]);
        } catch (_) {}
        const body = member
            ? `<div class="card" style="max-width:460px;margin:24px auto;padding:24px;text-align:center;">
                 <div style="font-size:48px;">✅</div><h2 style="color:#15803d;">Verified Active Member</h2>
                 <p><strong>ስም:</strong> ${esc(member.full_name)}</p><p><strong>መለያ:</strong> ${esc(member.member_code)}</p>
                 <p><strong>ዘርፍ:</strong> ${esc(member.ministry || '-')}</p>
                 <a href="/member-card/${encodeURIComponent(member.member_code)}">🪪 መታወቂያ ካርድ ክፈት</a>
               </div>`
            : `<div class="card" style="max-width:460px;margin:24px auto;padding:24px;text-align:center;">
                 <div style="font-size:48px;">❌</div><h2 style="color:#dc2626;">Member Not Found</h2>
                 <p>መለያ ቁጥር <strong>${esc(code)}</strong> አልተገኘም።</p><a href="/?lang=${lang}">&larr; Home</a>
               </div>`;
        res.send(renderLayout(req, { title: 'Verify Member', body }));
    });
};
