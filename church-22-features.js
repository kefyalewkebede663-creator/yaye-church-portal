/**
 * church-22-features.js — Integrated Backend Handlers for the 22 Ministry Features
 * Includes Automatic Ethiopian Date & Time stamping on approved expenses + 3-Language Transfer Letters & QR Check-In.
 */
const crypto = require('crypto');
const xss = require('xss');
const { esc, money, renderLayout } = require('./ui-theme');
const { getActiveLang, L, getEthiopianNow, renderLangSwitcherBar } = require('./trilingual-ethiopian');

module.exports = function mountChurch22Features(app, ctx) {
    const { q, qOne, ready, upload, saveFileToDb, logActivity, requireRole } = ctx;

    const safeBack = (req, fallback) => {
        const raw = String(req.query.back || req.body._back || fallback || '/');
        if (!raw.startsWith('/') || raw.startsWith('//')) return fallback;
        const lang = getActiveLang(req);
        const sep = raw.includes('?') ? '&' : '?';
        return `${raw}${sep}saved=1&lang=${lang}`;
    };

    let activeAlertCache = { active: false, level: 'urgent', title: '', message: '' };

    async function refreshAlertCache() {
        try {
            await ready;
            const row = await qOne('SELECT * FROM emergency_alerts WHERE is_active = TRUE ORDER BY id DESC LIMIT 1');
            if (row) activeAlertCache = { active: true, level: row.level || 'urgent', title: row.title || '', message: row.message || '' };
            else activeAlertCache = { active: false, level: 'urgent', title: '', message: '' };
        } catch (_) {}
    }

    ctx.getActiveAlert = () => activeAlertCache;
    ctx.refreshAlertCache = refreshAlertCache;
    refreshAlertCache();

    app.use((req, res, next) => {
        const origSend = res.send.bind(res);
        res.send = function (body) {
            if (activeAlertCache.active && typeof body === 'string' && body.includes('<body')) {
                const bg = activeAlertCache.level === 'info' ? '#1e3a8a' : '#b91c1c';
                const banner = `
                  <div class="no-print" style="background:${bg};color:#fff;padding:10px 16px;text-align:center;font-weight:700;border-bottom:2px solid #fef08a;font-size:0.9rem;position:relative;z-index:9998;">
                    🚨 <strong>${esc(activeAlertCache.title)}:</strong> ${esc(activeAlertCache.message)}
                  </div>`;
                body = body.replace(/(<body[^>]*>)/i, `$1${banner}`);
            }
            return origSend(body);
        };
        next();
    });

    // #1 SERMONS
    app.post('/sermons/add', requireRole('chairperson', 'secretary', 'elders', 'deacon'), async (req, res) => {
        await ready;
        await q('INSERT INTO sermons (title, preacher, service_date, category, media_url, notes, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7)', [
            xss(req.body.title || ''), xss(req.body.preacher || ''), xss(req.body.service_date || ''),
            xss(req.body.category || 'Sunday Sermon'), xss(req.body.media_url || ''), xss(req.body.notes || ''), req.session.user.full_name
        ]);
        res.redirect(safeBack(req, '/secretary'));
    });
    app.post('/sermons/delete/:id', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        await q('DELETE FROM sermons WHERE id=$1', [req.params.id]);
        res.redirect(safeBack(req, '/secretary'));
    });

    // #2 HYMNS
    app.post('/hymns/add', requireRole('chairperson', 'secretary', 'elders', 'deacon'), async (req, res) => {
        await ready;
        await q('INSERT INTO hymns (hymn_no, title, language, choir_group, lyrics) VALUES ($1,$2,$3,$4,$5)', [
            xss(req.body.hymn_no || ''), xss(req.body.title || ''), xss(req.body.language || 'አማርኛ'), xss(req.body.choir_group || ''), xss(req.body.lyrics || '')
        ]);
        res.redirect(safeBack(req, '/secretary'));
    });
    app.post('/hymns/delete/:id', requireRole('chairperson', 'secretary', 'deacon'), async (req, res) => {
        await q('DELETE FROM hymns WHERE id=$1', [req.params.id]);
        res.redirect(safeBack(req, '/secretary'));
    });

    // #4 TESTIMONIES
    app.post('/testimonies/submit', async (req, res) => {
        await ready;
        const staff = Boolean(req.session && req.session.user);
        await q('INSERT INTO testimonies (author_name, title, story, is_approved) VALUES ($1,$2,$3,$4)', [
            xss(req.body.author_name || 'Member'), xss(req.body.title || ''), xss(req.body.story || ''), staff
        ]);
        res.redirect(safeBack(req, '/suggestions'));
    });
    app.post('/testimonies/praise/:id', async (req, res) => {
        await q('UPDATE testimonies SET praise_count = COALESCE(praise_count,1) + 1 WHERE id=$1', [req.params.id]);
        res.redirect(safeBack(req, '/suggestions'));
    });
    app.post('/testimonies/approve/:id', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        await q('UPDATE testimonies SET is_approved = TRUE WHERE id=$1', [req.params.id]);
        res.redirect(safeBack(req, '/elders'));
    });
    app.post('/testimonies/delete/:id', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        await q('DELETE FROM testimonies WHERE id=$1', [req.params.id]);
        res.redirect(safeBack(req, '/elders'));
    });

    // #5 FASTING GUIDE
    app.post('/fasting-guide/save', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        await q('UPDATE fasting_guides SET theme=$1, verse=$2, prayer_points=$3 WHERE day_name=$4', [
            xss(req.body.theme || ''), xss(req.body.verse || ''), xss(req.body.prayer_points || ''), xss(req.body.day_name || '')
        ]);
        res.redirect(safeBack(req, '/elders'));
    });

    // #6 FAMILIES
    app.post('/families/add', async (req, res) => {
        await ready;
        const fcode = 'FAM-' + crypto.randomInt(1000, 9999);
        await q('INSERT INTO families (family_code, head_name, spouse_name, children_names, members_count, phone, ketena) VALUES ($1,$2,$3,$4,$5,$6,$7)', [
            fcode, xss(req.body.head_name || ''), xss(req.body.spouse_name || ''), xss(req.body.children_names || ''),
            parseInt(req.body.members_count, 10) || 1, xss(req.body.phone || ''), xss(req.body.ketena || '')
        ]);
        res.redirect(safeBack(req, '/membership-form'));
    });
    app.post('/families/delete/:id', requireRole('chairperson', 'secretary'), async (req, res) => {
        await q('DELETE FROM families WHERE id=$1', [req.params.id]);
        res.redirect(safeBack(req, '/secretary'));
    });

    // #7 CELL GROUPS
    app.post('/cell-groups/add', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        await q('INSERT INTO cell_groups (group_name, leader_name, leader_phone, meeting_day, location) VALUES ($1,$2,$3,$4,$5)', [
            xss(req.body.group_name || ''), xss(req.body.leader_name || ''), xss(req.body.leader_phone || ''), xss(req.body.meeting_day || ''), xss(req.body.location || '')
        ]);
        res.redirect(safeBack(req, '/elders'));
    });
    app.post('/cell-groups/delete/:id', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        await q('DELETE FROM cell_groups WHERE id=$1', [req.params.id]);
        res.redirect(safeBack(req, '/elders'));
    });
    app.post('/cell-groups/report', async (req, res) => {
        await ready;
        await q('INSERT INTO cell_reports (group_name, attendance, offering, summary) VALUES ($1,$2,$3,$4)', [
            xss(req.body.group_name || ''), parseInt(req.body.attendance, 10) || 0, parseFloat(req.body.offering) || 0, xss(req.body.summary || '')
        ]);
        res.redirect(safeBack(req, '/elders-request'));
    });

    // #8 SUNDAY SCHOOL
    app.post('/sunday-school/add', async (req, res) => {
        await ready;
        await q('INSERT INTO sunday_school (child_name, age, age_group, parent_name, parent_phone, teacher_name) VALUES ($1,$2,$3,$4,$5,$6)', [
            xss(req.body.child_name || ''), parseInt(req.body.age, 10) || 6, xss(req.body.age_group || ''),
            xss(req.body.parent_name || ''), xss(req.body.parent_phone || ''), xss(req.body.teacher_name || '')
        ]);
        res.redirect(safeBack(req, '/membership-form'));
    });
    app.post('/sunday-school/delete/:id', requireRole('chairperson', 'secretary'), async (req, res) => {
        await q('DELETE FROM sunday_school WHERE id=$1', [req.params.id]);
        res.redirect(safeBack(req, '/secretary'));
    });

    // #9 BAPTISM CLASS
    app.post('/baptism-class/add', async (req, res) => {
        await ready;
        await q('INSERT INTO baptism_classes (student_name, phone, teacher_name) VALUES ($1,$2,$3)', [
            xss(req.body.student_name || ''), xss(req.body.phone || ''), xss(req.body.teacher_name || '')
        ]);
        res.redirect(safeBack(req, '/elders-request'));
    });
    app.post('/baptism-class/progress/:id', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        await q('UPDATE baptism_classes SET lessons_done=$1, status=$2 WHERE id=$3', [
            parseInt(req.body.lessons_done, 10) || 1, xss(req.body.status || 'In Class'), req.params.id
        ]);
        res.redirect(safeBack(req, '/elders'));
    });
    app.post('/baptism-class/delete/:id', requireRole('chairperson', 'elders'), async (req, res) => {
        await q('DELETE FROM baptism_classes WHERE id=$1', [req.params.id]);
        res.redirect(safeBack(req, '/elders'));
    });

    // #10 VOLUNTEERS
    app.post('/volunteers/apply', async (req, res) => {
        await ready;
        await q('INSERT INTO volunteer_signups (full_name, phone, ministry, availability) VALUES ($1,$2,$3,$4)', [
            xss(req.body.full_name || ''), xss(req.body.phone || ''), xss(req.body.ministry || ''), xss(req.body.availability || '')
        ]);
        res.redirect(safeBack(req, '/membership-form'));
    });
    app.post('/volunteers/approve/:id', requireRole('chairperson', 'secretary', 'deacon', 'elders'), async (req, res) => {
        await q("UPDATE volunteer_signups SET status='Approved' WHERE id=$1", [req.params.id]);
        res.redirect(safeBack(req, '/secretary'));
    });
    app.post('/volunteers/delete/:id', requireRole('chairperson', 'secretary', 'deacon'), async (req, res) => {
        await q('DELETE FROM volunteer_signups WHERE id=$1', [req.params.id]);
        res.redirect(safeBack(req, '/secretary'));
    });

    // #14 CALENDAR
    app.post('/calendar/add', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        await q('INSERT INTO church_calendar (event_date, ethiopian_date, title, category, details) VALUES ($1,$2,$3,$4,$5)', [
            xss(req.body.event_date || ''), xss(req.body.ethiopian_date || ''), xss(req.body.title || ''), xss(req.body.category || ''), xss(req.body.details || '')
        ]);
        res.redirect(safeBack(req, '/secretary'));
    });
    app.post('/calendar/delete/:id', requireRole('chairperson', 'secretary'), async (req, res) => {
        await q('DELETE FROM church_calendar WHERE id=$1', [req.params.id]);
        res.redirect(safeBack(req, '/secretary'));
    });

    // #15 PHOTO GALLERY
    app.post('/gallery/upload', requireRole('chairperson', 'secretary', 'elders', 'deacon'), upload.single('photo'), async (req, res) => {
        const fname = await saveFileToDb(req.file);
        if (fname) {
            await q('INSERT INTO gallery_photos (album, caption, photo_file, uploaded_by) VALUES ($1,$2,$3,$4)', [
                xss(req.body.album || 'General'), xss(req.body.caption || 'Church Photo'), fname, req.session.user.full_name
            ]);
        }
        res.redirect(safeBack(req, '/secretary'));
    });
    app.post('/gallery/delete/:id', requireRole('chairperson', 'secretary'), async (req, res) => {
        await q('DELETE FROM gallery_photos WHERE id=$1', [req.params.id]);
        res.redirect(safeBack(req, '/secretary'));
    });

    // #16 FUNDRAISING
    app.post('/fundraising/add', requireRole('chairperson', 'treasurer'), async (req, res) => {
        await q('INSERT INTO fundraising_campaigns (title, target_amount, raised_amount) VALUES ($1,$2,$3)', [
            xss(req.body.title || ''), parseFloat(req.body.target_amount) || 10000, parseFloat(req.body.raised_amount) || 0
        ]);
        res.redirect(safeBack(req, '/treasurer'));
    });
    app.post('/fundraising/update/:id', requireRole('chairperson', 'treasurer'), async (req, res) => {
        await q('UPDATE fundraising_campaigns SET raised_amount=$1 WHERE id=$2', [parseFloat(req.body.raised_amount) || 0, req.params.id]);
        res.redirect(safeBack(req, '/treasurer'));
    });

    // #17 PLEDGES
    app.post('/pledges/add', async (req, res) => {
        await ready;
        await q('INSERT INTO member_pledges (member_name, phone, campaign, pledged_amount) VALUES ($1,$2,$3,$4)', [
            xss(req.body.member_name || ''), xss(req.body.phone || ''), xss(req.body.campaign || ''), parseFloat(req.body.pledged_amount) || 0
        ]);
        res.redirect(safeBack(req, '/special-gifts'));
    });
    app.post('/pledges/pay/:id', requireRole('chairperson', 'treasurer'), async (req, res) => {
        const add = parseFloat(req.body.add_paid) || 0;
        if (add > 0) await q('UPDATE member_pledges SET paid_amount = paid_amount + $1 WHERE id=$2', [add, req.params.id]);
        res.redirect(safeBack(req, '/treasurer'));
    });

    // #18 CHARITY
    app.post('/charity/add', requireRole('chairperson', 'treasurer', 'deacon', 'elders'), async (req, res) => {
        await q('INSERT INTO charity_aid (recipient_name, category, amount, items_given, approved_by) VALUES ($1,$2,$3,$4,$5)', [
            xss(req.body.recipient_name || ''), xss(req.body.category || ''), parseFloat(req.body.amount) || 0, xss(req.body.items_given || ''), req.session.user.full_name
        ]);
        res.redirect(safeBack(req, '/deacon'));
    });

    // #20 EXPENSE REQUESTS (Auto-stamps Ethiopian Calendar Date & EAT Time into finance_records upon approval!)
    app.post('/expense-requests/create', requireRole('chairperson', 'secretary', 'treasurer', 'auditor', 'deacon', 'elders'), async (req, res) => {
        await q('INSERT INTO expense_requests (requester_name, department, purpose, amount) VALUES ($1,$2,$3,$4)', [
            req.session.user.full_name, xss(req.body.department || ''), xss(req.body.purpose || ''), parseFloat(req.body.amount) || 0
        ]);
        res.redirect(safeBack(req, '/treasurer'));
    });
    app.post('/expense-requests/decide/:id', requireRole('chairperson', 'treasurer'), async (req, res) => {
        const act = req.query.act === 'approve' ? 'Approved' : 'Rejected';
        const row = await qOne('SELECT * FROM expense_requests WHERE id=$1', [req.params.id]);
        if (row && row.status === 'Pending') {
            await q('UPDATE expense_requests SET status=$1, reviewed_by=$2 WHERE id=$3', [act, req.session.user.full_name, row.id]);
            if (act === 'Approved') {
                const eth = getEthiopianNow();
                await q(
                    "INSERT INTO finance_records (tx_type, category, amount, payer_or_payee, reference_no, recorded_by, eth_date, eth_time, recorded_at_eat) VALUES ('Expense',$1,$2,$3,$4,$5,$6,$7,$8)",
                    [row.department, row.amount, row.requester_name, `EXP-REQ-${row.id}`, req.session.user.full_name, eth.ethDateShort, eth.timeAm, eth.fullStampAm]
                );
            }
            await logActivity(req, 'EXPENSE_' + act.toUpperCase(), `${row.department}: ${row.amount} ETB`);
        }
        res.redirect(safeBack(req, '/chairperson'));
    });

    // #21 TRANSFER LETTER (Trilingual + Ethiopian Date)
    app.post('/transfer-letter/request', async (req, res) => {
        await ready;
        const code = 'YAYE-LTR-' + crypto.randomInt(1000, 9999);
        await q('INSERT INTO transfer_letters (letter_code, member_name, member_code, destination_church, letter_type, status) VALUES ($1,$2,$3,$4,$5,$6)', [
            code, xss(req.body.member_name || ''), xss(req.body.member_code || ''), xss(req.body.destination_church || ''), xss(req.body.letter_type || 'Transfer Letter'), 'Pending'
        ]);
        res.redirect(safeBack(req, '/membership-form'));
    });
    app.get('/transfer-letter/print/:id', requireRole('chairperson', 'secretary'), async (req, res) => {
        const lang = getActiveLang(req);
        const l = await qOne('SELECT * FROM transfer_letters WHERE id=$1', [req.params.id]);
        if (!l) return res.status(404).send('Letter not found');
        await q("UPDATE transfer_letters SET status='Issued', issued_by=$1 WHERE id=$2", [req.session.user.full_name, l.id]);
        const eth = getEthiopianNow();
        const dateStr = L(lang, eth.dateAm, eth.dateEn, eth.dateSid);
        const qrText = `Yaye Local Church | ${l.letter_code} | ${l.member_name} | ${eth.ethDateEnShort}`;

        res.send(`<!DOCTYPE html>
<html lang="${lang}"><head><meta charset="UTF-8" /><title>${l.letter_code}</title>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Ethiopic:wght@400;700;800&display=swap" rel="stylesheet">
<style>body{font-family:'Noto Sans Ethiopic',sans-serif;padding:20px;background:#f1f5f9;} .doc{max-width:740px;margin:0 auto;background:#fff;padding:34px;border:2px solid #1e3a8a;border-radius:10px;} @media print{.no-print{display:none!important;} body{background:#fff;padding:0;}}</style>
</head><body>
  <div style="max-width:740px;margin:0 auto;">${renderLangSwitcherBar(req, lang)}</div>
  <div class="doc">
    <div style="text-align:center;border-bottom:3px double #d4af37;padding-bottom:14px;">
      <img src="/logo.png" style="width:62px;height:62px;border-radius:50%;" onerror="this.style.display='none'" />
      <h2 style="margin:6px 0 2px;">${L(lang, 'የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን — ያዬ አጥቢያ', 'Ethiopia Misgana Evangelical Church — Yaye Local Church', 'Itiyophiyu Galatu Wongelawite Beetete Kiristaane — Yaye Axxibiya')}</h2>
    </div>
    <div style="display:flex;justify-content:space-between;margin:16px 0;font-size:0.9rem;flex-wrap:wrap;gap:8px;">
      <div>${L(lang, 'ቁጥር', 'Ref No', 'Kiiro')}: <strong>${esc(l.letter_code)}</strong></div>
      <div>${L(lang, 'ቀን', 'Date', 'Barra')}: <strong>${esc(dateStr)}</strong></div>
    </div>
    <p><strong>${L(lang, 'ለ', 'To', 'Ra')}:</strong> ${esc(l.destination_church)}</p>
    <h3 style="text-align:center;text-decoration:underline;color:#1e3a8a;">${L(lang, 'ጉዳዩ', 'Subject', 'Hajo')}: ${esc(l.letter_type)}</h3>
    <p style="line-height:1.85;font-size:1rem;">${L(lang,
      `ወንድማችን / እህታችን <strong>${esc(l.member_name)}</strong> በያዬ አጥቢያ ቤተክርስቲያን በመልካም ክርስቲያናዊ ምስክርነት ሲመላለሱ የቆዩ ንቁ አባላችን መሆናቸውን እያረጋገጥን፣ በጌታ ፍቅር እንድትቀበሏቸው በትህትና እንጠይቃለን።`,
      `This is to certify that <strong>${esc(l.member_name)}</strong> has been an active member in good Christian standing at Yaye Local Church. We warmly commend them to your fellowship in Christ.`,
      `Rodoonke <strong>${esc(l.member_name)}</strong> Yaye Axxibiya Beetete Kiristaanera dancha Kiristaanimmate naqaashinni hee'rino miilanke ikkinota buuxissanni, Mootichu baxillinni haadhinanni gede huuccineemmo.`
    )}</p>
    <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:36px;">
      <img src="/qr.png?d=${encodeURIComponent(qrText)}" style="width:90px;height:90px;border:1px solid #cbd5e1;padding:3px;" />
      <div style="text-align:center;">_______________________<br/><strong>${L(lang, 'የአጥቢያው ጸሐፊ / ሊቀመንበር', 'Secretary / Chairperson', 'Borreessaanchu / Umo')}</strong></div>
    </div>
  </div>
  <div class="no-print" style="text-align:center;margin-top:14px;">
    <button onclick="window.print()" style="background:#15803d;color:#fff;border:none;padding:10px 22px;border-radius:999px;font-weight:700;cursor:pointer;">🖨️ ${L(lang, 'አትም (Print / PDF)', 'Print / PDF', 'Attami (Print / PDF)')}</button>
    <div style="margin-top:8px;"><a href="/secretary?lang=${lang}">&larr; ${L(lang, 'ወደ ጸሐፊ ዳሽቦርድ', 'Back to Secretary', 'Borreessaanchu Daashiboorde')}</a></div>
  </div>
</body></html>`);
    });

    // #22 QR CHECK-IN (Trilingual)
    app.post('/qr-checkin/create', requireRole('chairperson', 'secretary', 'deacon', 'elders'), async (req, res) => {
        const scode = 'CHK-' + crypto.randomInt(1000, 9999);
        await q('INSERT INTO checkin_sessions (session_code, title, group_name, created_by) VALUES ($1,$2,$3,$4)', [
            scode, xss(req.body.title || ''), xss(req.body.group_name || ''), req.session.user.full_name
        ]);
        res.redirect(safeBack(req, '/deacon'));
    });
    app.get('/qr-checkin/scan/:code', async (req, res) => {
        const lang = getActiveLang(req);
        await ready;
        const code = String(req.params.code || '');
        const sess = await qOne('SELECT * FROM checkin_sessions WHERE session_code=$1', [code]);
        const body = `
          ${renderLangSwitcherBar(req, lang)}
          <div class="card" style="max-width:480px;margin:20px auto;padding:24px;">
            <h2 style="margin-top:0;">📲 ${L(lang, 'ፈጣን የተገኝነት ማረጋገጫ (QR Check-In)', 'Quick Attendance QR Check-In', 'Rakkino QR Afama Borreessa')}</h2>
            <p style="font-weight:700;color:#1e3a8a;">${esc(sess ? sess.title : code)}</p>
            <form method="POST" action="/qr-checkin/scan/${encodeURIComponent(code)}?lang=${lang}">
              <input name="attendee_name" placeholder="${L(lang, 'ሙሉ ስምዎ *', 'Full Name *', 'Wo\'ma Su\'ma *')}" required />
              <input name="phone" placeholder="${L(lang, 'ስልክ ቁጥር', 'Phone Number', 'Bilbila Kiiro')}" />
              <input name="role_tag" placeholder="${L(lang, 'የአገልግሎት ክፍል', 'Ministry / Role', 'Soqqanshote Kifle')}" />
              <button type="submit" class="btn-success" style="width:100%;">✅ ${L(lang, 'ተገኝቻለሁ (Check In)', 'Check In Now', 'Afoommo (Check In)')}</button>
            </form>
            <div style="margin-top:14px;"><a href="/?lang=${lang}">&larr; ${L(lang, 'ዋና ገጽ', 'Home', 'Umi Qoola')}</a></div>
          </div>`;
        res.send(renderLayout(req, { title: 'QR Check-In', body }));
    });
    app.post('/qr-checkin/scan/:code', async (req, res) => {
        const lang = getActiveLang(req);
        await q('INSERT INTO checkin_logs (session_code, attendee_name, phone, role_tag) VALUES ($1,$2,$3,$4)', [
            xss(req.params.code || ''), xss(req.body.attendee_name || ''), xss(req.body.phone || ''), xss(req.body.role_tag || '')
        ]);
        res.redirect(`/qr-checkin/scan/${encodeURIComponent(req.params.code)}?saved=1&lang=${lang}`);
    });

    // #23 POLLS
    app.post('/polls/create', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        await q('INSERT INTO church_polls (question, opt1, opt2, opt3) VALUES ($1,$2,$3,$4)', [
            xss(req.body.question || ''), xss(req.body.opt1 || ''), xss(req.body.opt2 || ''), xss(req.body.opt3 || '')
        ]);
        res.redirect(safeBack(req, '/chairperson'));
    });
    app.post('/polls/vote/:id', async (req, res) => {
        const opt = parseInt(req.query.opt, 10);
        if (opt === 1) await q('UPDATE church_polls SET votes1 = votes1 + 1 WHERE id=$1', [req.params.id]);
        if (opt === 2) await q('UPDATE church_polls SET votes2 = votes2 + 1 WHERE id=$1', [req.params.id]);
        if (opt === 3) await q('UPDATE church_polls SET votes3 = votes3 + 1 WHERE id=$1', [req.params.id]);
        res.redirect(safeBack(req, '/suggestions'));
    });
    app.post('/polls/delete/:id', requireRole('chairperson', 'secretary'), async (req, res) => {
        await q('DELETE FROM church_polls WHERE id=$1', [req.params.id]);
        res.redirect(safeBack(req, '/chairperson'));
    });

    // #24 EMERGENCY ALERT
    app.post('/emergency-alert/set', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        await q('UPDATE emergency_alerts SET is_active = FALSE');
        await q('INSERT INTO emergency_alerts (level, title, message, is_active, created_by) VALUES ($1,$2,$3,TRUE,$4)', [
            xss(req.body.level || 'urgent'), xss(req.body.title || ''), xss(req.body.message || ''), req.session.user.full_name
        ]);
        await refreshAlertCache();
        res.redirect(safeBack(req, '/chairperson'));
    });
    app.post('/emergency-alert/clear', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        await q('UPDATE emergency_alerts SET is_active = FALSE');
        await refreshAlertCache();
        res.redirect(safeBack(req, '/chairperson'));
    });
};
