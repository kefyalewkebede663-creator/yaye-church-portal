cards.map(c => `
            <a class="hubconst { renderPublicHeroBanner } = require('./upgrade-middleware');
/**
 * public-portal.js — Portal Home (10 Dashboards), Staff Login, & 5 Direct-Access Public Portals
 *  #6 Special Gifts (with Dynamic Bank/Telebirr Accounts)
 *  #7 Suggestion Box (Named or Anonymous)
 *  #8 Elders & Pastoral Care Request Form
 *  #9 Membership Registration Form (Photo + Ministry + Cell Group)
 *  #10 Public Church Reading Hub (Announcements, Schedule, Sermons, Ministries, Bank Info)
 *  Plus: /verify-member/:code, /qr.png, /files/:name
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
    const { pool, q, qOne, ready, upload, uploadDir, saveFileToDb, logActivity, lazyPruneSessions } = ctx;

    const formLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 40, standardHeaders: true, legacyHeaders: false });
    const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 25, standardHeaders: true, legacyHeaders: false });

    const roleRoute = (role) => ({
        chairperson: '/chairperson',
        secretary: '/secretary',
        treasurer: '/treasurer',
        auditor: '/auditor',
        deacon: '/deacon',
        elders: '/elders'
    })[role] || '/';

    // ---- Persistent file serving (Disk + PostgreSQL fallback for Render redeploys) ----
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

    // ---- Fast cached QR PNG generator ----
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
        const cards = [
            { num: 1, icon: '👑', title: t(lang, 'd1Title'), desc: t(lang, 'd1Desc'), href: `/chairperson?lang=${lang}`, badge: t(lang, 'staffBadge'), grad: 'linear-gradient(135deg,#0f172a 0%,#1e3a8a 60%,#b45309 100%)' },
            { num: 2, icon: '📝', title: t(lang, 'd2Title'), desc: t(lang, 'd2Desc'), href: `/secretary?lang=${lang}`, badge: t(lang, 'staffBadge'), grad: 'linear-gradient(135deg,#1e3a8a 0%,#2563eb 60%,#0284c7 100%)' },
            { num: 3, icon: '💰', title: t(lang, 'd3Title'), desc: t(lang, 'd3Desc'), href: `/treasurer?lang=${lang}`, badge: t(lang, 'staffBadge'), grad: 'linear-gradient(135deg,#064e3b 0%,#059669 60%,#d97706 100%)' },
            { num: 4, icon: '🔍', title: t(lang, 'd4Title'), desc: t(lang, 'd4Desc'), href: `/auditor?lang=${lang}`, badge: t(lang, 'staffBadge'), grad: 'linear-gradient(135deg,#4c1d95 0%,#7c3aed 60%,#2563eb 100%)' },
            { num: 5, icon: '🧺', title: t(lang, 'd5Title'), desc: t(lang, 'd5Desc'), href: `/deacon?lang=${lang}`, badge: t(lang, 'staffBadge'), grad: 'linear-gradient(135deg,#7c2d12 0%,#d97706 65%,#f59e0b 100%)' },
            { num: 6, icon: '🎁', title: t(lang, 'd6Title'), desc: t(lang, 'd6Desc'), href: `/special-gifts?lang=${lang}`, badge: t(lang, 'openBadge'), grad: 'linear-gradient(135deg,#881337 0%,#e11d48 60%,#f59e0b 100%)' },
            { num: 7, icon: '💬', title: t(lang, 'd7Title'), desc: t(lang, 'd7Desc'), href: `/suggestions?lang=${lang}`, badge: t(lang, 'openBadge'), grad: 'linear-gradient(135deg,#134e4a 0%,#0d9488 60%,#0284c7 100%)' },
            { num: 8, icon: '🙏', title: t(lang, 'd8Title'), desc: t(lang, 'd8Desc'), href: `/elders-request?lang=${lang}`, badge: t(lang, 'openPlusLogin'), grad: 'linear-gradient(135deg,#581c87 0%,#9333ea 60%,#db2777 100%)' },
            { num: 9, icon: '🪪', title: t(lang, 'd9Title'), desc: t(lang, 'd9Desc'), href: `/membership-form?lang=${lang}`, badge: t(lang, 'openBadge'), grad: 'linear-gradient(135deg,#14532d 0%,#16a34a 60%,#0d9488 100%)' },
            { num: 10, icon: '📢', title: t(lang, 'd10Title'), desc: t(lang, 'd10Desc'), href: `/public-hub?lang=${lang}`, badge: t(lang, 'openBadge'), grad: 'linear-gradient(135deg,#991b1b 0%,#b45309 55%,#1e3a8a 100%)' }
        ];

        const gridHtml = -card" href="${c.href}" style="background:${c.grad}">
              <div>
                <div class="ic">${c.icon}</div>
const { renderPublicHeroBanner } = require('./upgrade-middleware');
/**
 * public-portal.js — Portal Home (10 Dashboards), Staff Login, & 5 Direct-Access Public Portals
 *  #6 Special Gifts (with Dynamic Bank/Telebirr Accounts)
 *  #7 Suggestion Box (Named or Anonymous)
 *  #8 Elders & Pastoral Care Request Form
 *  #9 Membership Registration Form (Photo + Ministry + Cell Group)
 *  #10 Public Church Reading Hub (Announcements, Schedule, Sermons, Ministries, Bank Info)
 *  Plus: /verify-member/:code, /qr.png, /files/:name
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
    const { pool, q, qOne, ready, upload, uploadDir, saveFileToDb, logActivity, lazyPruneSessions } = ctx;

    const formLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 40, standardHeaders: true, legacyHeaders: false });
    const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 25, standardHeaders: true, legacyHeaders: false });

    const roleRoute = (role) => ({
        chairperson: '/chairperson',
        secretary: '/secretary',
        treasurer: '/treasurer',
        auditor: '/auditor',
        deacon: '/deacon',
        elders: '/elders'
    })[role] || '/';

    // ---- Persistent file serving (Disk + PostgreSQL fallback for Render redeploys) ----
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

    // ---- Fast cached QR PNG generator ----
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
        const cards = [
            { num: 1, icon: '👑', title: t(lang, 'd1Title'), desc: t(lang, 'd1Desc'), href: `/chairperson?lang=${lang}`, badge: t(lang, 'staffBadge'), grad: 'linear-gradient(135deg,#0f172a 0%,#1e3a8a 60%,#b45309 100%)' },
            { num: 2, icon: '📝', title: t(lang, 'd2Title'), desc: t(lang, 'd2Desc'), href: `/secretary?lang=${lang}`, badge: t(lang, 'staffBadge'), grad: 'linear-gradient(135deg,#1e3a8a 0%,#2563eb 60%,#0284c7 100%)' },
            { num: 3, icon: '💰', title: t(lang, 'd3Title'), desc: t(lang, 'd3Desc'), href: `/treasurer?lang=${lang}`, badge: t(lang, 'staffBadge'), grad: 'linear-gradient(135deg,#064e3b 0%,#059669 60%,#d97706 100%)' },
            { num: 4, icon: '🔍', title: t(lang, 'd4Title'), desc: t(lang, 'd4Desc'), href: `/auditor?lang=${lang}`, badge: t(lang, 'staffBadge'), grad: 'linear-gradient(135deg,#4c1d95 0%,#7c3aed 60%,#2563eb 100%)' },
            { num: 5, icon: '🧺', title: t(lang, 'd5Title'), desc: t(lang, 'd5Desc'), href: `/deacon?lang=${lang}`, badge: t(lang, 'staffBadge'), grad: 'linear-gradient(135deg,#7c2d12 0%,#d97706 65%,#f59e0b 100%)' },
            { num: 6, icon: '🎁', title: t(lang, 'd6Title'), desc: t(lang, 'd6Desc'), href: `/special-gifts?lang=${lang}`, badge: t(lang, 'openBadge'), grad: 'linear-gradient(135deg,#881337 0%,#e11d48 60%,#f59e0b 100%)' },
            { num: 7, icon: '💬', title: t(lang, 'd7Title'), desc: t(lang, 'd7Desc'), href: `/suggestions?lang=${lang}`, badge: t(lang, 'openBadge'), grad: 'linear-gradient(135deg,#134e4a 0%,#0d9488 60%,#0284c7 100%)' },
            { num: 8, icon: '🙏', title: t(lang, 'd8Title'), desc: t(lang, 'd8Desc'), href: `/elders-request?lang=${lang}`, badge: t(lang, 'openPlusLogin'), grad: 'linear-gradient(135deg,#581c87 0%,#9333ea 60%,#db2777 100%)' },
            { num: 9, icon: '🪪', title: t(lang, 'd9Title'), desc: t(lang, 'd9Desc'), href: `/membership-form?lang=${lang}`, badge: t(lang, 'openBadge'), grad: 'linear-gradient(135deg,#14532d 0%,#16a34a 60%,#0d9488 100%)' },
            { num: 10, icon: '📢', title: t(lang, 'd10Title'), desc: t(lang, 'd10Desc'), href: `/public-hub?lang=${lang}`, badge: t(lang, 'openBadge'), grad: 'linear-gradient(135deg,#991b1b 0%,#b45309 55%,#1e3a8a 100%)' }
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
          ${renderPublicHeroBanner({ verse: esc(getVerseOfTheDay(lang)) })}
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
        ].map(([v, lbl]) => `<option value="${v}"${preRole === v ? ' selected' : ''}>${esc(lbl)}</option>`).join('');

        const body = `
          <div class="card" style="max-width:480px;margin:20px auto;text-align:center">
            <img src="/public/logo.png" alt="Logo" style="width:94px;height:94px;border-radius:50%;border:4px solid #facc15;box-shadow:0 6px 18px rgba(0,0,0,.22);margin-bottom:10px">
            <h2 style="display:block;font-size:22px">${esc(t(lang, 'staffLoginTitle'))}</h2>
            <p style="color:var(--text2);font-size:13px;margin:0 0 14px">${esc(t(lang, 'churchName'))} · ${esc(t(lang, 'branchName'))}</p>
            <form method="POST" action="/login?lang=${lang}" style="text-align:left">
              <label class="f">${esc(t(lang, 'role'))}</label>
              <select name="role">${roleOpts}</select>
              <label class="f">${esc(t(lang, 'username'))}</label>
              <input type="text" name="username" required autocomplete="username" placeholder="e.g. chairperson">
              <label class="f">${esc(t(lang, 'password'))}</label>
              <input type="password" name="password" required autocomplete="current-password" placeholder="••••••••">
              <button type="submit" class="btn gold" style="width:100%;margin-top:16px;padding:13px;font-size:15px">${esc(t(lang, 'signInBtn'))}</button>
            </form>
            <div style="margin-top:14px"><a class="btn gray sm" href="/?lang=${lang}">${esc(t(lang, 'backHome'))}</a></div>
          </div>`;
        res.send(renderLayout(req, { title: t(lang, 'login'), body, err }));
    });

    app.post('/login', loginLimiter, async (req, res) => {
        lazyPruneSessions();
        const lang = getLang(req);
        const role = String((req.body && req.body.role) || '').toLowerCase().trim();
        const username = String((req.body && req.body.username) || '').trim().toLowerCase();
        const password = String((req.body && req.body.password) || '');
        try {
            await ready;
            const user = await qOne('SELECT * FROM staff_users WHERE LOWER(username)=$1 AND is_active=TRUE', [username]);
            if (!user || !bcrypt.compareSync(password, user.password_hash)) {
                logActivity(role, username, 'LOGIN_FAILED', 'Invalid credentials', req);
                return res.redirect(`/login?role=${encodeURIComponent(role)}&lang=${lang}&err=1`);
            }
            // Chairperson can sign into any dashboard; other staff go to their assigned dashboard
            if (user.role !== 'chairperson' && role && user.role !== role) {
                logActivity(role, username, 'LOGIN_ROLE_MISMATCH', `User role=${user.role}`, req);
                return res.redirect(`/login?role=${encodeURIComponent(role)}&lang=${lang}&err=1`);
            }
            req.session.staff = { id: user.id, username: user.username, role: user.role, full_name: user.full_name };
            logActivity(user.role, user.full_name, 'LOGIN_SUCCESS', `Target=${role || user.role}`, req);
            const dest = user.role === 'chairperson' && role && roleRoute(role) !== '/' ? roleRoute(role) : roleRoute(user.role);
            return res.redirect(`${dest}?lang=${lang}`);
        } catch (e) {
            console.error('[login]', e.message);
            return res.redirect(`/login?lang=${lang}&err=1`);
        }
    });

    app.get('/logout', (req, res) => {
        const lang = getLang(req);
        if (req.session) req.session.destroy(() => res.redirect(`/?lang=${lang}`));
        else res.redirect(`/?lang=${lang}`);
    });

    // ---- #6 SPECIAL GIFTS PORTAL (Direct Open — Dynamic Bank Accounts from DB) ----
    app.get('/special-gifts', async (req, res) => {
        const lang = getLang(req);
        await ready;
        const accounts = await q('SELECT * FROM payment_accounts WHERE is_active=TRUE ORDER BY id ASC');
        const ref = req.query.ref ? String(req.query.ref) : '';
        const accCards = accounts.length
            ? accounts.map(a => `
                <div style="padding:14px;border-radius:16px;background:linear-gradient(135deg,#eff6ff,#fef3c7);border:2px solid #f59e0b;color:#0f172a">
                  <div style="font-weight:900;color:#1e3a8a;font-size:15px">🏦 ${esc(a.bank_name)}</div>
                  <div style="font-size:13px;font-weight:700;margin:3px 0">${esc(a.account_name)}</div>
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:6px">
                    <b style="font-size:17px;color:#b45309;letter-spacing:1px">${esc(a.account_number)}</b>
                    <button type="button" class="btn sm gold" onclick="copyText('${esc(a.account_number)}',this)">📋 Copy</button>
                  </div>
                  ${a.note ? `<small style="color:#475569;display:block;margin-top:4px">${esc(a.note)}</small>` : ''}
                </div>`).join('')
            : `<div style="padding:14px;border-radius:14px;background:#fef3c7;color:#92400e;font-weight:700">ℹ️ የባንክና Telebirr አካውንቶች በሰብሳቢው / ገንዘብ ያዡ ዳሽቦርድ ውስጥ ሲገቡ እዚህ በቀጥታ ይታያሉ። (Bank/Telebirr accounts added by Treasurer/Chairperson will appear here.)</div>`;

        const refBanner = ref ? `<div class="flash ok">🎉 ስጦታዎ በተሳካ ሁኔታ ተመዝግቧል! እግዚአብሔር ይባርክዎ! የማረጋገጫ ቁጥር (Ref): <b>${esc(ref)}</b> <button type="button" class="btn sm green" onclick="window.print()">🖨️ Print</button></div>` : '';

        const body = `
          ${refBanner}
          <div class="card">
            <div class="section-head">
              <h2>🎁 ${esc(t(lang, 'd6Title'))}</h2>
              <a class="btn gray sm" href="/?lang=${lang}">${esc(t(lang, 'backHome'))}</a>
            </div>
            <p style="color:var(--text2);margin:0 0 12px;font-weight:600">«እግዚአብሔር በደስታ የሚሰጠውን ይወዳልና» — 2 ቆሮንቶስ 9:7 · 2 Corinthians 9:7</p>
            <h3 style="font-size:16px">🏦 የቤተክርስቲያኑ ኦፊሴላዊ የባንክና Telebirr አካውንቶች / Church Giving Accounts</h3>
            <div class="grid2" style="margin-bottom:18px">${accCards}</div>

            <form method="POST" action="/special-gifts?lang=${lang}" enctype="multipart/form-data">
              <div class="grid2">
                <div><label class="f">${esc(t(lang, 'fullName'))} (ወይም Anonymous)</label><input type="text" name="giver_name" required placeholder="ስምዎ ወይም 'የእግዚአብሔር ባሪያ'"></div>
                <div><label class="f">${esc(t(lang, 'phone'))}</label><input type="tel" name="phone" placeholder="09XXXXXXXX"></div>
                <div>
                  <label class="f">የስጦታው ዓላማ / Gift Purpose *</label>
                  <select name="purpose" required>
                    <option value="Church Building / የቤተክርስቲያን ሕንፃ">🏗️ Church Building / የቤተክርስቲያን ሕንፃ</option>
                    <option value="Evangelism & Missions / ወንጌል ሥርጭት">🌍 Evangelism &amp; Missions / ወንጌል ሥርጭት</option>
                    <option value="Tithe / አሥራት">✨ Tithe / አሥራት</option>
                    <option value="Thanksgiving / የምስጋና ስጦታ">🙏 Thanksgiving / የምስጋና ስጦታ</option>
                    <option value="Choir & Youth / መዘምራንና ወጣቶች">🎵 Choir &amp; Youth / መዘምራንና ወጣቶች</option>
                    <option value="Charity & Compassion / ለችግረኞች እርዳታ">❤️ Charity &amp; Compassion / ለችግረኞች እርዳታ</option>
                    <option value="General Support / አጠቃላይ ድጋፍ">🏛️ General Support / አጠቃላይ ድጋፍ</option>
                  </select>
                </div>
                <div><label class="f">${esc(t(lang, 'amount'))} *</label><input type="number" step="0.01" min="1" name="amount" required placeholder="e.g. 1000"></div>
                <div>
                  <label class="f">የክፍያ መንገድ / Payment Method</label>
                  <select name="payment_method">
                    <option value="CBE">CBE (Commercial Bank of Ethiopia)</option>
                    <option value="Telebirr">Telebirr</option>
                    <option value="Abyssinia / Dashen / Awash">Other Bank Transfer</option>
                    <option value="Cash in Office">Cash in Church Office</option>
                    <option value="Diaspora / Remittance">Diaspora / International Transfer</option>
                  </select>
                </div>
                <div><label class="f">Transaction ID / የደረሰኝ ቁጥር</label><input type="text" name="txn_id" placeholder="e.g. FT26340..."></div>
                <div><label class="f">ከተማ / አገር (Location)</label><input type="text" name="location" placeholder="e.g. Yaye / Hawassa / Addis Ababa / USA"></div>
                <div><label class="f">የደረሰኝ ፎቶ / Receipt Photo (አማራጭ)</label><input type="file" name="slip" accept="image/*"></div>
              </div>
              <label class="f">መልእክት / የጸሎት ሐሳብ (Optional Message)</label>
              <textarea name="message" rows="2" placeholder="መልእክትዎን እዚህ ይጻፉ..."></textarea>
              <label style="display:flex;align-items:center;gap:8px;margin-top:10px;font-weight:700;cursor:pointer">
                <input type="checkbox" name="is_anonymous" value="1" style="width:18px;height:18px"> ስሜ በይፋ አይታይ (Keep Anonymous in Public Reports)
              </label>
              <button type="submit" class="btn gold" style="margin-top:14px;padding:12px 26px;font-size:15px">🎁 ${esc(t(lang, 'submit'))}</button>
            </form>
          </div>`;
        res.send(renderLayout(req, { title: t(lang, 'd6Title'), body }));
    });

    app.post('/special-gifts', formLimiter, upload.single('slip'), async (req, res) => {
        const lang = getLang(req);
        try {
            await ready;
            const b = req.body || {};
            const isAnon = !!b.is_anonymous;
            const giver = isAnon ? 'Anonymous' : xss(String(b.giver_name || 'Giver').trim().slice(0, 80));
            const amount = Math.max(0, parseFloat(b.amount) || 0);
            if (!amount) return res.redirect(`/special-gifts?lang=${lang}`);
            const slipFile = req.file ? await saveFileToDb(req.file) : '';
            const refCode = 'GIFT-' + crypto.randomInt(100000, 999999);
            await pool.query(
                `INSERT INTO special_gifts (ref_code, giver_name, is_anonymous, phone, location, purpose, amount, payment_method, txn_id, slip_file, message)
                 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
                [refCode, giver, isAnon, xss(String(b.phone || '').slice(0, 30)), xss(String(b.location || '').slice(0, 60)),
                 xss(String(b.purpose || 'General').slice(0, 80)), amount, xss(String(b.payment_method || 'CBE').slice(0, 40)),
                 xss(String(b.txn_id || '').slice(0, 60)), slipFile, xss(String(b.message || '').slice(0, 500))]
            );
            logActivity('public', giver, 'SPECIAL_GIFT_SUBMITTED', `${refCode} | ${amount} ETB`, req);
            res.redirect(`/special-gifts?lang=${lang}&ref=${encodeURIComponent(refCode)}`);
        } catch (e) {
            console.error('[special-gifts]', e.message);
            res.redirect(`/special-gifts?lang=${lang}`);
        }
    });

    // ---- #7 SUGGESTION BOX (Direct Open — Named or Anonymous) ----
    app.get('/suggestions', (req, res) => {
        const lang = getLang(req);
        const sent = req.query.sent ? 'አስተያየትዎ በተሳካ ሁኔታ ለቤተክርስቲያኑ ሰብሳቢና ሽማግሌዎች ተልኳል! እናመሰግናለን!' : '';
        const body = `
          <div class="card" style="max-width:740px;margin:auto">
            <div class="section-head">
              <h2>💬 ${esc(t(lang, 'd7Title'))}</h2>
              <a class="btn gray sm" href="/?lang=${lang}">${esc(t(lang, 'backHome'))}</a>
            </div>
            <p style="color:var(--text2);font-weight:600;margin-top:0">ለቤተክርስቲያናችን እድገት የሚጠቅም ሐሳብ፣ ጥያቄ፣ ቅሬታ ወይም ምስጋና በስምዎ ወይም በሚስጥር (Anonymous) ይጻፉ። ቀጥታ ለሰብሳቢውና ለሽማግሌዎች ይደርሳል።</p>
            <form method="POST" action="/suggestions?lang=${lang}">
              <div class="grid2">
                <div><label class="f">${esc(t(lang, 'fullName'))} (አማራጭ / Optional)</label><input type="text" name="sender_name" placeholder="ባዶ ከተዉት Anonymous ይሆናል"></div>
                <div><label class="f">${esc(t(lang, 'phone'))} (አማራጭ / Optional)</label><input type="tel" name="phone" placeholder="09XXXXXXXX"></div>
              </div>
              <label class="f">የአስተያየቱ ዓይነት / Category</label>
              <select name="category">
                <option value="Improvement Idea / የማሻሻያ ሐሳብ">💡 Improvement Idea / የማሻሻያ ሐሳብ</option>
                <option value="Appreciation / ምስጋና">🌟 Appreciation / ምስጋና</option>
                <option value="Ministry & Worship / አገልግሎትና አምልኮ">🎵 Ministry &amp; Worship / አገልግሎትና አምልኮ</option>
                <option value="Concern / ቅሬታ">⚠️ Concern / ቅሬታ</option>
                <option value="Question / ጥያቄ">❓ Question / ጥያቄ</option>
              </select>
              <label class="f">አስተያየትዎ / Your Message *</label>
              <textarea name="message" rows="5" required placeholder="ሐሳብዎን በነፃነትና በፍቅር እዚህ ይጻፉ..."></textarea>
              <label style="display:flex;align-items:center;gap:8px;margin-top:10px;font-weight:700;cursor:pointer">
                <input type="checkbox" name="is_anonymous" value="1" style="width:18px;height:18px"> ስሜ በሚስጥር ይቆይ (Send Anonymously)
              </label>
              <button type="submit" class="btn green" style="margin-top:14px;padding:12px 26px;font-size:15px">📤 ${esc(t(lang, 'submit'))}</button>
            </form>
          </div>`;
        res.send(renderLayout(req, { title: t(lang, 'd7Title'), body, msg: sent }));
    });

    app.post('/suggestions', formLimiter, async (req, res) => {
        const lang = getLang(req);
        try {
            await ready;
            const b = req.body || {};
            const msg = xss(String(b.message || '').trim().slice(0, 2000));
            if (!msg) return res.redirect(`/suggestions?lang=${lang}`);
            const isAnon = !!b.is_anonymous || !String(b.sender_name || '').trim();
            const name = isAnon ? 'Anonymous' : xss(String(b.sender_name).trim().slice(0, 80));
            await pool.query(
                `INSERT INTO suggestions (sender_name, is_anonymous, phone, category, message) VALUES ($1,$2,$3,$4,$5)`,
                [name, isAnon, isAnon ? '' : xss(String(b.phone || '').slice(0, 30)), xss(String(b.category || 'General').slice(0, 60)), msg]
            );
            res.redirect(`/suggestions?lang=${lang}&sent=1`);
        } catch (e) {
            console.error('[suggestions]', e.message);
            res.redirect(`/suggestions?lang=${lang}`);
        }
    });

    // ---- #8 ELDERS & PASTORAL CARE REQUEST FORM (Direct Open + Link to Elders Login) ----
    app.get('/elders-request', (req, res) => {
        const lang = getLang(req);
        const ref = req.query.ref ? String(req.query.ref) : '';
        const msg = ref ? `ጥያቄዎ በሚስጥር ለቤተክርስቲያኑ ሽማግሌዎች ደርሷል! የመከታተያ ቁጥር (Ref): ${ref}` : '';
        const body = `
          <div class="card" style="max-width:780px;margin:auto">
            <div class="section-head">
              <h2>🙏 ${esc(t(lang, 'd8Title'))}</h2>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <a class="btn purple sm" href="/elders?lang=${lang}">🔐 የሽማግሌዎች ዳሽቦርድ (Elders Login)</a>
                <a class="btn gray sm" href="/?lang=${lang}">${esc(t(lang, 'backHome'))}</a>
              </div>
            </div>
            <p style="color:var(--text2);font-weight:600;margin-top:0">የጸሎት ፍላጎት፣ የቤተሰብ/የግል ምክር፣ እርቅ፣ የቤት/ሆስፒታል ጉብኝት ወይም የጥምቀትና ጋብቻ ቀጠሮ ካለዎት እዚህ ይጠይቁ። መረጃው በከፍተኛ ሚስጥር ለሽማግሌዎችና ለሰብሳቢው ብቻ ይደርሳል።</p>
            <form method="POST" action="/elders-request?lang=${lang}">
              <div class="grid2">
                <div><label class="f">${esc(t(lang, 'fullName'))} *</label><input type="text" name="requester_name" required></div>
                <div><label class="f">${esc(t(lang, 'phone'))} *</label><input type="tel" name="phone" required placeholder="09XXXXXXXX"></div>
                <div><label class="f">አድራሻ / ሰፈር (Address)</label><input type="text" name="address" placeholder="ቀበሌ / ሰፈር"></div>
                <div>
                  <label class="f">የጥያቄው ዓይነት / Request Type *</label>
                  <select name="request_type" required>
                    <option value="Prayer Request / የጸሎት ጥያቄ">🙏 Prayer Request / የጸሎት ጥያቄ</option>
                    <option value="Family Counseling & Reconciliation / የቤተሰብ ምክርና እርቅ">👨‍👩‍👧 Family Counseling &amp; Reconciliation / የቤተሰብ ምክርና እርቅ</option>
                    <option value="Personal Pastoral Counseling / የግል መንፈሳዊ ምክር">💬 Personal Counseling / የግል መንፈሳዊ ምክር</option>
                    <option value="Home or Hospital Visit / የቤት ወይም የሆስፒታል ጉብኝት">🏥 Home / Hospital Visit / የቤት ወይም የሆስፒታል ጉብኝት</option>
                    <option value="Baptism / Marriage Appointment / የጥምቀት ወይም ጋብቻ ቀጠሮ">💍 Baptism / Marriage Appointment / የጥምቀት ወይም ጋብቻ ቀጠሮ</option>
                    <option value="Child Dedication / ልጅ ማቅረብ">👶 Child Dedication / ልጅ ማቅረብ</option>
                  </select>
                </div>
                <div><label class="f">የሚመችዎ ቀን / Preferred Date</label><input type="date" name="preferred_date" value="${addisNowIso()}"></div>
              </div>
              <label class="f">ዝርዝር ጉዳይ / Request Details *</label>
              <textarea name="details" rows="4" required placeholder="ሽማግሌዎች እንዲያውቁትና እንዲጸልዩበት የሚፈልጉትን ጉዳይ እዚህ ይጻፉ..."></textarea>
              <button type="submit" class="btn purple" style="margin-top:14px;padding:12px 26px;font-size:15px">🙏 ${esc(t(lang, 'submit'))}</button>
            </form>
          </div>`;
        res.send(renderLayout(req, { title: t(lang, 'd8Title'), body, msg }));
    });

    app.post('/elders-request', formLimiter, async (req, res) => {
        const lang = getLang(req);
        try {
            await ready;
            const b = req.body || {};
            const name = xss(String(b.requester_name || '').trim().slice(0, 80));
            const phone = xss(String(b.phone || '').trim().slice(0, 30));
            const details = xss(String(b.details || '').trim().slice(0, 2000));
            if (!name || !phone || !details) return res.redirect(`/elders-request?lang=${lang}`);
            const refCode = 'ELD-' + crypto.randomInt(10000, 99999);
            await pool.query(
                `INSERT INTO elder_requests (ref_code, requester_name, phone, address, request_type, preferred_date, details)
                 VALUES ($1,$2,$3,$4,$5,$6,$7)`,
                [refCode, name, phone, xss(String(b.address || '').slice(0, 120)),
                 xss(String(b.request_type || 'Prayer Request').slice(0, 100)),
                 xss(String(b.preferred_date || '').slice(0, 20)), details]
            );
            res.redirect(`/elders-request?lang=${lang}&ref=${encodeURIComponent(refCode)}`);
        } catch (e) {
            console.error('[elders-request]', e.message);
            res.redirect(`/elders-request?lang=${lang}`);
        }
    });

    // ---- #9 MEMBERSHIP REGISTRATION FORM (Direct Open) ----
    app.get('/membership-form', (req, res) => {
        const lang = getLang(req);
        const code = req.query.code ? String(req.query.code) : '';
        const msg = code ? `የአባልነት ምዝገባዎ በተሳካ ሁኔታ ተልኳል! ጸሐፊው/ሰብሳቢው ሲያጸድቀው የአባልነት Digital ID ይዘጋጅልዎታል። የመዝገብ ቁጥር: ${code}` : '';
        const mins = (DICT[lang] && DICT[lang].ministries) || DICT.en.ministries;
        const minOpts = mins.map(m => `<option value="${esc(m)}">${esc(m)}</option>`).join('');

        const body = `
          <div class="card" style="max-width:840px;margin:auto">
            <div class="section-head">
              <h2>🪪 ${esc(t(lang, 'd9Title'))}</h2>
              <a class="btn gray sm" href="/?lang=${lang}">${esc(t(lang, 'backHome'))}</a>
            </div>
            <p style="color:var(--text2);font-weight:600;margin-top:0">አዲስና ነባር የያዬ አጥቢያ ምስጋና ቤተክርስቲያን አባላት ሙሉ መረጃዎን ከዚህ በታች ይሙሉ።</p>
            <form method="POST" action="/membership-form?lang=${lang}" enctype="multipart/form-data">
              <div class="grid2">
                <div><label class="f">${esc(t(lang, 'fullName'))} *</label><input type="text" name="full_name" required placeholder="ሙሉ ስም ከነአባትና አያት"></div>
                <div>
                  <label class="f">ፆታ / Gender *</label>
                  <select name="gender"><option value="Male">ወንድ (Male / Labbaa)</option><option value="Female">ሴት (Female / Meyaa)</option></select>
                </div>
                <div><label class="f">ዕድሜ / Age *</label><input type="number" name="age" min="5" max="110" required placeholder="e.g. 25"></div>
                <div><label class="f">${esc(t(lang, 'phone'))} *</label><input type="tel" name="phone" required placeholder="09XXXXXXXX"></div>
                <div><label class="f">አድራሻ (ወረዳ / ቀበሌ / ሰፈር) *</label><input type="text" name="address" required placeholder="e.g. Yaye / Arbegona"></div>
                <div>
                  <label class="f">የጋብቻ ሁኔታ / Marital Status</label>
                  <select name="marital_status">
                    <option value="Single">ያላገባ/ች (Single)</option>
                    <option value="Married">ያገባ/ች (Married)</option>
                    <option value="Widowed">ባለቤት ያጣ/ች (Widowed)</option>
                  </select>
                </div>
                <div><label class="f">የተጠመቁበት ዓመት / Baptism Year (E.C.)</label><input type="text" name="baptism_year" placeholder="e.g. 2014 E.C. (ካልተጠመቁ ባዶ ይተዉ)"></div>
                <div><label class="f">የአገልግሎት ክፍል / Ministry *</label><select name="ministry">${minOpts}</select></div>
                <div><label class="f">የቤት ኅብረት ቡድን / Cell Group</label><input type="text" name="cell_group" placeholder="e.g. ቀጠና 1 / ቤት ኅብረት A"></div>
                <div><label class="f">የአባል ፎቶ / Member Photo (ለDigital ID)</label><input type="file" name="photo" accept="image/*"></div>
                <div><label class="f">የአደጋ ጊዜ ተጠሪ ስም / Emergency Contact</label><input type="text" name="emergency_name" placeholder="የቤተሰብ/ተጠሪ ስም"></div>
                <div><label class="f">የአደጋ ጊዜ ስልክ / Emergency Phone</label><input type="tel" name="emergency_phone" placeholder="09XXXXXXXX"></div>
              </div>
              <label class="f">ተጨማሪ ማስታወሻ (Optional)</label>
              <textarea name="notes" rows="2" placeholder="ከሌላ አጥቢያ የመጡ ከሆነ ወይም ሌላ መረጃ..."></textarea>
              <button type="submit" class="btn green" style="margin-top:14px;padding:13px 28px;font-size:15px">✅ ${esc(t(lang, 'submit'))}</button>
            </form>
          </div>`;
        res.send(renderLayout(req, { title: t(lang, 'd9Title'), body, msg }));
    });

    app.post('/membership-form', formLimiter, upload.single('photo'), async (req, res) => {
        const lang = getLang(req);
        try {
            await ready;
            const b = req.body || {};
            const name = xss(String(b.full_name || '').trim().slice(0, 80));
            if (!name) return res.redirect(`/membership-form?lang=${lang}`);
            const photoFile = req.file ? await saveFileToDb(req.file) : '';
            const code = 'YMEC-' + crypto.randomInt(10000, 99999);
            await pool.query(
                `INSERT INTO members (member_code, full_name, gender, age, phone, address, marital_status, baptism_year, ministry, cell_group, emergency_name, emergency_phone, photo_file, notes, status)
                 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'pending')`,
                [code, name, xss(String(b.gender || 'Male').slice(0, 20)), parseInt(b.age, 10) || null,
                 xss(String(b.phone || '').slice(0, 30)), xss(String(b.address || '').slice(0, 120)),
                 xss(String(b.marital_status || 'Single').slice(0, 30)), xss(String(b.baptism_year || '').slice(0, 30)),
                 xss(String(b.ministry || 'General Member').slice(0, 80)), xss(String(b.cell_group || '').slice(0, 60)),
                 xss(String(b.emergency_name || '').slice(0, 80)), xss(String(b.emergency_phone || '').slice(0, 30)),
                 photoFile, xss(String(b.notes || '').slice(0, 400))]
            );
            logActivity('public', name, 'MEMBER_REGISTERED', code, req);
            res.redirect(`/membership-form?lang=${lang}&code=${encodeURIComponent(code)}`);
        } catch (e) {
            console.error('[membership-form]', e.message);
            res.redirect(`/membership-form?lang=${lang}`);
        }
    });

    // ---- #10 PUBLIC CHURCH READING HUB (Open to Everyone) ----
    app.get('/public-hub', async (req, res) => {
        const lang = getLang(req);
        await ready;
        const [anns, accounts, minStats] = await Promise.all([
            q('SELECT * FROM announcements ORDER BY is_pinned DESC, id DESC LIMIT 40'),
            q('SELECT * FROM payment_accounts WHERE is_active=TRUE ORDER BY id ASC'),
            q("SELECT ministry, COUNT(*)::int AS cnt FROM members WHERE status='approved' GROUP BY ministry ORDER BY cnt DESC")
        ]);

        const schedules = anns.filter(a => a.category === 'Schedule');
        const sermons = anns.filter(a => a.category === 'Sermon');
        const news = anns.filter(a => a.category !== 'Schedule' && a.category !== 'Sermon');

        const renderPost = (p) => {
            let ytHtml = '';
            const ym = String(p.media_url || '').match(/(?:v=|youtu\.be\/|shorts\/)([A-Za-z0-9_-]{11})/);
            if (ym) {
                ytHtml = `<div style="position:relative;padding-bottom:56.25%;height:0;overflow:hidden;border-radius:14px;margin-top:10px;border:2px solid #f59e0b"><iframe src="https://www.youtube.com/embed/${ym[1]}" style="position:absolute;top:0;left:0;width:100%;height:100%;border:0" allowfullscreen></iframe></div>`;
            } else if (p.media_url) {
                ytHtml = `<div style="margin-top:8px"><a class="btn sm gold" href="${esc(p.media_url)}" target="_blank" rel="noopener">🔗 Open Link / Audio</a></div>`;
            }
            const imgHtml = p.photo_file ? `<img src="/files/${esc(p.photo_file)}" style="max-width:100%;max-height:320px;border-radius:14px;margin-top:10px;border:2px solid #cbd5e1">` : '';
            return `<div style="padding:15px;border-radius:16px;border:1.5px solid #cbd5e1;border-left:6px solid ${p.is_pinned ? '#d97706' : '#1d4ed8'};margin-bottom:12px;background:rgba(255,255,255,.85);color:#0f172a">
              <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px">
                <b style="font-size:16px;color:#1e3a8a">${p.is_pinned ? '📌 ' : ''}${esc(p.title)}</b>
                <span class="badge b-info">${esc(p.event_date || String(p.created_at || '').slice(0, 10))}</span>
              </div>
              <div style="white-space:pre-wrap;margin-top:8px;line-height:1.6;font-size:14px">${esc(p.body)}</div>
              ${imgHtml}${ytHtml}
              <small style="color:#64748b;display:block;margin-top:6px">👤 ${esc(p.posted_by || 'Church Office')}</small>
            </div>`;
        };

        const body = `
          <div class="verse-box">
            <p>📖 ${esc(getVerseOfTheDay(lang))}</p>
            <small>${esc(t(lang, 'churchName'))} — ${esc(t(lang, 'branchName'))}</small>
          </div>

          <div class="card">
            <div class="section-head">
              <h2>📢 ${esc(t(lang, 'd10Title'))}</h2>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <a class="btn sm gold" href="/special-gifts?lang=${lang}">🎁 Give</a>
                <a class="btn sm purple" href="/elders-request?lang=${lang}">🙏 Prayer/Elders</a>
                <a class="btn sm green" href="/membership-form?lang=${lang}">🪪 Join Member</a>
                <a class="btn sm gray" href="/?lang=${lang}">${esc(t(lang, 'backHome'))}</a>
              </div>
            </div>

            <div class="tabs">
              <button class="tab-btn on" data-tbtn="pub" onclick="openTab('pub','pNews',this)">📢 Announcements (${news.length})</button>
              <button class="tab-btn" data-tbtn="pub" onclick="openTab('pub','pSched',this)">📅 Weekly Schedule (${schedules.length})</button>
              <button class="tab-btn" data-tbtn="pub" onclick="openTab('pub','pSermon',this)">📖 Sermons &amp; Teachings (${sermons.length})</button>
              <button class="tab-btn" data-tbtn="pub" onclick="openTab('pub','pMin',this)">🎵 Ministries</button>
              <button class="tab-btn" data-tbtn="pub" onclick="openTab('pub','pBank',this)">🏦 Giving Accounts</button>
            </div>

            <div id="pNews" class="tab-pane on" data-tgrp="pub">${news.map(renderPost).join('') || '<p>No announcements yet.</p>'}</div>
            <div id="pSched" class="tab-pane" data-tgrp="pub">${schedules.map(renderPost).join('') || '<p>No schedule posted yet.</p>'}</div>
            <div id="pSermon" class="tab-pane" data-tgrp="pub">${sermons.map(renderPost).join('') || '<p>No sermons posted yet.</p>'}</div>
            <div id="pMin" class="tab-pane" data-tgrp="pub">
              <div class="kpi-grid">
                ${(minStats.length ? minStats : [{ ministry: 'Choir / መዘምራን', cnt: 0 }, { ministry: 'Youth / ወጣቶች', cnt: 0 }, { ministry: 'Women / ሴቶች', cnt: 0 }, { ministry: 'Sunday School / ሰንበት ት/ቤት', cnt: 0 }]).map((m, i) => `
                  <div class="kpi ${['k-blue','k-gold','k-green','k-purple','k-teal','k-red'][i % 6]}">
                    <div class="lbl">✝️ Ministry</div>
                    <div class="val" style="font-size:18px">${esc(m.ministry)}</div>
                    <div class="sub">${m.cnt} Active Member(s)</div>
                  </div>`).join('')}
              </div>
            </div>
            <div id="pBank" class="tab-pane" data-tgrp="pub">
              <div class="grid2">
                ${accounts.map(a => `
                  <div style="padding:14px;border-radius:16px;background:linear-gradient(135deg,#eff6ff,#fef3c7);border:2px solid #f59e0b;color:#0f172a">
                    <b style="color:#1e3a8a;font-size:16px">🏦 ${esc(a.bank_name)}</b>
                    <div style="font-weight:700;margin:4px 0">${esc(a.account_name)}</div>
                    <div style="display:flex;justify-content:space-between;align-items:center">
                      <b style="font-size:18px;color:#b45309">${esc(a.account_number)}</b>
                      <button type="button" class="btn sm gold" onclick="copyText('${esc(a.account_number)}',this)">📋 Copy</button>
                    </div>
                  </div>`).join('') || '<p>No bank accounts added yet. Treasurer/Chairperson can add them from the dashboard.</p>'}
              </div>
              <div style="margin-top:14px"><a class="btn gold" href="/special-gifts?lang=${lang}">🎁 Submit Special Gift Receipt →</a></div>
            </div>
          </div>`;
        res.send(renderLayout(req, { title: t(lang, 'd10Title'), body }));
    });

    // ---- PUBLIC QR VERIFICATION FOR MEMBER DIGITAL ID ----
    app.get('/verify-member/:code', async (req, res) => {
        const lang = getLang(req);
        await ready;
        const code = String(req.params.code || '').trim().toUpperCase();
        const m = await qOne('SELECT * FROM members WHERE UPPER(member_code)=$1', [code]);
        if (!m) {
            return res.status(404).send(renderLayout(req, {
                title: 'Member Verification',
                body: `<div class="card" style="max-width:480px;margin:20px auto;text-align:center;border-color:#ef4444"><h2 style="color:#dc2626">❌ Member ID Not Found</h2><p>Code <b>${esc(code)}</b> is not registered at Yaye Local Church.</p></div>`
            }));
        }
        const ok = m.status === 'approved';
        const body = `
          <div class="card" style="max-width:500px;margin:20px auto;text-align:center;border:3px solid ${ok ? '#16a34a' : '#f59e0b'}">
            <div class="badge ${ok ? 'b-ok' : 'b-warn'}" style="font-size:15px;padding:7px 18px;margin-bottom:12px">${ok ? '✅ VERIFIED CHURCH MEMBER' : '⏳ PENDING APPROVAL'}</div>
            <div><img src="${m.photo_file ? '/files/' + esc(m.photo_file) : '/public/logo.png'}" style="width:120px;height:145px;object-fit:cover;border-radius:16px;border:3px solid #f59e0b"></div>
            <h2 style="display:block;margin-top:10px">${esc(m.full_name)}</h2>
            <p><b>ID:</b> ${esc(m.member_code)} · <b>Ministry:</b> ${esc(m.ministry)}</p>
            <p><b>Cell Group:</b> ${esc(m.cell_group || '-')} · <b>Baptism:</b> ${esc(m.baptism_year || '-')}</p>
            <small style="color:var(--text2)">Ethiopia Misgana Evangelical Church — Yaye Local Church</small>
          </div>`;
        res.send(renderLayout(req, { title: 'Verify Member', body }));
    });
};
