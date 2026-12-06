const { renderPublicHeroBanner, sendTelegramAlert } = require('./upgrade-middleware');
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
            const png = await bwipjs.toBuffer({
                bcid: 'qrcode',
                text: txt,
                scale: 4,
                paddingwidth: 2,
                paddingheight: 2,
                backgroundcolor: 'FFFFFF',
                barcolor: '000000'
            });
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
            stats = {
                members: mRow ? mRow.c : 0,
                prayers: pRow ? pRow.c : 0,
                announcements: aRow ? aRow.c : 0
            };
        } catch (_) {}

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
              <select name="role" required style="width:100%;padding:10px;border-radius:8px;border:1px solid #cbd5e1;margin-bottom:14px;">
                ${roleOpts}
              </select>
              <label style="display:block;font-weight:700;margin-bottom:6px;">Username / መለያ ስም</label>
              <input name="username" required autocomplete="username" style="width:100%;padding:10px;border-radius:8px;border:1px solid #cbd5e1;margin-bottom:14px;" />
              <label style="display:block;font-weight:700;margin-bottom:6px;">Password / የይለፍ ቃል</label>
              <input type="password" name="password" required autocomplete="current-password" style="width:100%;padding:10px;border-radius:8px;border:1px solid #cbd5e1;margin-bottom:18px;" />
              <button type="submit" class="btn" style="width:100%;padding:12px;background:#1e3a8a;color:#fff;border:none;border-radius:10px;font-weight:800;cursor:pointer;">Login / ግባ</button>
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

    // ---- #6 SPECIAL GIFTS ----
    app.get('/special-gifts', async (req, res) => {
        const lang = getLang(req);
        let banks = [];
        try {
            await ready;
            banks = await q('SELECT * FROM bank_accounts WHERE is_active = TRUE ORDER BY id ASC');
        } catch (_) {}

        const bankHtml = banks.length
            ? banks.map(b => `<li><strong>${esc(b.bank_name)}:</strong> ${esc(b.account_name)} — <code>${esc(b.account_number)}</code></li>`).join('')
            : '<li><strong>CBE / Telebirr:</strong> Yaye Local Church (Ask Treasurer for current account)</li>';

        const ok = req.query.ok ? `<div style="background:#dcfce7;color:#166534;padding:12px;border-radius:10px;margin-bottom:16px;font-weight:700;">✅ ስጦታዎ በተሳካ ሁኔታ ተመዝግቧል! እግዚአብሔር ይባርክዎ።</div>` : '';

        const body = `
          <div class="card" style="max-width:680px;margin:16px auto;padding:24px;">
            <h2 style="margin-top:0;">🎁 ${esc(t(lang, 'd6Title'))}</h2>
            ${ok}
            <div style="background:#eff6ff;border-left:4px solid #1e3a8a;padding:12px 16px;border-radius:8px;margin-bottom:18px;">
              <strong>🏦 የቤተክርስቲያን የባንክና ቴሌብር አካውንቶች፦</strong>
              <ul style="margin:8px 0 0;padding-left:20px;">${bankHtml}</ul>
            </div>
            <form method="POST" action="/special-gifts?lang=${lang}" enctype="multipart/form-data">
              <label style="display:block;font-weight:700;margin-bottom:4px;">Donor Name / የሰጪው ስም (Optional)</label>
              <input name="donor_name" placeholder="ስም ወይም Anonymous" style="width:100%;padding:10px;border-radius:8px;border:1px solid #cbd5e1;margin-bottom:12px;" />
              <label style="display:block;font-weight:700;margin-bottom:4px;">Phone / ስልክ ቁጥር</label>
              <input name="phone" placeholder="09..." style="width:100%;padding:10px;border-radius:8px;border:1px solid #cbd5e1;margin-bottom:12px;" />
              <label style="display:block;font-weight:700;margin-bottom:4px;">Purpose / የስጦታው ዓላማ</label>
              <select name="purpose" style="width:100%;padding:10px;border-radius:8px;border:1px solid #cbd5e1;margin-bottom:12px;">
                <option value="Tithe / አስራት">Tithe / አስራት</option>
                <option value="Thanksgiving / የምስጋና መባ">Thanksgiving / የምስጋና መባ</option>
                <option value="Building & Development / ለሕንጻና ልማት">Building & Development / ለሕንጻና ልማት</option>
                <option value="Charity & Needy / ለድሆች መርጃ">Charity & Needy / ለድሆች መርጃ</option>
              </select>
              <label style="display:block;font-weight:700;margin-bottom:4px;">Amount (ETB) / የገንዘብ መጠን *</label>
              <input type="number" step="0.01" name="amount" required style="width:100%;padding:10px;border-radius:8px;border:1px solid #cbd5e1;margin-bottom:12px;" />
              <label style="display:block;font-weight:700;margin-bottom:4px;">Payment Method & Reference / የባንክ ወይም ቴሌብር ማጣቀሻ</label>
              <input name="transaction_ref" placeholder="ለምሳሌ CBE FT26... ወይም Telebirr Ref" style="width:100%;padding:10px;border-radius:8px;border:1px solid #cbd5e1;margin-bottom:12px;" />
              <label style="display:block;font-weight:700;margin-bottom:4px;">Receipt Screenshot / የደረሰኝ ፎቶ (Optional)</label>
              <input type="file" name="receipt" accept="image/*,.pdf" style="margin-bottom:16px;" />
              <button type="submit" style="width:100%;padding:12px;background:#be123c;color:#fff;border:none;border-radius:10px;font-weight:800;cursor:pointer;">Submit Special Gift / ስጦታውን ላክ</button>
            </form>
            <div style="margin-top:16px;"><a href="/?lang=${lang}">&larr; ${esc(t(lang, 'backHome') || 'Home')}</a></div>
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

            await q(
                'INSERT INTO special_gifts (donor_name, phone, purpose, amount, payment_method, transaction_ref, receipt_file) VALUES ($1,$2,$3,$4,$5,$6,$7)',
                [donor, phone, purpose, amount, 'Bank/Telebirr', ref, receiptFile]
            );
            sendTelegramAlert(`🎁 *አዲስ ልዩ ስጦታ ተመዝግቧል!*\nሰጪ: ${donor}\nመጠን: ${amount} ETB\nዓላማ: ${purpose}`);
            res.redirect(`/special-gifts?ok=1&lang=${lang}`);
        } catch (err) {
            console.error('[Special Gift Error]', err);
            res.redirect(`/special-gifts?lang=${lang}`);
        }
    });

    // ---- #7 SUGGESTION BOX ----
    app.get('/suggestions', (req, res) => {
        const lang = getLang(req);
        const ok = req.query.ok ? `<div style="background:#dcfce7;color:#166534;padding:12px;border-radius:10px;margin-bottom:16px;font-weight:700;">✅ ሀሳብዎ በተሳካ ሁኔታ ተልኳል! እናመሰግናለን።</div>` : '';
        const body = `
          <div class="card" style="max-width:640px;margin:16px auto;padding:24px;">
            <h2 style="margin-top:0;">💬 ${esc(t(lang, 'd7Title'))}</h2>
            ${ok}
            <form method="POST" action="/suggestions?lang=${lang}">
              <label style="display:block;font-weight:700;margin-bottom:4px;">Your Name / ስምዎ (ባዶ ከተዉት በስውር ይላካል)</label>
              <input name="sender_name" placeholder="Anonymous / ስም አልባ" style="width:100%;padding:10px;border-radius:8px;border:1px solid #cbd5e1;margin-bottom:12px;" />
              <label style="display:block;font-weight:700;margin-bottom:4px;">Category / ዘርፍ</label>
              <select name="category" style="width:100%;padding:10px;border-radius:8px;border:1px solid #cbd5e1;margin-bottom:12px;">
                <option value="General / አጠቃላይ ሀሳብ">General / አጠቃላይ ሀሳብ</option>
                <option value="Worship & Choir / አምልኮና መዘምራን">Worship & Choir / አምልኮና መዘምራን</option>
                <option value="Youth & Sunday School / ወጣቶችና ሰንበት ት/ቤት">Youth & Sunday School / ወጣቶችና ሰንበት ት/ቤት</option>
                <option value="Administration / አስተዳደር">Administration / አስተዳደር</option>
              </select>
              <label style="display:block;font-weight:700;margin-bottom:4px;">Message / መልዕክትዎ *</label>
              <textarea name="message" rows="5" required style="width:100%;padding:10px;border-radius:8px;border:1px solid #cbd5e1;margin-bottom:16px;"></textarea>
              <button type="submit" style="width:100%;padding:12px;background:#0d9488;color:#fff;border:none;border-radius:10px;font-weight:800;cursor:pointer;">Send Suggestion / ሀሳብ ላክ</button>
            </form>
            <div style="margin-top:16px;"><a href="/?lang=${lang}">&larr; ${esc(t(lang, 'backHome') || 'Home')}</a></div>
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
            if (message) {
                await q('INSERT INTO suggestions (sender_name, category, message) VALUES ($1,$2,$3)', [sender, category, message]);
            }
            res.redirect(`/suggestions?ok=1&lang=${lang}`);
        } catch (_) {
            res.redirect(`/suggestions?lang=${lang}`);
        }
    });

    // ---- #8 ELDERS & PASTORAL CARE REQUEST ----
    app.get('/elders-request', (req, res) => {
        const lang = getLang(req);
        const ok = req.query.ok ? `<div style="background:#dcfce7;color:#166534;padding:12px;border-radius:10px;margin-bottom:16px;font-weight:700;">✅ የጸሎትና የሽማግሌዎች ጥያቄዎ ደርሷል!</div>` : '';
        const body = `
          <div class="card" style="max-width:640px;margin:16px auto;padding:24px;">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
              <h2 style="margin:0;">🙏 ${esc(t(lang, 'd8Title'))}</h2>
              <a href="/login?role=elders&lang=${lang}" class="yaye-pill yaye-pill-blue" style="text-decoration:none;">🔐 Elders Login</a>
            </div>
            ${ok}
            <form method="POST" action="/elders-request?lang=${lang}" style="margin-top:16px;">
              <label style="display:block;font-weight:700;margin-bottom:4px;">Full Name / ሙሉ ስም *</label>
              <input name="requester_name" required style="width:100%;padding:10px;border-radius:8px;border:1px solid #cbd5e1;margin-bottom:12px;" />
              <label style="display:block;font-weight:700;margin-bottom:4px;">Phone / ስልክ ቁጥር</label>
              <input name="phone" style="width:100%;padding:10px;border-radius:8px;border:1px solid #cbd5e1;margin-bottom:12px;" />
              <label style="display:block;font-weight:700;margin-bottom:4px;">Request Type / የጥያቄው ዓይነት</label>
              <select name="request_type" style="width:100%;padding:10px;border-radius:8px;border:1px solid #cbd5e1;margin-bottom:12px;">
                <option value="Prayer Request / የጸሎት ጥያቄ">Prayer Request / የጸሎት ጥያቄ</option>
                <option value="Home Visit / የቤት ጉብኝት">Home Visit / የቤት ጉብኝት</option>
                <option value="Pastoral Counseling / መንፈሳዊ ምክር">Pastoral Counseling / መንፈሳዊ ምክር</option>
                <option value="Sick Visit / የታመመ መጠየቅ">Sick Visit / የታመመ መጠየቅ</option>
              </select>
              <label style="display:block;font-weight:700;margin-bottom:4px;">Details / ዝርዝር ሁኔታ *</label>
              <textarea name="details" rows="4" required style="width:100%;padding:10px;border-radius:8px;border:1px solid #cbd5e1;margin-bottom:16px;"></textarea>
              <button type="submit" style="width:100%;padding:12px;background:#7e22ce;color:#fff;border:none;border-radius:10px;font-weight:800;cursor:pointer;">Submit Request / ጥያቄውን ላክ</button>
            </form>
            <div style="margin-top:16px;display:flex;justify-content:space-between;">
              <a href="/?lang=${lang}">&larr; ${esc(t(lang, 'backHome') || 'Home')}</a>
              <a href="/prayer-wall">🙏 የጸሎት ግድግዳ ይመልከቱ &rarr;</a>
            </div>
          </div>`;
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
        } catch (_) {
            res.redirect(`/elders-request?lang=${lang}`);
        }
    });

    // ---- #9 MEMBERSHIP REGISTRATION FORM ----
    app.get('/membership-form', (req, res) => {
        const lang = getLang(req);
        const code = req.query.code ? String(req.query.code) : '';
        const ok = code ? `
          <div style="background:#dcfce7;color:#166534;padding:14px;border-radius:10px;margin-bottom:16px;">
            ✅ <strong>ምዝገባዎ ተጠናቋል!</strong> የአባልነት መለያ ቁጥርዎ: <strong>${esc(code)}</strong><br/>
            <a href="/member-card/${encodeURIComponent(code)}" style="display:inline-block;margin-top:8px;background:#1e3a8a;color:#fff;padding:6px 14px;border-radius:999px;text-decoration:none;font-weight:700;">🪪 ዲጂታል መታወቂያዎን ይመልከቱ</a>
          </div>` : '';

        const body = `
          <div class="card" style="max-width:660px;margin:16px auto;padding:24px;">
            <h2 style="margin-top:0;">🪪 ${esc(t(lang, 'd9Title'))}</h2>
            ${ok}
            <form method="POST" action="/membership-form?lang=${lang}" enctype="multipart/form-data">
              <label style="display:block;font-weight:700;margin-bottom:4px;">Full Name / ሙሉ ስም ከነአያት *</label>
              <input name="full_name" required style="width:100%;padding:10px;border-radius:8px;border:1px solid #cbd5e1;margin-bottom:12px;" />
              <label style="display:block;font-weight:700;margin-bottom:4px;">Gender / ጾታ</label>
              <select name="gender" style="width:100%;padding:10px;border-radius:8px;border:1px solid #cbd5e1;margin-bottom:12px;">
                <option value="Male / ወንድ">Male / ወንድ</option>
                <option value="Female / ሴት">Female / ሴት</option>
              </select>
              <label style="display:block;font-weight:700;margin-bottom:4px;">Phone / ስልክ ቁጥር *</label>
              <input name="phone" required style="width:100%;padding:10px;border-radius:8px;border:1px solid #cbd5e1;margin-bottom:12px;" />
              <label style="display:block;font-weight:700;margin-bottom:4px;">Address / መኖሪያ ሰፈር</label>
              <input name="address" style="width:100%;padding:10px;border-radius:8px;border:1px solid #cbd5e1;margin-bottom:12px;" />
              <label style="display:block;font-weight:700;margin-bottom:4px;">Ministry / የሚያገለግሉበት ዘርፍ</label>
              <select name="ministry" style="width:100%;padding:10px;border-radius:8px;border:1px solid #cbd5e1;margin-bottom:12px;">
                <option value="Congregation / ምዕመን">Congregation / ምዕመን</option>
                <option value="Choir / መዘምራን">Choir / መዘምራን</option>
                <option value="Sunday School / ሰንበት ትምህርት ቤት">Sunday School / ሰንበት ትምህርት ቤት</option>
                <option value="Prayer Team / የጸሎት ቡድን">Prayer Team / የጸሎት ቡድን</option>
                <option value="Deacons & Ushers / ዲያቆናትና አስተናጋጆች">Deacons & Ushers / ዲያቆናትና አስተናጋጆች</option>
                <option value="Youth / ወጣቶች">Youth / ወጣቶች</option>
              </select>
              <label style="display:block;font-weight:700;margin-bottom:4px;">Cell Group / የቤት ህብረት (ቀጠና)</label>
              <input name="cell_group" placeholder="ለምሳሌ ቀጠና 1" style="width:100%;padding:10px;border-radius:8px;border:1px solid #cbd5e1;margin-bottom:12px;" />
              <label style="display:block;font-weight:700;margin-bottom:4px;">Photo / የመታወቂያ ፎቶ (Optional)</label>
              <input type="file" name="photo" accept="image/*" style="margin-bottom:16px;" />
              <button type="submit" style="width:100%;padding:12px;background:#15803d;color:#fff;border:none;border-radius:10px;font-weight:800;cursor:pointer;">Register Member / ተመዝገብ</button>
            </form>
            <div style="margin-top:16px;"><a href="/?lang=${lang}">&larr; ${esc(t(lang, 'backHome') || 'Home')}</a></div>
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

            await q(
                'INSERT INTO members (member_code, full_name, gender, phone, address, ministry, cell_group, photo_file) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
                [memberCode, fullName, gender, phone, address, ministry, cellGroup, photoFile]
            );
            sendTelegramAlert(`🪪 *አዲስ አባል ተመዝግቧል!*\nስም: ${fullName}\nመለያ: ${memberCode}\nዘርፍ: ${ministry}`);
            res.redirect(`/membership-form?code=${encodeURIComponent(memberCode)}&lang=${lang}`);
        } catch (err) {
            console.error('[Membership Error]', err);
            res.redirect(`/membership-form?lang=${lang}`);
        }
    });

    // ---- #10 PUBLIC CHURCH READING HUB ----
    app.get('/public-hub', async (req, res) => {
        const lang = getLang(req);
        let announcements = [];
        let banks = [];
        try {
            await ready;
            announcements = await q('SELECT * FROM announcements ORDER BY id DESC LIMIT 20');
            banks = await q('SELECT * FROM bank_accounts WHERE is_active = TRUE ORDER BY id ASC');
        } catch (_) {}

        const annHtml = announcements.length
            ? announcements.map(a => `
                <div class="yaye-glass-card" style="padding:16px;margin-bottom:12px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                    <h3 style="margin:0;">${esc(a.title)}</h3>
                    <span class="yaye-pill yaye-pill-gold">${esc(a.category || 'ማስታወቂያ')}</span>
                  </div>
                  ${a.event_date ? `<div style="font-size:0.85rem;color:#b45309;font-weight:700;margin-top:4px;">📅 ቀን: ${esc(a.event_date)}</div>` : ''}
                  <p style="margin:8px 0 0;line-height:1.6;">${esc(a.body)}</p>
                </div>`).join('')
            : '<div class="yaye-glass-card" style="padding:18px;">እስካሁን የተለጠፈ አዲስ ማስታወቂያ የለም።</div>';

        const bankHtml = banks.length
            ? banks.map(b => `<li><strong>${esc(b.bank_name)}:</strong> ${esc(b.account_name)} — <code>${esc(b.account_number)}</code></li>`).join('')
            : '<li>የባንክ አካውንት መረጃ በቅርቡ ይጨመራል።</li>';

        const body = `
          ${renderPublicHeroBanner({ verse: esc(getVerseOfTheDay(lang)) })}
          <div style="max-width:900px;margin:0 auto;">
            <h2>📢 የቤተክርስቲያን ማስታወቂያዎችና ፕሮግራሞች</h2>
            ${annHtml}
            <div class="yaye-cross-divider"><span class="yaye-cross-icon">✝</span></div>
            <div class="yaye-glass-card" style="padding:18px;">
              <h3 style="margin-top:0;">🏦 የአስራትና ልዩ ስጦታ ባንክ አካውንቶች</h3>
              <ul>${bankHtml}</ul>
              <a href="/special-gifts?lang=${lang}" class="yaye-pill yaye-pill-green" style="text-decoration:none;">🎁 ስጦታ ለመላክ እዚህ ይጫኑ</a>
            </div>
            <div style="margin-top:18px;"><a href="/?lang=${lang}">&larr; ${esc(t(lang, 'backHome') || 'Home')}</a></div>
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
                 <div style="font-size:48px;">✅</div>
                 <h2 style="color:#15803d;">Verified Active Member</h2>
                 <p><strong>ስም:</strong> ${esc(member.full_name)}</p>
                 <p><strong>መለያ:</strong> ${esc(member.member_code)}</p>
                 <p><strong>ዘርፍ:</strong> ${esc(member.ministry || '-')}</p>
                 <p><strong>ሁኔታ:</strong> <span class="yaye-pill yaye-pill-green">${esc(member.status)}</span></p>
                 <a href="/member-card/${encodeURIComponent(member.member_code)}">🪪 መታወቂያ ካርድ ክፈት</a>
               </div>`
            : `<div class="card" style="max-width:460px;margin:24px auto;padding:24px;text-align:center;">
                 <div style="font-size:48px;">❌</div>
                 <h2 style="color:#dc2626;">Member Not Found</h2>
                 <p>መለያ ቁጥር <strong>${esc(code)}</strong> አልተገኘም።</p>
                 <a href="/?lang=${lang}">&larr; Home</a>
               </div>`;
        res.send(renderLayout(req, { title: 'Verify Member', body }));
    });
};
