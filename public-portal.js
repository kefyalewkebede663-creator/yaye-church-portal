const { renderPublicHeroBanner, sendTelegramAlert } = require('./upgrade-middleware');
const { getActiveLang, L, getEthiopianNow, renderLangSwitcherBar } = require('./trilingual-ethiopian');
/**
 * public-portal.js — 100% Trilingual (Amharic / English / Sidaamu Afoo)
 * Home (10 Dashboards), Staff Login, & 5 Integrated Public Dashboards (#6–#10)
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const xss = require('xss');
const bwipjs = require('bwip-js');
const rateLimit = require('express-rate-limit');
const { t, getVerseOfTheDay } = require('./i18n');
const { esc, money, renderLayout } = require('./ui-theme');

module.exports = function mountPublicPortal(app, ctx) {
    const { q, qOne, ready, upload, uploadDir, saveFileToDb, logActivity } = ctx;

    const formLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 60, standardHeaders: true, legacyHeaders: false });
    const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 25, standardHeaders: true, legacyHeaders: false });

    const roleRoute = (role) => ({
        chairperson: '/chairperson', secretary: '/secretary', treasurer: '/treasurer',
        auditor: '/auditor', deacon: '/deacon', elders: '/elders'
    })[role] || '/';

    const staffManageBar = (req, lang, targetHref, labelAm, labelEn, labelSid) => {
        const u = req.session && req.session.user;
        if (!u) return '';
        return `
          <div class="no-print" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;background:linear-gradient(90deg,#1e3a8a,#b45309);color:#fff;padding:9px 14px;border-radius:12px;margin-bottom:12px;border:1px solid #fde047;">
            <span style="font-size:0.84rem;font-weight:700;">⚙️ ${L(lang, 'በመሪነት ገብተዋል', 'Logged in as Staff', 'Massagaanchu Gara')}: <strong>${esc(u.full_name)}</strong></span>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <a href="${targetHref}?lang=${lang}" style="background:#fef08a;color:#0b192c;padding:5px 12px;border-radius:999px;font-size:0.78rem;font-weight:800;text-decoration:none;">✏️ ${L(lang, labelAm, labelEn, labelSid)}</a>
              <a href="${roleRoute(u.role)}?lang=${lang}" style="background:rgba(255,255,255,0.2);color:#fff;padding:5px 12px;border-radius:999px;font-size:0.78rem;font-weight:700;text-decoration:none;">📊 ${L(lang, 'የራሴ ዳሽቦርድ', 'My Dashboard', 'Umi Daashiboorde')}</a>
            </div>
          </div>`;
    };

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

    // ---- Persistent file serving ----
    app.get('/files/:name', async (req, res) => {
        const name = path.basename(String(req.params.name || ''));
        if (!name || name.startsWith('.')) return res.status(404).end();
        const fp = path.join(uploadDir, name);
        if (fs.existsSync(fp)) { res.setHeader('Cache-Control', 'public, max-age=86400'); return res.sendFile(fp); }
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
        if (qrCache.has(txt)) { res.setHeader('Cache-Control', 'public, max-age=86400'); return res.type('png').send(qrCache.get(txt)); }
        try {
            const png = await bwipjs.toBuffer({ bcid: 'qrcode', text: txt, scale: 4, paddingwidth: 2, paddingheight: 2, backgroundcolor: 'FFFFFF', barcolor: '000000' });
            if (qrCache.size > 200) qrCache.delete(qrCache.keys().next().value);
            qrCache.set(txt, png);
            res.setHeader('Cache-Control', 'public, max-age=86400');
            res.type('png').send(png);
        } catch (_) { res.status(500).end(); }
    });

    // ---- HOME: 10-Dashboard Master Hub (100% Trilingual) ----
    app.get('/', async (req, res) => {
        const lang = getActiveLang(req);
        let stats = { members: 0, prayers: 0, announcements: 0 };
        try {
            await ready;
            const mRow = await qOne('SELECT COUNT(*)::int AS c FROM members');
            const pRow = await qOne('SELECT COUNT(*)::int AS c FROM elders_requests');
            const aRow = await qOne('SELECT COUNT(*)::int AS c FROM announcements');
            stats = { members: mRow ? mRow.c : 0, prayers: pRow ? pRow.c : 0, announcements: aRow ? aRow.c : 0 };
        } catch (_) {}

        const staffBadge = L(lang, '🔐 የመሪዎች ዳሽቦርድ', '🔐 Staff Login', '🔐 Massaagaanote');
        const openBadge = L(lang, '🌐 ለሁሉም ክፍት', '🌐 Open Access', '🌐 Baalaho Fano');
        const openLoginBadge = L(lang, '🙏 ክፍት + የሽማግሌዎች መግቢያ', '🙏 Open + Elders Login', '🙏 Fano + Cimeeyye');
        const enterTxt = L(lang, 'ክፈት →', 'Open →', 'Fani →');

        const cards = [
            { icon: '👑', title: L(lang, '1. የቤተክርስቲያን ሊቀመንበር', '1. Church Chairperson', '1. Beetete Kiristaane Umo'), desc: L(lang, 'አጠቃላይ ቁጥጥር፣ አስቸኳይ ባነር፣ የወጪ ማጽደቂያ፣ ስታቲስቲክስ፣ ቃለ-ጉባኤ እና ባክአፕ', 'Master oversight, emergency alert, expense approvals, analytics, minutes & backup', 'Xaphooma harunsa, rakkino egensiisa, fulo kaajjisha, istaatistikse, qale-gubae'), href: `/chairperson?lang=${lang}`, badge: staffBadge, grad: 'linear-gradient(135deg,#0f172a 0%,#1e3a8a 60%,#b45309 100%)' },
            { icon: '📝', title: L(lang, '2. የቤተክርስቲያን ጸሐፊ', '2. Church Secretary', '2. Beetete Kiristaane Borreessaanchu'), desc: L(lang, 'አባላት፣ ቤተሰቦች፣ ሰንበት ት/ቤት፣ በጎ ፈቃደኞች፣ ሸኚ ደብዳቤ፣ ካላንደር፣ ጋለሪ፣ ስብከት እና መዝሙር', 'Members, families, Sunday school, volunteers, transfer letters, calendar, gallery & sermons', 'Miilla, maatete borro, Sambatu roso, soqqamaano, sokka, kalaandare, fotonna faarso'), href: `/secretary?lang=${lang}`, badge: staffBadge, grad: 'linear-gradient(135deg,#1e3a8a 0%,#2563eb 60%,#0284c7 100%)' },
            { icon: '💰', title: L(lang, '3. የቤተክርስቲያን ገንዘብ ያዥ', '3. Church Treasurer', '3. Woxu Amadaanchu (Treasurer)'), desc: L(lang, 'ገቢና ወጪ (በራሱ የኢትዮጵያ ቀንና ሰዓት)፣ ደረሰኝ፣ በጀት፣ የልማት ባር፣ ቃል ኪዳን እና በጎ አድራጎት', 'Auto Ethiopian Date & Time ledger, receipts, budgets, fundraising, pledges & charity', 'Eo nna fulo (Itiyophiyu barrinna saatenni), risiite, bajete, latishsha nna qaale'), href: `/treasurer?lang=${lang}`, badge: staffBadge, grad: 'linear-gradient(135deg,#064e3b 0%,#059669 60%,#d97706 100%)' },
            { icon: '🔍', title: L(lang, '4. የውስጥ ኦዲተር', '4. Internal Auditor', '4. Giddoyidi Odiitera'), desc: L(lang, 'የሂሳብ ማረጋገጫ (Verify/Flag)፣ የወጪ፣ የቃል ኪዳን፣ የበጎ አድራጎት እና የመባ ኦዲት', 'Independent financial verification, red-flag notes, expense & offering cross-check', 'Woxu buuxo (Verify/Flag), fulo, qaale, kaa\'lo nna diyaaqoona qorqorro'), href: `/auditor?lang=${lang}`, badge: staffBadge, grad: 'linear-gradient(135deg,#4c1d95 0%,#7c3aed 60%,#2563eb 100%)' },
            { icon: '🧺', title: L(lang, '5. የዲያቆናት ዳሽቦርድ', '5. Deacons Dashboard', '5. Diyaaqoona Daashiboorde'), desc: L(lang, 'የመባ ቆጠራና የተሳታፊዎች ቆጠራ (በራሱ የኢትዮጵያ ቀንና ሰዓት)፣ QR Check-In እና የድሆች መርጃ', 'Auto Ethiopian Date & Time offering & attendance tracker, QR check-in & charity aid', 'Woxu aatto nna afama (Itiyophiyu barrinna saatenni), QR Check-In nna kaa\'lo'), href: `/deacon?lang=${lang}`, badge: staffBadge, grad: 'linear-gradient(135deg,#7c2d12 0%,#d97706 65%,#f59e0b 100%)' },
            { icon: '🎁', title: L(lang, '6. ልዩ ስጦታ እና የልማት ገቢ', '6. Special Gifts & Fundraising', '6. Baxxino Aatto nna Latishsha'), desc: L(lang, 'ልዩ ስጦታ መላኪያ፣ የሕንጻና ልማት ገቢ ባር፣ ቃል ኪዳን መግቢያ እና የግል አስራት ታሪክ', 'Send special gifts, fundraising progress bar, member pledges & personal giving lookup', 'Baxxino aatto soyi, latishshu woxu barra, qaale e\'a nna uminke aatto keeshsho'), href: `/special-gifts?lang=${lang}`, badge: openBadge, grad: 'linear-gradient(135deg,#881337 0%,#e11d48 60%,#f59e0b 100%)' },
            { icon: '💬', title: L(lang, '7. የአስተያየት ሳጥን፣ ድምፅ እና ምስክርነት', '7. Suggestions, Polls & Testimonies', '7. Hedo, Huuro nna Naqaasha'), desc: L(lang, 'ሀሳብና ጥቆማ፣ የምዕመናን ድምፅ መስጫ (Polls) እና የምስክርነት ግድግዳ', 'Suggestion box (named or anonymous), live church polls & testimonies praise wall', 'Hedo saaxine, amma\'naanote huuro (Polls) nna Maganu looso naqaashsha'), href: `/suggestions?lang=${lang}`, badge: openBadge, grad: 'linear-gradient(135deg,#134e4a 0%,#0d9488 60%,#0284c7 100%)' },
            { icon: '🙏', title: L(lang, '8. የሽማግሌዎችና የጸሎት አገልግሎት', '8. Elders & Pastoral Care', '8. Cimeeyyete nna Huucatto Soqqansho'), desc: L(lang, 'የጸሎትና ጉብኝት ጥያቄ፣ የሳምንቱ ጾምና ጸሎት፣ የጥምቀት ትምህርት እና የቀጠና ህብረቶች', 'Prayer & visit requests, weekly fasting guide, baptism class & cell group hub', 'Huucatto xa\'mo, lamalate soomonna huucatto, cuu\'mate roso nna qaxana'), href: `/elders-request?lang=${lang}`, badge: openLoginBadge, grad: 'linear-gradient(135deg,#581c87 0%,#9333ea 60%,#db2777 100%)' },
            { icon: '🪪', title: L(lang, '9. የአባልነት፣ ቤተሰብ እና አገልጋይ ምዝገባ', '9. Membership, Family & Volunteers', '9. Miilimma, Maate nna Soqqamaano'), desc: L(lang, 'የአባልነት ዲጂታል ID፣ የቤተሰብ መዝገብ፣ ሰንበት ት/ቤት፣ በጎ ፈቃደኞች እና የሸኚ ደብዳቤ', 'Member registration + QR ID, family grouping, Sunday school, volunteers & transfer letter', 'Miilimma borreessa + QR ID, maatete borro, Sambatu roso, soqqamaano nna sokka'), href: `/membership-form?lang=${lang}`, badge: openBadge, grad: 'linear-gradient(135deg,#14532d 0%,#16a34a 60%,#0d9488 100%)' },
            { icon: '📢', title: L(lang, '10. የህዝብ ማስታወቂያና መንፈሳዊ ማዕከል', '10. Public Church Reading Hub', '10. Egensiisunna Ayyaanaamittete Ma\'ikela'), desc: L(lang, 'ማስታወቂያ፣ ስብከቶች፣ መዝሙር ደብተር፣ የመጽሐፍ ቅዱስ ንባብ ዕቅድ፣ ካላንደር፣ ጋለሪ እና ተረኛ', 'Announcements, sermons, digital hymn book, Bible plan, calendar, gallery & roster', 'Egensiissa, lallawa, faarso maxaafa, Qullaawu Maxaafi nabbabo, kalaandare nna foto'), href: `/public-hub?lang=${lang}`, badge: openBadge, grad: 'linear-gradient(135deg,#991b1b 0%,#b45309 55%,#1e3a8a 100%)' }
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
                <span style="font-weight:900;font-size:13px">${esc(enterTxt)}</span>
              </div>
            </a>`).join('');

        const body = `
          ${renderLangSwitcherBar(req, lang)}
          ${renderPublicHeroBanner({ lang, verse: esc(getVerseOfTheDay(lang)), stats })}
          <div class="hub-grid">${gridHtml}</div>${ctx.renderChurchContactCard ? ctx.renderChurchContactCard(lang) : ""}`;
        res.send(renderLayout(req, { title: t(lang, 'churchName'), body }));
    });

    // ---- UNIFIED STAFF LOGIN (Trilingual) ----
    app.get('/login', (req, res) => {
        const lang = getActiveLang(req);
        const preRole = String(req.query.role || '').toLowerCase();
        const err = req.query.err === 'locked' ? L(lang, '🔒 ይህ መለያ በሊቀመንበሩ ለጊዜው ታግዷል።', '🔒 This account is currently suspended by the Chairperson.', '🔒 Kuni akawunte cufamino.') : (req.query.err ? L(lang, 'የተሳሳተ መለያ ስም ወይም ፓስወርድ!', 'Invalid username or password!', 'Soorrishammino su\'ma woy paasworde!') : '');
        const roleOpts = [
            ['chairperson', '👑 1. ' + L(lang, 'የቤተክርስቲያን ሊቀመንበር', 'Church Chairperson', 'Beetete Kiristaane Umo')],
            ['secretary', '📝 2. ' + L(lang, 'የቤተክርስቲያን ጸሐፊ', 'Church Secretary', 'Borreessaanchu')],
            ['treasurer', '💰 3. ' + L(lang, 'የቤተክርስቲያን ገንዘብ ያዥ', 'Church Treasurer', 'Woxu Amadaanchu')],
            ['auditor', '🔍 4. ' + L(lang, 'የውስጥ ኦዲተር', 'Internal Auditor', 'Odiitera')],
            ['deacon', '🧺 5. ' + L(lang, 'የዲያቆናት ዳሽቦርድ', 'Deacons Dashboard', 'Diyaaqoona')],
            ['elders', '🙏 8. ' + L(lang, 'የሽማግሌዎች ዳሽቦርድ', 'Elders Council', 'Cimeeyye')]
        ].map(([val, label]) => `<option value="${val}" ${preRole === val ? 'selected' : ''}>${esc(label)}</option>`).join('');

        const body = `
          ${renderLangSwitcherBar(req, lang)}
          <div class="card" style="max-width:480px;margin:20px auto;padding:24px;">
            <h2 style="margin-top:0;">🔐 ${L(lang, 'የመሪዎች እና ሽማግሌዎች መግቢያ', 'Staff & Elders Login', 'Massaagaanotenna Cimeeyyete E\'o')}</h2>
            ${err ? `<div style="background:#fee2e2;color:#991b1b;padding:10px;border-radius:8px;margin-bottom:12px;">${esc(err)}</div>` : ''}
            <form method="POST" action="/login?lang=${lang}">
              <label style="display:block;font-weight:700;margin-bottom:6px;">${L(lang, 'የኃላፊነት ድርሻ', 'Select Role', 'Loosu Qeecha')}</label>
              <select name="role" required>${roleOpts}</select>
              <label style="display:block;font-weight:700;margin-bottom:6px;">${L(lang, 'መለያ ስም (Username)', 'Username', 'Horonsi\'raanchu Su\'ma')}</label>
              <input name="username" required autocomplete="username" />
              <label style="display:block;font-weight:700;margin-bottom:6px;">${L(lang, 'የይለፍ ቃል (Password)', 'Password', 'Paasworde')}</label>
              <input type="password" name="password" required autocomplete="current-password" />
              <button type="submit" class="btn-primary" style="width:100%;">${L(lang, 'ግባ (Login)', 'Login', 'Ei (Login)')}</button>
            </form>
            <div style="margin-top:16px;text-align:center;"><a href="/?lang=${lang}">&larr; ${L(lang, 'ወደ ዋናው ገጽ', 'Back to Home', 'Umi Qoolira')}</a></div>
          </div>`;
        res.send(renderLayout(req, { title: L(lang, 'የመሪዎች መግቢያ', 'Staff Login', 'Massaagaanote E\'o'), body }));
    });

    app.post('/login', loginLimiter, async (req, res) => {
        const lang = getActiveLang(req);
        const role = String(req.body.role || '').trim().toLowerCase();
        const username = String(req.body.username || '').trim();
        const password = String(req.body.password || '');
        try {
            await ready;
            const user = await qOne('SELECT * FROM staff_users WHERE role = $1 AND LOWER(username) = LOWER($2)', [role, username]);
            if (!user || !(await bcrypt.compare(password, user.password_hash))) {
                if (ctx.recordLoginAttempt) await ctx.recordLoginAttempt(req, role, username, false, 'Wrong credentials');
                return res.redirect(`/login?role=${encodeURIComponent(role)}&err=1&lang=${lang}`);
            }
            if (user.is_locked && user.role !== 'chairperson') {
                if (ctx.recordLoginAttempt) await ctx.recordLoginAttempt(req, role, username, false, 'Account Locked');
                return res.redirect(`/login?role=${encodeURIComponent(role)}&err=locked&lang=${lang}`);
            }
            req.session.user = { id: user.id, role: user.role, username: user.username, full_name: user.full_name };
            await logActivity(req, 'LOGIN', `Role ${user.role} logged in`);
            if (ctx.recordLoginAttempt) await ctx.recordLoginAttempt(req, user.role, user.username, true, 'OK');
            res.redirect(`${roleRoute(user.role)}?lang=${lang}`);
        } catch (_) { res.redirect(`/login?role=${encodeURIComponent(role)}&err=1&lang=${lang}`); }
    });

    app.get('/logout', (req, res) => {
        const lang = getActiveLang(req);
        if (req.session) req.session.destroy(() => {});
        res.redirect(`/?lang=${lang}`);
    });

    // =========================================================================
    // DASHBOARD #6: SPECIAL GIFTS (100% Trilingual + Auto Eth Date/Time)
    // =========================================================================
    app.get('/special-gifts', async (req, res) => {
        const lang = getActiveLang(req);
        await ready;
        const banks = await q('SELECT * FROM bank_accounts WHERE is_active = TRUE ORDER BY id ASC');
        const campaigns = await q('SELECT * FROM fundraising_campaigns ORDER BY id DESC');
        const lookupPhone = String(req.query.lookup_phone || '').trim();
        let myGifts = [], myPledges = [];
        if (lookupPhone.length >= 6) {
            myGifts = await q('SELECT * FROM special_gifts WHERE phone ILIKE $1 ORDER BY id DESC LIMIT 20', [`%${lookupPhone}%`]);
            myPledges = await q('SELECT * FROM member_pledges WHERE phone ILIKE $1 ORDER BY id DESC LIMIT 15', [`%${lookupPhone}%`]);
        }
        const bankHtml = banks.length
            ? banks.map(b => `<li><strong>${esc(b.bank_name)}:</strong> ${esc(b.account_name)} — <code>${esc(b.account_number)}</code></li>`).join('')
            : '<li><strong>CBE / Telebirr:</strong> Yaye Local Church</li>';
        const ok = (req.query.ok || req.query.saved) ? `<div style="background:#dcfce7;color:#166534;padding:12px;border-radius:10px;margin-bottom:14px;font-weight:700;">✅ ${L(lang, 'በተሳካ ሁኔታ ተመዝግቧል! እግዚአብሔር ይባርክዎ።', 'Recorded successfully! God bless you.', 'Garunni borreessamino! Maganu maassi\'rohe.')}</div>` : '';

        const body = `
          ${pubTabsStyle}
          ${renderLangSwitcherBar(req, lang)}
          ${staffManageBar(req, lang, "/treasurer", "በገንዘብ ያዥ ዳሽቦርድ አስተካክል", "Manage in Treasurer Dashboard", "Woxu Daashiboordera Gashshi")}
          <div class="p-nav">
            <a href="#sec-give">🎁 ${L(lang, 'ልዩ ስጦታ', 'Special Gift', 'Baxxino Aatto')}</a>
            <a href="#sec-fundraising">🏗️ ${L(lang, 'የልማት ገቢ ባር', 'Fundraising', 'Latishsha')}</a>
            <a href="#sec-pledge">🤝 ${L(lang, 'ቃል ኪዳን ግባ', 'Make Pledge', 'Qaale E\'a')}</a>
            <a href="#sec-mygiving">🧾 ${L(lang, 'የግል አስራት ታሪክ', 'My Giving', 'Uminke Aatto')}</a>
            <a href="/my-portal?lang=${lang}" style="background:#d97706;">👤 ${L(lang, 'የግል ገጼ', 'My Portal', 'Umi Qoola')}</a>
            <a href="/?lang=${lang}" style="margin-left:auto;">🏠 ${L(lang, 'ዋና ገጽ', 'Home', 'Umi Qoola')}</a>
          </div>
          ${ok}

          <div id="sec-fundraising" class="p-card">
            <h3 style="margin-top:0;">🏗️ ${L(lang, 'የሕንጻና ልማት ገቢ ማሰባሰቢያ ሂደት', 'Fundraising Progress Thermometer', 'Mine nna Latishshu Woxu Gamba Assa')}</h3>
            ${campaigns.length ? campaigns.map(c => {
              const tgt = Number(c.target_amount) || 1, rsd = Number(c.raised_amount) || 0, pct = Math.min(100, Math.round((rsd / tgt) * 100));
              return `<div style="margin-bottom:14px;"><div style="display:flex;justify-content:space-between;font-weight:700;"><span>${esc(c.title)}</span><span class="yaye-pill yaye-pill-green">${pct}%</span></div><div class="p-bar"><div class="p-fill" style="width:${pct}%;"></div></div><div style="display:flex;justify-content:space-between;font-size:0.84rem;"><span>${L(lang, 'የተሰበሰበ', 'Raised', 'Gamba Yino')}: <strong>${money(rsd)} ETB</strong></span><span>${L(lang, 'ዒላማ', 'Goal', 'Mixxino')}: <strong>${money(tgt)} ETB</strong></span></div></div>`;
            }).join('') : `<p>${L(lang, 'ገንዘብ ያዡ የልማት ዘመቻ ሲከፍት እዚህ ይታያል።', 'Active church building & fundraising campaigns appear here.', 'Latishshu woxu mixo fanta yannara kowiicho leeltanno.')}</p>`}
          </div>

          <div id="sec-give" class="p-card">
            <h2 style="margin-top:0;">🎁 ${L(lang, 'ልዩ ስጦታ እና አስራት መላኪያ', 'Special Gifts & Tithes', 'Baxxino Aatto nna Asiraate')}</h2>
            <div style="background:#eff6ff;color:#0f172a;border-left:4px solid #1e3a8a;padding:12px 16px;border-radius:8px;margin-bottom:16px;">
              <strong>🏦 ${L(lang, 'የቤተክርስቲያን ባንክና ቴሌብር አካውንቶች፦', 'Church Bank & Telebirr Accounts:', 'Beetete Kiristaane Baanketenna Telebirre Akawunte:')}</strong>
              <ul style="margin:6px 0 0;padding-left:20px;">${bankHtml}</ul>
            </div>
            <form method="POST" action="/special-gifts?lang=${lang}" enctype="multipart/form-data">
              <div class="p-row">
                <div><label><strong>${L(lang, 'የሰጪው ስም', 'Donor Name', 'Aannohu Su\'ma')}</strong></label><input name="donor_name" placeholder="${L(lang, 'ስም ወይም Anonymous', 'Name or Anonymous', 'Su\'ma')}" /></div>
                <div><label><strong>${L(lang, 'ስልክ ቁጥር', 'Phone Number', 'Bilbila Kiiro')}</strong></label><input name="phone" placeholder="09..." /></div>
              </div>
              <div class="p-row">
                <div><label><strong>${L(lang, 'የስጦታው ዓላማ', 'Purpose', 'Aattote Hajo')}</strong></label>
                  <select name="purpose">
                    <option value="Tithe / አስራት">${L(lang, 'አስራት (Tithe)', 'Tithe', 'Asiraate')}</option>
                    <option value="Thanksgiving / የምስጋና መባ">${L(lang, 'የምስጋና መባ', 'Thanksgiving Offering', 'Galatu Aatto')}</option>
                    <option value="Building / ለሕንጻና ልማት">${L(lang, 'ለሕንጻና ልማት', 'Building & Development', 'Mine nna Latishshaho')}</option>
                    <option value="Charity / ለድሆች መርጃ">${L(lang, 'ለድሆች መርጃ', 'Charity & Needy', 'Buxaanote Kaa\'lo')}</option>
                  </select>
                </div>
                <div><label><strong>${L(lang, 'የገንዘብ መጠን (ETB) *', 'Amount (ETB) *', 'Woxu Bati\'ra (ETB) *')}</strong></label><input type="number" step="0.01" name="amount" required /></div>
              </div>
              <div class="p-row">
                <div><label><strong>${L(lang, 'የባንክ / ቴሌብር ማጣቀሻ (Ref)', 'Bank / Telebirr Ref', 'Baankete / Telebirre Ref')}</strong></label><input name="transaction_ref" placeholder="FT26..." /></div>
                <div><label><strong>${L(lang, 'የደረሰኝ ፎቶ (Optional)', 'Receipt Photo (Optional)', 'Risiitete Foto')}</strong></label><input type="file" name="receipt" accept="image/*,.pdf" /></div>
              </div>
              <button type="submit" class="btn-primary" style="width:100%;">🎁 ${L(lang, 'ስጦታውን ላክ', 'Submit Gift', 'Aatto Soyi')}</button>
            </form>
          </div>

          <div class="p-grid">
            <div id="sec-pledge" class="p-card">
              <h3 style="margin-top:0;">🤝 ${L(lang, 'የልማት ቃል ኪዳን ይግቡ', 'Make a Development Pledge', 'Latishshaho Qaale E\'a')}</h3>
              <form method="POST" action="/pledges/add?back=/special-gifts&lang=${lang}">
                <input name="member_name" placeholder="${L(lang, 'ሙሉ ስም *', 'Full Name *', 'Wo\'ma Su\'ma *')}" required />
                <input name="phone" placeholder="${L(lang, 'ስልክ ቁጥር *', 'Phone *', 'Bilbila *')}" required />
                <input name="campaign" placeholder="${L(lang, 'የልማቱ ስም (ለምሳሌ ሕንጻ ግንባታ) *', 'Campaign Name *', 'Latishshu Su\'ma *')}" required />
                <input type="number" step="0.01" name="pledged_amount" placeholder="${L(lang, 'ቃል የገቡት መጠን (ETB) *', 'Pledged Amount (ETB) *', 'Qaalu Woxu Bati\'ra (ETB) *')}" required />
                <button type="submit" class="btn-success" style="width:100%;">🤝 ${L(lang, 'ቃል ኪዳን መዝግብ', 'Submit Pledge', 'Qaale Borreessi')}</button>
              </form>
            </div>

            <div id="sec-mygiving" class="p-card">
              <h3 style="margin-top:0;">🧾 ${L(lang, 'የግል አስራትና ስጦታ ታሪክ', 'Personal Giving Lookup', 'Uminke Aatto Keeshsho')}</h3>
              <form method="GET" action="/special-gifts#sec-mygiving" class="p-row">
                <input type="hidden" name="lang" value="${lang}" />
                <input name="lookup_phone" value="${esc(lookupPhone)}" placeholder="${L(lang, 'ስልክ ቁጥርዎን ያስገቡ (09...)', 'Enter your phone (09...)', 'Bilbilakki eessi (09...)')}" required />
                <button type="submit" class="btn-primary">🔍 ${L(lang, 'አሳይ', 'Lookup', 'Leellishi')}</button>
              </form>
              ${lookupPhone ? `<div style="margin-top:10px;font-size:0.86rem;"><strong>🎁 (${myGifts.length}):</strong><ul>${myGifts.length ? myGifts.map(g => `<li>${esc(g.purpose)} — <strong>${money(g.amount)} ETB</strong> (${esc(g.status)})</li>`).join('') : `<li>${L(lang, 'አልተገኘም', 'No records found', 'Mitturino diafamino')}</li>`}</ul><strong>🤝 (${myPledges.length}):</strong><ul>${myPledges.length ? myPledges.map(p => `<li>${esc(p.campaign)}: ${money(p.paid_amount)} / ${money(p.pledged_amount)} ETB</li>`).join('') : `<li>-</li>`}</ul></div>` : ''}
            </div>
          </div>`;
        res.send(renderLayout(req, { title: L(lang, 'ልዩ ስጦታ', 'Special Gifts', 'Baxxino Aatto'), body }));
    });

    app.post('/special-gifts', formLimiter, upload.single('receipt'), async (req, res) => {
        const lang = getActiveLang(req);
        try {
            await ready;
            const eth = getEthiopianNow();
            const receiptFile = await saveFileToDb(req.file);
            const donor = xss(String(req.body.donor_name || 'Anonymous').trim()).slice(0, 120);
            const phone = xss(String(req.body.phone || '').trim()).slice(0, 40);
            const purpose = xss(String(req.body.purpose || 'Special Gift').trim()).slice(0, 120);
            const amount = parseFloat(req.body.amount) || 0;
            const ref = xss(String(req.body.transaction_ref || '').trim()).slice(0, 120);
            await q('INSERT INTO special_gifts (donor_name, phone, purpose, amount, payment_method, transaction_ref, receipt_file, eth_date, eth_time) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)', [
                donor, phone, purpose, amount, 'Bank/Telebirr', ref, receiptFile, eth.ethDateShort, eth.timeAm
            ]);
            sendTelegramAlert(`🎁 *አዲስ ልዩ ስጦታ!*\nሰጪ: ${donor}\nመጠን: ${amount} ETB\nቀን: ${eth.fullStampAm}`);
            res.redirect(`/special-gifts?ok=1&lang=${lang}`);
        } catch (_) { res.redirect(`/special-gifts?lang=${lang}`); }
    });

    // =========================================================================
    // DASHBOARD #7: SUGGESTIONS + POLLS + TESTIMONIES (100% Trilingual)
    // =========================================================================
    app.get('/suggestions', async (req, res) => {
        const lang = getActiveLang(req);
        await ready;
        const polls = await q('SELECT * FROM church_polls WHERE is_open = TRUE ORDER BY id DESC LIMIT 10');
        const testimonies = await q('SELECT * FROM testimonies WHERE is_approved = TRUE ORDER BY id DESC LIMIT 20');
        const repliedSugs = await q("SELECT sender_name, category, message, reply, status FROM suggestions WHERE reply IS NOT NULL AND TRIM(reply) <> '' ORDER BY id DESC LIMIT 8");
        const ok = (req.query.ok || req.query.saved) ? `<div style="background:#dcfce7;color:#166534;padding:12px;border-radius:10px;margin-bottom:14px;font-weight:700;">✅ ${L(lang, 'በተሳካ ሁኔታ ተመዝግቧል!', 'Submitted successfully!', 'Garunni sokkamino!')}</div>` : '';

        const body = `
          ${pubTabsStyle}
          ${renderLangSwitcherBar(req, lang)}
          ${staffManageBar(req, lang, "/secretary", "በጸሐፊ ዳሽቦርድ አስተካክል", "Manage in Secretary Dashboard", "Borreessaanchu Daashiboordera")}
          <div class="p-nav">
            <a href="#sec-suggest">💬 ${L(lang, 'የአስተያየት ሳጥን', 'Suggestions', 'Hedo Saaxine')}</a>
            <a href="#sec-polls">🗳️ ${L(lang, 'የድምፅ መስጫ', 'Live Polls', 'Huuro Aatto')}</a>
            <a href="#sec-testimonies">🙌 ${L(lang, 'የምስክርነት ግድግዳ', 'Testimonies', 'Naqaasha')}</a>
            <a href="/pastor-qa?lang=${lang}">❓ ${L(lang, 'መጋቢውን ጠይቅ (Q&A)', 'Ask Pastor Q&A', 'Qullaawu Xa\'mo')}</a>
            <a href="/?lang=${lang}" style="margin-left:auto;">🏠 ${L(lang, 'ዋና ገጽ', 'Home', 'Umi Qoola')}</a>
          </div>
          ${ok}

          <div id="sec-suggest" class="p-card">
            <h2 style="margin-top:0;">💬 ${L(lang, 'የአስተያየት እና ጥቆማ ሳጥን', 'Church Suggestion Box', 'Hedo nna Amaale Saaxine')}</h2>
            <form method="POST" action="/suggestions?lang=${lang}">
              <div class="p-row">
                <input name="sender_name" placeholder="${L(lang, 'ስምዎ (ባዶ ከተዉት በስውር ይላካል)', 'Your Name (optional / anonymous)', 'Su\'makki (Optional)')}" />
                <select name="category">
                  <option value="General">${L(lang, 'አጠቃላይ ሀሳብ', 'General Feedback', 'Xaphooma Hedo')}</option>
                  <option value="Worship & Choir">${L(lang, 'አምልኮና መዘምራን', 'Worship & Choir', 'Magansi\'ra nna Faarsaano')}</option>
                  <option value="Youth">${L(lang, 'ወጣቶችና ሰንበት ት/ቤት', 'Youth & Sunday School', 'Wedella nna Sambatu Roso')}</option>
                  <option value="Administration">${L(lang, 'አስተዳደር', 'Administration', 'Gashshoote')}</option>
                </select>
              </div>
              <textarea name="message" rows="3" placeholder="${L(lang, 'መልዕክትዎን እዚህ ይጻፉ *', 'Write your suggestion here *', 'Sokkakki kowiicho borreessi *')}" required></textarea>
              <button type="submit" class="btn-primary" style="width:100%;">💬 ${L(lang, 'ሀሳብ ላክ', 'Send Suggestion', 'Hedo Soyi')}</button>
            </form>
          </div>
          ${repliedSugs.length ? `
            <div class="p-card">
              <h3 style="margin-top:0;">✅ ${L(lang, 'ከአመራሩ ምላሽ የተሰጣቸው አስተያየቶች', 'Leadership Responses to Suggestions', 'Massaagaanote Dawaro')}</h3>
              ${repliedSugs.map(s => `<div style="border-left:4px solid #0d9488;background:rgba(13,148,136,0.06);padding:10px 12px;border-radius:10px;margin-bottom:8px;"><strong>${esc(s.category)}</strong>: ${esc(s.message)}<div style="margin-top:5px;color:#0f766e;font-weight:700;">↳ ${L(lang,'ምላሽ','Reply','Dawaro')}: ${esc(s.reply)}</div></div>`).join('')}
            </div>` : ''}

          <div id="sec-polls" class="p-card">
            <h3 style="margin-top:0;">🗳️ ${L(lang, 'የምዕመናን ድምፅ መስጫ (Live Polls)', 'Live Church Polls', 'Amma\'naanote Huuro (Polls)')}</h3>
            ${polls.length ? polls.map(p => {
              const tot = Math.max(1, (p.votes1 || 0) + (p.votes2 || 0) + (p.votes3 || 0));
              const opts = [[1, p.opt1, p.votes1 || 0], [2, p.opt2, p.votes2 || 0], ...(p.opt3 ? [[3, p.opt3, p.votes3 || 0]] : [])];
              return `<div style="border:1px solid rgba(148,163,184,0.35);border-radius:12px;padding:14px;margin-bottom:12px;"><strong>🗳️ ${esc(p.question)}</strong>${opts.map(([idx, lbl, v]) => { const pct = Math.round((v / tot) * 100); return `<div style="margin-top:8px;"><div style="display:flex;justify-content:space-between;align-items:center;"><span>${esc(lbl)} — <strong>${pct}%</strong> (${v})</span><form method="POST" action="/polls/vote/${p.id}?opt=${idx}&back=/suggestions&lang=${lang}" style="margin:0;"><button class="btn-primary" style="padding:4px 12px;font-size:0.78rem;">${L(lang, 'ድምፅ ስጥ', 'Vote', 'Huuro Ui')}</button></form></div><div class="p-bar" style="height:8px;"><div class="p-fill" style="width:${pct}%;"></div></div></div>`; }).join('')}</div>`;
            }).join('') : `<p>${L(lang, 'በአሁኑ ጊዜ የተከፈተ የድምፅ መስጫ የለም።', 'No active polls at the moment.', 'Xa geeshsha fano huuro dino.')}</p>`}
          </div>

          <div id="sec-testimonies" class="p-card">
            <h3 style="margin-top:0;">🙌 ${L(lang, 'የምስክርነት ግድግዳ', 'Testimonies & Praise Wall', 'Maganu Looso Naqaasha')}</h3>
            <form method="POST" action="/testimonies/submit?back=/suggestions&lang=${lang}" style="margin-bottom:16px;">
              <div class="p-row">
                <input name="author_name" placeholder="${L(lang, 'ስምዎ *', 'Your Name *', 'Su\'makki *')}" required />
                <input name="title" placeholder="${L(lang, 'የምስክርነቱ ርዕስ *', 'Testimony Title *', 'Naqaashu Umo *')}" required />
              </div>
              <textarea name="story" rows="2" placeholder="${L(lang, 'የእግዚአብሔርን ድንቅ ሥራ ይመስክሩ *', 'Share what God has done *', 'Maganu assinohe maala\'la borreessi *')}" required></textarea>
              <button type="submit" class="btn-success">🙌 ${L(lang, 'ምስክርነት ላክ', 'Submit Testimony', 'Naqaasha Soyi')}</button>
            </form>
            ${testimonies.length ? testimonies.map(r => `<div style="border-left:4px solid #d4af37;background:rgba(30,58,138,0.05);padding:12px 14px;border-radius:10px;margin-bottom:10px;"><strong>🙌 ${esc(r.title)}</strong> <small>— ${esc(r.author_name)}</small><p style="margin:6px 0 8px;">${esc(r.story)}</p><form method="POST" action="/testimonies/praise/${r.id}?back=/suggestions&lang=${lang}" style="margin:0;"><button class="btn-primary" style="padding:4px 12px;font-size:0.78rem;border-radius:999px;">🙌 ${L(lang, 'አሜን! ክብር ለጌታ', 'Amen! Praise God', 'Ameen! Galatu Maganoho')} (${r.praise_count || 1})</button></form></div>`).join('') : `<p>${L(lang, 'የመጀመሪያውን ምስክርነት ይላኩ!', 'Share the first testimony!', 'Umi naqaasha soyi!')}</p>`}
          </div>`;
        res.send(renderLayout(req, { title: L(lang, 'የአስተያየት ሳጥን', 'Suggestions & Polls', 'Hedo nna Huuro'), body }));
    });

    app.post('/suggestions', formLimiter, async (req, res) => {
        const lang = getActiveLang(req);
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
    // DASHBOARD #8 (PUBLIC): ELDERS REQUEST + FASTING + BAPTISM + CELL GROUPS (100% Trilingual)
    // =========================================================================
    app.get('/elders-request', async (req, res) => {
        const lang = getActiveLang(req);
        await ready;
        const fasting = await q('SELECT * FROM fasting_guides ORDER BY day_order ASC');
        const groups = await q('SELECT * FROM cell_groups ORDER BY id ASC');
        const ok = (req.query.ok || req.query.saved) ? `<div style="background:#dcfce7;color:#166534;padding:12px;border-radius:10px;margin-bottom:14px;font-weight:700;">✅ ${L(lang, 'ጥያቄዎ በተሳካ ሁኔታ ተልኳል!', 'Submitted successfully!', 'Xa\'mokki garunni sokkamino!')}</div>` : '';

        const body = `
          ${pubTabsStyle}
          ${renderLangSwitcherBar(req, lang)}
          ${staffManageBar(req, lang, "/elders", "በሽማግሌዎች ዳሽቦርድ አስተካክል", "Manage in Elders Dashboard", "Cimeeyyete Daashiboordera")}
          <div class="p-nav">
            <a href="#sec-elder-req">🙏 ${L(lang, 'የጸሎት/ጉብኝት ጥያቄ', 'Pastoral Request', 'Huucatto Xa\'mo')}</a>
            <a href="#sec-fasting">🕊️ ${L(lang, 'ጾምና ጸሎት', 'Fasting Guide', 'Soomonna Huucatto')}</a>
            <a href="#sec-baptism">💧 ${L(lang, 'የጥምቀት ትምህርት', 'Baptism Class', 'Cuu\'mate Roso')}</a>
            <a href="#sec-ketena">🏘️ ${L(lang, 'ቀጠና (Cell Group)', 'Cell Groups', 'Qaxana')}</a>
            <a href="/prayer-wall?lang=${lang}">🙏 ${L(lang, 'የጸሎት ግድግዳ', 'Prayer Wall', 'Huucatto Girgidda')}</a>
            <a href="/pastor-qa?lang=${lang}">❓ ${L(lang, 'ጥያቄና መልስ', 'Ask Pastor Q&A', 'Xa\'monna Dawaro')}</a>
            <a href="/login?role=elders&lang=${lang}" style="background:#7c3aed;">🔐 ${L(lang, 'የሽማግሌዎች መግቢያ', 'Elders Login', 'Cimeeyyete E\'o')}</a>
            <a href="/?lang=${lang}" style="margin-left:auto;">🏠 ${L(lang, 'ዋና ገጽ', 'Home', 'Umi Qoola')}</a>
          </div>
          ${ok}

          <div id="sec-elder-req" class="p-card">
            <h2 style="margin-top:0;">🙏 ${L(lang, 'የሽማግሌዎች እና የጸሎት አገልግሎት ጥያቄ', 'Elders & Pastoral Care Request', 'Cimeeyyete nna Huucatto Xa\'mo')}</h2>
            <form method="POST" action="/elders-request?lang=${lang}">
              <div class="p-row">
                <input name="requester_name" placeholder="${L(lang, 'ሙሉ ስም *', 'Full Name *', 'Wo\'ma Su\'ma *')}" required />
                <input name="phone" placeholder="${L(lang, 'ስልክ ቁጥር', 'Phone Number', 'Bilbila Kiiro')}" />
                <select name="request_type">
                  <option value="Prayer Request">${L(lang, 'የጸሎት ጥያቄ', 'Prayer Request', 'Huucatto Xa\'mo')}</option>
                  <option value="Home Visit">${L(lang, 'የቤት ጉብኝት', 'Home Visit', 'Mini Daawwatto')}</option>
                  <option value="Counseling">${L(lang, 'መንፈሳዊ ምክር', 'Pastoral Counseling', 'Ayyaanaamittete Amaale')}</option>
                  <option value="Sick Visit">${L(lang, 'የታመመ መጠየቅ', 'Sick Visit', 'Xissaminoha Daawwata')}</option>
                </select>
              </div>
              <textarea name="details" rows="3" placeholder="${L(lang, 'ዝርዝር ሁኔታ *', 'Request Details *', 'Tirtote Hajo *')}" required></textarea>
              <button type="submit" class="btn-primary" style="width:100%;">🙏 ${L(lang, 'ጥያቄውን ላክ', 'Submit Request', 'Xa\'mo Soyi')}</button>
            </form>
            <div style="margin-top:10px;"><a href="/prayer-wall?lang=${lang}" style="font-weight:700;">🙏 ${L(lang, 'የምዕመናን የጸሎት ግድግዳ ክፈት →', 'Open Interactive Prayer Wall →', 'Huucatto Girgidda Fani →')}</a></div>
          </div>

          <div id="sec-fasting" class="p-card">
            <h3 style="margin-top:0;">🕊️ ${L(lang, 'የሳምንቱ የጾምና ጸሎት መመሪያ', 'Weekly Fasting & Prayer Guide', 'Lamalate Soomonna Huucatto Biddishsha')}</h3>
            <div class="p-grid">
              ${fasting.map(d => `<div style="border:1px solid rgba(212,175,55,0.45);border-top:4px solid #d4af37;border-radius:12px;padding:12px;"><span class="yaye-pill yaye-pill-gold">${esc(d.day_name)}</span><div style="font-weight:800;margin-top:6px;">${esc(d.theme)}</div><div style="font-size:0.82rem;color:#1e3a8a;font-weight:700;">📖 ${esc(d.verse || '')}</div><p style="font-size:0.84rem;margin:6px 0 0;">🙏 ${esc(d.prayer_points || '')}</p></div>`).join('')}
            </div>
          </div>

          <div class="p-grid">
            <div id="sec-baptism" class="p-card">
              <h3 style="margin-top:0;">💧 ${L(lang, 'የጥምቀትና አዲስ አማኞች ትምህርት ምዝገባ', 'Baptism & Discipleship Sign-Up', 'Cuu\'mate Roso Borreessa')}</h3>
              <form method="POST" action="/baptism-class/add?back=/elders-request&lang=${lang}">
                <input name="student_name" placeholder="${L(lang, 'ሙሉ ስም *', 'Full Name *', 'Wo\'ma Su\'ma *')}" required />
                <input name="phone" placeholder="${L(lang, 'ስልክ ቁጥር *', 'Phone *', 'Bilbila *')}" required />
                <input name="teacher_name" placeholder="${L(lang, 'የሚመርጡት ቀን (Optional)', 'Preferred Day (Optional)', 'Baxatto Barra')}" />
                <button type="submit" class="btn-success" style="width:100%;">💧 ${L(lang, 'ተመዝገብ', 'Enroll Now', 'Borreessi')}</button>
              </form>
            </div>

            <div id="sec-ketena" class="p-card">
              <h3 style="margin-top:0;">🏘️ ${L(lang, 'የቀጠና ሳምንታዊ ሪፖርት ላክ', 'Submit Weekly Cell Group Report', 'Qaxanate Lamalate Rippoorte Soyi')}</h3>
              <form method="POST" action="/cell-groups/report?back=/elders-request&lang=${lang}">
                <input name="group_name" placeholder="${L(lang, 'የቀጠናው ስም *', 'Cell Group Name *', 'Qaxanate Su\'ma *')}" required />
                <div class="p-row">
                  <input type="number" name="attendance" placeholder="${L(lang, 'ተሳታፊ ብዛት *', 'Attendance *', 'Afamino Kiiro *')}" required />
                  <input type="number" step="0.01" name="offering" placeholder="${L(lang, 'መባ (ETB)', 'Offering (ETB)', 'Aatto (ETB)')}" value="0" />
                </div>
                <textarea name="summary" rows="2" placeholder="${L(lang, 'ማጠቃለያ...', 'Summary...', 'Xaphooma...')}"></textarea>
                <button type="submit" class="btn-primary" style="width:100%;">📤 ${L(lang, 'ሪፖርት ላክ', 'Send Report', 'Rippoorte Soyi')}</button>
              </form>
            </div>
          </div>

          ${groups.length ? `<div class="p-card"><h3 style="margin-top:0;">🏘️ ${L(lang, 'የቤት ህብረቶች (ቀጠናዎች)', 'Church Cell Groups', 'Qaxanate Gaamo')}</h3><table><tr><th>${L(lang,'ቀጠና','Group','Qaxana')}</th><th>${L(lang,'መሪ','Leader','Massagaanchu')}</th><th>${L(lang,'ቀን','Day','Barra')}</th><th>${L(lang,'ቦታ','Location','Darga')}</th></tr>${groups.map(g => `<tr><td><strong>${esc(g.group_name)}</strong></td><td>${esc(g.leader_name)}</td><td>${esc(g.meeting_day || '-')}</td><td>${esc(g.location || '-')}</td></tr>`).join('')}</table></div>` : ''}`;
        res.send(renderLayout(req, { title: L(lang, 'የሽማግሌዎች አገልግሎት', 'Elders & Pastoral Care', 'Cimeeyyete Soqqansho'), body }));
    });

    app.post('/elders-request', formLimiter, async (req, res) => {
        const lang = getActiveLang(req);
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
    // DASHBOARD #9: MEMBERSHIP + FAMILIES + SUNDAY SCHOOL + VOLUNTEERS + TRANSFER LETTER (100% Trilingual)
    // =========================================================================
    app.get('/membership-form', (req, res) => {
        const lang = getActiveLang(req);
        const code = req.query.code ? String(req.query.code) : '';
        const ok = code ? `
          <div style="background:#dcfce7;color:#166534;padding:14px;border-radius:10px;margin-bottom:14px;">
            ✅ <strong>${L(lang, 'ምዝገባዎ ተጠናቋል!', 'Registration Complete!', 'Borreessakkihu Jeefamino!')}</strong> ID: <strong>${esc(code)}</strong><br/>
            <div style="margin-top:6px;font-size:0.88rem;color:#14532d;">🪪 ${L(lang, 'ኦፊሴላዊ የአባልነት መታወቂያ ካርድዎን ከቤተክርስቲያኑ <strong>ጸሐፊ (Secretary)</strong> ይቀበሉ።', 'Please collect your official PVC Digital ID Card from the <strong>Church Secretary</strong>.', 'Ofisiyale miilimmate ID kaardekki Beetete Kiristaane <strong>Borreessaanchu</strong> wiinni adhi.')}</div>
          </div>` : (req.query.saved ? `<div style="background:#dcfce7;color:#166534;padding:12px;border-radius:10px;margin-bottom:14px;font-weight:700;">✅ ${L(lang, 'በተሳካ ሁኔታ ተመዝግቧል!', 'Saved successfully!', 'Garunni borreessamino!')}</div>` : '');

        const body = `
          ${pubTabsStyle}
          ${renderLangSwitcherBar(req, lang)}
          ${staffManageBar(req, lang, "/secretary", "በጸሐፊ ዳሽቦርድ & ID ስቱዲዮ አስተካክል", "Manage in Secretary Dashboard", "Borreessaanchu Daashiboordera")}
          <div class="p-nav">
            <a href="#sec-member">🪪 ${L(lang, 'የአባልነት ምዝገባ', 'Member Form', 'Miilimma')}</a>
            <a href="#sec-family">👨‍👩‍👧‍👦 ${L(lang, 'ቤተሰብ', 'Family', 'Maate')}</a>
            <a href="#sec-kids">🧒 ${L(lang, 'ሰንበት ት/ቤት', 'Sunday School', 'Sambatu Roso')}</a>
            <a href="#sec-volunteer">🤝 ${L(lang, 'በጎ ፈቃደኛ', 'Volunteer', 'Soqqamaanchu')}</a>
            <a href="#sec-letter">✉️ ${L(lang, 'ሸኚ ደብዳቤ', 'Transfer Letter', 'Sokka')}</a>
            <a href="/my-portal?lang=${lang}" style="background:#d97706;">👤 ${L(lang, 'የግል ፕሮፋይሌ (My Portal)', 'My Portal', 'Umi Pirofaayile')}</a>
            <a href="/?lang=${lang}" style="margin-left:auto;">🏠 ${L(lang, 'ዋና ገጽ', 'Home', 'Umi Qoola')}</a>
          </div>
          ${ok}

          <div id="sec-member" class="p-card">
            <h2 style="margin-top:0;">🪪 ${L(lang, 'የአባልነት መመዝገቢያ ቅጽ', 'Church Membership Registration', 'Miilimmate Borreessa')}</h2>
            <form method="POST" action="/membership-form?lang=${lang}" enctype="multipart/form-data">
              <div class="p-row">
                <input name="full_name" placeholder="${L(lang, 'ሙሉ ስም ከነአያት *', 'Full Name *', 'Wo\'ma Su\'ma *')}" required />
                <select name="gender"><option value="Male">${L(lang, 'ወንድ (Male)', 'Male', 'Labbaa')}</option><option value="Female">${L(lang, 'ሴት (Female)', 'Female', 'Meento')}</option></select>
                <input name="phone" placeholder="${L(lang, 'ስልክ ቁጥር *', 'Phone Number *', 'Bilbila Kiiro *')}" required />
              </div>
              <div class="p-row">
                <input name="address" placeholder="${L(lang, 'መኖሪያ ሰፈር', 'Address / Neighborhood', 'Heeshshote Darga')}" />
                <select name="ministry">
                  <option value="Congregation">${L(lang, 'ምዕመን (Congregation)', 'Congregation', 'Amma\'naanchu')}</option>
                  <option value="Choir">${L(lang, 'መዘምራን (Choir)', 'Choir', 'Faarsaano')}</option>
                  <option value="Sunday School">${L(lang, 'ሰንበት ት/ቤት', 'Sunday School', 'Sambatu Roso')}</option>
                  <option value="Prayer Team">${L(lang, 'የጸሎት ቡድን', 'Prayer Team', 'Huucatto Gaamo')}</option>
                  <option value="Deacons">${L(lang, 'ዲያቆናት', 'Deacons & Ushers', 'Diyaaqoona')}</option>
                  <option value="Youth">${L(lang, 'ወጣቶች', 'Youth', 'Wedella')}</option>
                </select>
                <input name="cell_group" placeholder="${L(lang, 'የቤት ህብረት (ቀጠና)', 'Cell Group (Ketena)', 'Qaxana')}" />
              </div>
              <label style="font-size:0.85rem;font-weight:700;">${L(lang, 'የመታወቂያ ፎቶ (Optional):', 'ID Photo (Optional):', 'Tawaqiyo Foto:')}</label>
              <input type="file" name="photo" accept="image/*" />
              <button type="submit" class="btn-success" style="width:100%;">🪪 ${L(lang, 'አባል ሆነህ ተመዝገብ', 'Register Member', 'Miila Ikke Borreessi')}</button>
            </form>
          </div>

          <div class="p-grid">
            <div id="sec-family" class="p-card">
              <h3 style="margin-top:0;">👨‍👩‍👧‍👦 ${L(lang, 'የቤተሰብ ትስስር ምዝገባ', 'Family Registration', 'Maatete Borreessa')}</h3>
              <form method="POST" action="/families/add?back=/membership-form&lang=${lang}">
                <input name="head_name" placeholder="${L(lang, 'የአባወራ / መሪ ሙሉ ስም *', 'Family Head Name *', 'Maatete Umo Su\'ma *')}" required />
                <input name="spouse_name" placeholder="${L(lang, 'የባለቤት ስም', 'Spouse Name', 'Galooshshu Su\'ma')}" />
                <input name="children_names" placeholder="${L(lang, 'የልጆች ስም', 'Children Names', 'Oosote Su\'ma')}" />
                <div class="p-row">
                  <input type="number" name="members_count" value="2" min="1" />
                  <input name="phone" placeholder="${L(lang, 'ስልክ *', 'Phone *', 'Bilbila *')}" required />
                  <input name="ketena" placeholder="${L(lang, 'ቀጠና', 'Ketena', 'Qaxana')}" />
                </div>
                <button type="submit" class="btn-primary" style="width:100%;">👨‍👩‍👧‍👦 ${L(lang, 'ቤተሰብ መዝግብ', 'Register Family', 'Maate Borreessi')}</button>
              </form>
            </div>

            <div id="sec-kids" class="p-card">
              <h3 style="margin-top:0;">🧒 ${L(lang, 'የሰንበት ት/ቤት ሕፃናት ምዝገባ', 'Sunday School Registration', 'Sambatu Roso Ooso Borreessa')}</h3>
              <form method="POST" action="/sunday-school/add?back=/membership-form&lang=${lang}">
                <input name="child_name" placeholder="${L(lang, 'የልጁ ሙሉ ስም *', 'Child Full Name *', 'Qaaqqu Su\'ma *')}" required />
                <div class="p-row">
                  <input type="number" name="age" min="2" max="17" placeholder="${L(lang, 'ዕድሜ *', 'Age *', 'Diro *')}" required />
                  <select name="age_group"><option value="4-7">4–7</option><option value="8-11">8–11</option><option value="12-15">12–15</option></select>
                </div>
                <input name="parent_name" placeholder="${L(lang, 'የወላጅ ስም *', 'Parent Name *', 'Annu / Ama Su\'ma *')}" required />
                <input name="parent_phone" placeholder="${L(lang, 'የወላጅ ስልክ *', 'Parent Phone *', 'Bilbila *')}" required />
                <button type="submit" class="btn-success" style="width:100%;">🧒 ${L(lang, 'ሕፃን መዝግብ', 'Register Child', 'Qaaqqo Borreessi')}</button>
              </form>
            </div>
          </div>

          <div class="p-grid">
            <div id="sec-volunteer" class="p-card">
              <h3 style="margin-top:0;">🤝 ${L(lang, 'የበጎ ፈቃድ አገልጋይ ምዝገባ', 'Volunteer Sign-Up', 'Umi Hasi\'ratenni Soqqama')}</h3>
              <form method="POST" action="/volunteers/apply?back=/membership-form&lang=${lang}">
                <input name="full_name" placeholder="${L(lang, 'ሙሉ ስም *', 'Full Name *', 'Wo\'ma Su\'ma *')}" required />
                <input name="phone" placeholder="${L(lang, 'ስልክ ቁጥር *', 'Phone *', 'Bilbila *')}" required />
                <select name="ministry">
                  <option value="Choir">${L(lang, 'መዘምራን', 'Choir', 'Faarsaano')}</option>
                  <option value="Media & Sound">${L(lang, 'ሚዲያና ድምፅ', 'Media & Sound', 'Miidiya nna Huuro')}</option>
                  <option value="Ushers">${L(lang, 'አስተናጋጅና ጽዳት', 'Ushers & Hospitality', 'Wosinsha')}</option>
                  <option value="Evangelism">${L(lang, 'ወንጌል ስርጭት', 'Evangelism', 'Wongela Lallawa')}</option>
                </select>
                <input name="availability" placeholder="${L(lang, 'የሚመችዎት ቀን', 'Availability', 'Injaannohe Barra')}" />
                <button type="submit" class="btn-primary" style="width:100%;">🤝 ${L(lang, 'ተመዝገብ', 'Sign Up', 'Borreessi')}</button>
              </form>
            </div>

            <div id="sec-letter" class="p-card">
              <h3 style="margin-top:0;">✉️ ${L(lang, 'የሸኚ / ምስክርነት ደብዳቤ ጥያቄ', 'Transfer / Recommendation Letter', 'Soorrishamatenna Naqaashu Sokka')}</h3>
              <form method="POST" action="/transfer-letter/request?back=/membership-form&lang=${lang}">
                <input name="member_name" placeholder="${L(lang, 'ሙሉ ስም *', 'Full Name *', 'Wo\'ma Su\'ma *')}" required />
                <input name="member_code" placeholder="${L(lang, 'የአባልነት ኮድ (Optional)', 'Member ID (Optional)', 'Miilimmate ID')}" />
                <input name="destination_church" placeholder="${L(lang, 'የሚሄዱበት ቤተክርስቲያን *', 'Destination Church *', 'Hadhatto Beetete Kiristaane *')}" required />
                <select name="letter_type">
                  <option value="Transfer Letter">${L(lang, 'የመዘዋወሪያ (ሸኚ) ደብዳቤ', 'Transfer Letter', 'Soorrishamatenna Sokka')}</option>
                  <option value="Recommendation Letter">${L(lang, 'የምስክርነት ደብዳቤ', 'Recommendation Letter', 'Naqaashu Sokka')}</option>
                </select>
                <button type="submit" class="btn-success" style="width:100%;">✉️ ${L(lang, 'ደብዳቤ ጠይቅ', 'Request Letter', 'Sokka Xa\'mi')}</button>
              </form>
            </div>
          </div>`;
        res.send(renderLayout(req, { title: L(lang, 'የአባልነት ምዝገባ', 'Membership Form', 'Miilimmate Borreessa'), body }));
    });

    app.post('/membership-form', formLimiter, upload.single('photo'), async (req, res) => {
        const lang = getActiveLang(req);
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
    // DASHBOARD #10: PUBLIC HUB (100% Trilingual)
    // =========================================================================
    app.get('/public-hub', async (req, res) => {
        const lang = getActiveLang(req);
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
            ['1', 'Genesis 1–3 • Ps 1'], ['2', 'Matthew 1–3 • Ps 8'], ['3', 'Matthew 4–6 • Ps 23'],
            ['4', 'John 1–3 • Ps 27'], ['5', 'John 4–6 • Ps 34'], ['6', 'John 10–12 • Ps 51'],
            ['7', 'John 14–16 • Ps 91'], ['8', 'Romans 1–4 • Ps 103'], ['9', 'Romans 5–8 • Ps 121'],
            ['10', 'Ephesians 1–3 • Prov 3'], ['11', 'Philippians 1–4 • Isa 40'], ['12', 'Colossians 1–4 • Ps 150']
        ];

        const body = `
          ${pubTabsStyle}
          ${renderLangSwitcherBar(req, lang)}
          ${renderPublicHeroBanner({ lang, verse: esc(getVerseOfTheDay(lang)) })}
          ${staffManageBar(req, lang, "/secretary", "በጸሐፊ ዳሽቦርድ አስተካክል", "Manage Hub Content in Secretary", "Borreessaanchu Daashiboordera")}
          <div class="p-nav">
            <a href="#hub-ann">📢 ${L(lang, 'ማስታወቂያ', 'Announcements', 'Egensiissa')}</a>
            <a href="#hub-sermons">🎧 ${L(lang, 'ስብከቶች', 'Sermons', 'Lallawa')}</a>
            <a href="#hub-hymns">🎵 ${L(lang, 'መዝሙር ደብተር', 'Hymns', 'Faarso')}</a>
            <a href="#hub-bible">📖 ${L(lang, 'ንባብ ዕቅድ', 'Bible Plan', 'Nabbabo')}</a>
            <a href="#hub-cal">📅 ${L(lang, 'ካላንደር', 'Calendar', 'Kalaandare')}</a>
            <a href="#hub-gallery">🖼️ ${L(lang, 'ፎቶ ጋለሪ', 'Gallery', 'Foto')}</a>
            <a href="#hub-roster">📋 ${L(lang, 'ተረኛ', 'Roster', 'Hooro')}</a>
            <a href="/live?lang=${lang}">🔴 ${L(lang, 'ቀጥታ', 'Live', 'Kallaatti')}</a>
            <a href="/library?lang=${lang}">📚 ${L(lang, 'መጻሕፍት', 'Library', 'Maxaaffa')}</a>
            <a href="/verse-poster?lang=${lang}">🖼️ ${L(lang, 'ጥቅስ ፖስተር', 'Verse Poster', 'Poostere')}</a>
            <a href="/greeting-card?lang=${lang}">🎂 ${L(lang, 'ካርድ', 'Cards', 'Kaarde')}</a>
            <a href="/pastor-qa?lang=${lang}">❓ ${L(lang, 'ጥያቄና መልስ', 'Ask Pastor', 'Xa\'mo')}</a>
            <a href="/prayer-wall?lang=${lang}">🙏 ${L(lang, 'የጸሎት ግድግዳ', 'Prayer Wall', 'Huucatto Girgidda')}</a>
            <a href="/?lang=${lang}" style="margin-left:auto;">🏠 ${L(lang, 'ዋና ገጽ', 'Home', 'Umi Qoola')}</a>
          </div>

          <div class="yaye-stats-row">
            <div class="yaye-stat-card"><div class="yaye-stat-val" data-count="${mCount}">${mCount}</div><div class="yaye-stat-lbl">${L(lang, 'አባላት', 'Members', 'Miilla')}</div></div>
            <div class="yaye-stat-card"><div class="yaye-stat-val" data-count="${fCount}">${fCount}</div><div class="yaye-stat-lbl">${L(lang, 'ቤተሰቦች', 'Families', 'Maate')}</div></div>
            <div class="yaye-stat-card"><div class="yaye-stat-val" data-count="${kCount}">${kCount}</div><div class="yaye-stat-lbl">${L(lang, 'ሰንበት ት/ቤት', 'Sunday School', 'Sambatu Roso')}</div></div>
          </div>

          <div id="hub-ann" class="p-card">
            <h2 style="margin-top:0;">📢 ${L(lang, 'የቤተክርስቲያን ማስታወቂያዎች', 'Church Announcements', 'Beetete Kiristaane Egensiissa')}</h2>
            ${announcements.length ? announcements.map(a => `<div style="border-left:4px solid #1e3a8a;background:rgba(30,58,138,0.05);padding:12px 14px;border-radius:10px;margin-bottom:10px;"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;"><strong>${esc(a.title)}</strong><span class="yaye-pill yaye-pill-gold">${esc(a.category || '')} ${a.event_date ? '• ' + esc(a.event_date) : ''}</span></div><p style="margin:6px 0 0;">${esc(a.body)}</p></div>`).join('') : `<p>${L(lang, 'አዲስ ማስታወቂያ የለም።', 'No announcements yet.', 'Haaro egensiisi dino.')}</p>`}
          </div>

          <div id="hub-sermons" class="p-card">
            <h3 style="margin-top:0;">🎧 ${L(lang, 'የስብከትና መዝሙር ቤተ-መጻሕፍት', 'Sermons & Media Library', 'Lallawunna Faarso Ga\'re')}</h3>
            <div class="p-grid">
              ${sermons.length ? sermons.map(s => `<div style="border:1px solid rgba(148,163,184,0.35);border-radius:12px;padding:12px;"><span class="yaye-pill yaye-pill-blue">${esc(s.category)}</span><h4 style="margin:8px 0 4px;">${esc(s.title)}</h4><div style="font-size:0.8rem;color:#b45309;font-weight:700;">🎙️ ${esc(s.preacher || '-')}</div><p style="font-size:0.84rem;">${esc(s.notes || '')}</p>${s.media_url ? `<a href="${esc(s.media_url)}" target="_blank" rel="noopener" class="btn-success" style="text-decoration:none;display:inline-block;padding:5px 12px;font-size:0.8rem;">▶️ ${L(lang, 'አዳምጥ', 'Listen / Watch', 'Macciishshi')}</a>` : ''}</div>`).join('') : `<p>${L(lang, 'ስብከቶች ሲጫኑ እዚህ ይታያሉ።', 'Sermons will appear here once posted.', 'Lallawu kowiicho leellanno.')}</p>`}
            </div>
          </div>

          <div id="hub-hymns" class="p-card">
            <h3 style="margin-top:0;">🎵 ${L(lang, 'ዲጂታል የመዝሙር ደብተር', 'Digital Hymn & Choir Book', 'Dijitaale Faarso Maxaafa')}</h3>
            <form method="GET" action="/public-hub#hub-hymns" class="p-row" style="margin-bottom:12px;">
              <input type="hidden" name="lang" value="${lang}" />
              <input name="hq" value="${esc(hymnQ)}" placeholder="${L(lang, 'በመዝሙር ርዕስ ፈልግ...', 'Search hymns...', 'Faarso hasi...')}" />
              <button type="submit" class="btn-primary">🔍 ${L(lang, 'ፈልግ', 'Search', 'Hasi')}</button>
            </form>
            ${hymns.map(h => `<details style="border:1px solid rgba(148,163,184,0.35);border-radius:10px;padding:10px 12px;margin-bottom:8px;"><summary style="cursor:pointer;font-weight:800;">🎵 #${esc(h.hymn_no || h.id)} — ${esc(h.title)} <span class="yaye-pill yaye-pill-gold">${esc(h.language)}</span></summary><pre style="white-space:pre-wrap;font-family:inherit;line-height:1.7;margin:10px 0 0;">${esc(h.lyrics)}</pre></details>`).join('')}
          </div>

          <div id="hub-bible" class="p-card">
            <h3 style="margin-top:0;">📖 ${L(lang, 'የዕለቱ የመጽሐፍ ቅዱስ ንባብ ዕቅድ', 'Daily Bible Reading Plan', 'Qullaawu Maxaafi Nabbabo Mixo')} (<span id="hubBpPct" style="color:#15803d;">0%</span>)</h3>
            <div class="p-bar"><div id="hubBpBar" class="p-fill" style="width:0%;"></div></div>
            <div class="p-grid" style="margin-top:10px;">
              ${bibleDays.map(([d, ch], i) => `<div style="border:1px solid rgba(148,163,184,0.35);border-radius:10px;padding:10px;display:flex;justify-content:space-between;align-items:center;"><div><strong>${L(lang, 'ቀን', 'Day', 'Barra')} ${d}</strong><br/><small>${ch}</small></div><button type="button" class="btn-primary hub-bp-btn" data-i="${i}" onclick="toggleHubBp(${i})" style="padding:5px 10px;font-size:0.76rem;">✓</button></div>`).join('')}
            </div>
            <script>(function(){var k='yaye-hub-bp-v1',arr=JSON.parse(localStorage.getItem(k)||'[]'),tot=${bibleDays.length},yes=${JSON.stringify(L(lang,'✅ ተነቧል','✅ Read','✅ Nabbaboommo'))},no=${JSON.stringify(L(lang,'✓ አንብቤያለሁ','✓ Mark Read','✓ Nabbabi'))};function draw(){document.querySelectorAll('.hub-bp-btn').forEach(function(b){var i=Number(b.getAttribute('data-i'));if(arr.indexOf(i)!==-1){b.style.background='#15803d';b.textContent=yes;}else{b.style.background='#1e3a8a';b.textContent=no;}});var p=Math.round((arr.length/tot)*100);document.getElementById('hubBpPct').textContent=p+'%';document.getElementById('hubBpBar').style.width=p+'%';}window.toggleHubBp=function(i){var x=arr.indexOf(i);if(x===-1)arr.push(i);else arr.splice(x,1);localStorage.setItem(k,JSON.stringify(arr));draw();};draw();})();</script>
          </div>

          <div id="hub-cal" class="p-card">
            <h3 style="margin-top:0;">📅 ${L(lang, 'የቤተክርስቲያን ዓመታዊ ካላንደር', 'Church Events Calendar', 'Beetete Kiristaane Kalaandare')}</h3>
            <div class="p-grid">
              ${calendar.length ? calendar.map(e => `<div style="border-left:4px solid #b45309;background:rgba(212,175,55,0.08);padding:10px 12px;border-radius:10px;"><span class="yaye-pill yaye-pill-blue">📅 ${esc(e.event_date)}</span> ${e.ethiopian_date ? `<small style="color:#b45309;font-weight:700;">🇪🇹 ${esc(e.ethiopian_date)}</small>` : ''}<div style="font-weight:800;margin-top:5px;">${esc(e.title)}</div><div style="font-size:0.84rem;">${esc(e.details || '')}</div></div>`).join('') : `<p>${L(lang, 'የካላንደር ፕሮግራሞች ሲመዘገቡ እዚህ ይታያሉ።', 'Upcoming church events appear here.', 'Dagganno prograame kowiicho leeltanno.')}</p>`}
            </div>
          </div>

          <div id="hub-gallery" class="p-card">
            <h3 style="margin-top:0;">🖼️ ${L(lang, 'የፎቶ ጋለሪ', 'Church Photo Gallery', 'Foto Gaaleri')}</h3>
            <div class="p-grid">
              ${photos.length ? photos.map(p => `<div style="border:1px solid rgba(148,163,184,0.3);border-radius:12px;overflow:hidden;"><img src="/files/${encodeURIComponent(p.photo_file)}" alt="${esc(p.caption)}" style="width:100%;height:180px;object-fit:cover;display:block;" /><div style="padding:8px 10px;"><span class="yaye-pill yaye-pill-gold">${esc(p.album)}</span><div style="font-weight:700;margin-top:4px;font-size:0.86rem;">${esc(p.caption)}</div></div></div>`).join('') : `<p>${L(lang, 'ፎቶዎች ሲጫኑ እዚህ ይታያሉ።', 'Church photos will appear here.', 'Foto kowiicho leeltanno.')}</p>`}
            </div>
          </div>

          <div id="hub-roster" class="p-card">
            <h3 style="margin-top:0;">📋 ${L(lang, 'የሳምንቱ የአገልጋዮች ተረኛ ሰንጠረዥ', 'Weekly Duty Roster', 'Lamalate Soqqamaano Hooro')}</h3>
            <table>
              <tr><th>${L(lang,'ቀን','Date','Barra')}</th><th>${L(lang,'መድረክ መሪ','Worship Leader','Massagaanchu')}</th><th>${L(lang,'ሰባኪ','Preacher','Lallawaanchu')}</th><th>${L(lang,'መዘምራን','Choir','Faarsaano')}</th><th>${L(lang,'ድምፅ','Sound','Huuro')}</th></tr>
              ${rosters.length ? rosters.map(r => `<tr><td><strong>${esc(r.service_date)}</strong></td><td>${esc(r.worship_leader || '-')}</td><td>${esc(r.preacher || '-')}</td><td>${esc(r.choir_group || '-')}</td><td>${esc(r.sound_tech || '-')}</td></tr>`).join('') : `<tr><td colspan="5">-</td></tr>`}
            </table>
          </div>

          <div class="p-card">
            <h3 style="margin-top:0;">🏦 ${L(lang, 'የባንክ አካውንቶች', 'Bank Accounts', 'Baankete Akawunte')}</h3>
            <ul>${banks.length ? banks.map(b => `<li><strong>${esc(b.bank_name)}:</strong> ${esc(b.account_name)} — <code>${esc(b.account_number)}</code></li>`).join('') : '<li>-</li>'}</ul>
            <a href="/special-gifts?lang=${lang}" class="btn-success" style="text-decoration:none;display:inline-block;">🎁 ${L(lang, 'ልዩ ስጦታ ለመላክ →', 'Send Special Gift →', 'Baxxino Aatto Soyi →')}</a>
          </div>
          ${ctx.renderChurchContactCard ? ctx.renderChurchContactCard(lang) : ''}`;
        res.send(renderLayout(req, { title: L(lang, 'የህዝብ ማስታወቂያ ማዕከል', 'Public Hub', 'Egensiisunna Ma\'ikela'), body }));
    });

};
