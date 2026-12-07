/**
 * church-22-features.js — Integrated Backend Handlers, Emergency Banner Auto-Injector,
 * Printable QR Transfer Letters, QR Check-In Scan Page, and Standalone Deep Links.
 * All 22 features are embedded directly inside the 10 Portal Dashboards (NO floating clutter button!).
 */
const crypto = require('crypto');
const xss = require('xss');
const { esc, money, getLang, renderLayout } = require('./ui-theme');

module.exports = function mountChurch22Features(app, ctx) {
    const { q, qOne, ready, upload, saveFileToDb, logActivity, requireRole } = ctx;

    // Safe redirect helper: returns user straight back to the exact dashboard they came from
    const safeBack = (req, fallback) => {
        const raw = String(req.query.back || req.body._back || fallback || '/');
        if (!raw.startsWith('/') || raw.startsWith('//')) return fallback;
        const lang = getLang(req);
        const sep = raw.includes('?') ? '&' : '?';
        return `${raw}${sep}saved=1&lang=${lang}`;
    };

    // Active Emergency Alert Banner cache (#24)
    let activeAlertCache = { active: false, level: 'urgent', title: '', message: '' };

    async function refreshAlertCache() {
        try {
            await ready;
            const row = await qOne('SELECT * FROM emergency_alerts WHERE is_active = TRUE ORDER BY id DESC LIMIT 1');
            if (row) {
                activeAlertCache = { active: true, level: row.level || 'urgent', title: row.title || '', message: row.message || '' };
            } else {
                activeAlertCache = { active: false, level: 'urgent', title: '', message: '' };
            }
        } catch (_) {}
    }

    ctx.getActiveAlert = () => activeAlertCache;
    ctx.refreshAlertCache = refreshAlertCache;
    refreshAlertCache();

    // Auto-inject ONLY the active Emergency Alert Banner (#24) at top of pages when turned ON by Chairperson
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

    // ---- #1 SERMONS CRUD ----
    app.post('/sermons/add', requireRole('chairperson', 'secretary', 'elders', 'deacon'), async (req, res) => {
        await ready;
        await q('INSERT INTO sermons (title, preacher, service_date, category, media_url, notes, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7)', [
            xss(req.body.title || ''), xss(req.body.preacher || ''), xss(req.body.service_date || ''),
            xss(req.body.category || 'የእሁድ ስብከት'), xss(req.body.media_url || ''), xss(req.body.notes || ''), req.session.user.full_name
        ]);
        await logActivity(req, 'ADD_SERMON', req.body.title);
        res.redirect(safeBack(req, '/secretary'));
    });

    app.post('/sermons/delete/:id', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        await q('DELETE FROM sermons WHERE id=$1', [req.params.id]);
        res.redirect(safeBack(req, '/secretary'));
    });

    // ---- #2 HYMNS CRUD ----
    app.post('/hymns/add', requireRole('chairperson', 'secretary', 'elders', 'deacon'), async (req, res) => {
        await ready;
        await q('INSERT INTO hymns (hymn_no, title, language, choir_group, lyrics) VALUES ($1,$2,$3,$4,$5)', [
            xss(req.body.hymn_no || ''), xss(req.body.title || ''), xss(req.body.language || 'አማርኛ'), xss(req.body.choir_group || ''), xss(req.body.lyrics || '')
        ]);
        await logActivity(req, 'ADD_HYMN', req.body.title);
        res.redirect(safeBack(req, '/secretary'));
    });

    app.post('/hymns/delete/:id', requireRole('chairperson', 'secretary', 'deacon'), async (req, res) => {
        await q('DELETE FROM hymns WHERE id=$1', [req.params.id]);
        res.redirect(safeBack(req, '/secretary'));
    });

    // ---- #4 TESTIMONIES CRUD ----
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
        await logActivity(req, 'APPROVE_TESTIMONY', `#${req.params.id}`);
        res.redirect(safeBack(req, '/elders'));
    });

    app.post('/testimonies/delete/:id', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        await q('DELETE FROM testimonies WHERE id=$1', [req.params.id]);
        res.redirect(safeBack(req, '/elders'));
    });

    // ---- #5 FASTING GUIDE UPDATE ----
    app.post('/fasting-guide/save', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        await q('UPDATE fasting_guides SET theme=$1, verse=$2, prayer_points=$3 WHERE day_name=$4', [
            xss(req.body.theme || ''), xss(req.body.verse || ''), xss(req.body.prayer_points || ''), xss(req.body.day_name || '')
        ]);
        await logActivity(req, 'UPDATE_FASTING_GUIDE', req.body.day_name);
        res.redirect(safeBack(req, '/elders'));
    });

    // ---- #6 FAMILIES CRUD ----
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

    // ---- #7 CELL GROUPS & REPORTS CRUD ----
    app.post('/cell-groups/add', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        await q('INSERT INTO cell_groups (group_name, leader_name, leader_phone, meeting_day, location) VALUES ($1,$2,$3,$4,$5)', [
            xss(req.body.group_name || ''), xss(req.body.leader_name || ''), xss(req.body.leader_phone || ''), xss(req.body.meeting_day || ''), xss(req.body.location || '')
        ]);
        await logActivity(req, 'ADD_CELL_GROUP', req.body.group_name);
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

    // ---- #8 SUNDAY SCHOOL CRUD ----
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

    // ---- #9 BAPTISM & DISCIPLESHIP CLASS CRUD ----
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
        await logActivity(req, 'UPDATE_BAPTISM_CLASS', `Student #${req.params.id} -> ${req.body.status}`);
        res.redirect(safeBack(req, '/elders'));
    });

    app.post('/baptism-class/delete/:id', requireRole('chairperson', 'elders'), async (req, res) => {
        await q('DELETE FROM baptism_classes WHERE id=$1', [req.params.id]);
        res.redirect(safeBack(req, '/elders'));
    });

    // ---- #10 VOLUNTEERS CRUD ----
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

    // ---- #14 CALENDAR CRUD ----
    app.post('/calendar/add', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        await q('INSERT INTO church_calendar (event_date, ethiopian_date, title, category, details) VALUES ($1,$2,$3,$4,$5)', [
            xss(req.body.event_date || ''), xss(req.body.ethiopian_date || ''), xss(req.body.title || ''), xss(req.body.category || ''), xss(req.body.details || '')
        ]);
        await logActivity(req, 'ADD_CALENDAR_EVENT', req.body.title);
        res.redirect(safeBack(req, '/secretary'));
    });

    app.post('/calendar/delete/:id', requireRole('chairperson', 'secretary'), async (req, res) => {
        await q('DELETE FROM church_calendar WHERE id=$1', [req.params.id]);
        res.redirect(safeBack(req, '/secretary'));
    });

    // ---- #15 PHOTO GALLERY CRUD ----
    app.post('/gallery/upload', requireRole('chairperson', 'secretary', 'elders', 'deacon'), upload.single('photo'), async (req, res) => {
        const fname = await saveFileToDb(req.file);
        if (fname) {
            await q('INSERT INTO gallery_photos (album, caption, photo_file, uploaded_by) VALUES ($1,$2,$3,$4)', [
                xss(req.body.album || 'General'), xss(req.body.caption || 'Church Photo'), fname, req.session.user.full_name
            ]);
            await logActivity(req, 'UPLOAD_GALLERY_PHOTO', req.body.caption);
        }
        res.redirect(safeBack(req, '/secretary'));
    });

    app.post('/gallery/delete/:id', requireRole('chairperson', 'secretary'), async (req, res) => {
        await q('DELETE FROM gallery_photos WHERE id=$1', [req.params.id]);
        res.redirect(safeBack(req, '/secretary'));
    });

    // ---- #16 FUNDRAISING CAMPAIGNS CRUD ----
    app.post('/fundraising/add', requireRole('chairperson', 'treasurer'), async (req, res) => {
        await q('INSERT INTO fundraising_campaigns (title, target_amount, raised_amount) VALUES ($1,$2,$3)', [
            xss(req.body.title || ''), parseFloat(req.body.target_amount) || 10000, parseFloat(req.body.raised_amount) || 0
        ]);
        await logActivity(req, 'ADD_FUNDRAISING', req.body.title);
        res.redirect(safeBack(req, '/treasurer'));
    });

    app.post('/fundraising/update/:id', requireRole('chairperson', 'treasurer'), async (req, res) => {
        await q('UPDATE fundraising_campaigns SET raised_amount=$1 WHERE id=$2', [parseFloat(req.body.raised_amount) || 0, req.params.id]);
        res.redirect(safeBack(req, '/treasurer'));
    });

    app.post('/fundraising/delete/:id', requireRole('chairperson', 'treasurer'), async (req, res) => {
        await q('DELETE FROM fundraising_campaigns WHERE id=$1', [req.params.id]);
        res.redirect(safeBack(req, '/treasurer'));
    });

    // ---- #17 PLEDGES CRUD ----
    app.post('/pledges/add', async (req, res) => {
        await ready;
        await q('INSERT INTO member_pledges (member_name, phone, campaign, pledged_amount) VALUES ($1,$2,$3,$4)', [
            xss(req.body.member_name || ''), xss(req.body.phone || ''), xss(req.body.campaign || ''), parseFloat(req.body.pledged_amount) || 0
        ]);
        res.redirect(safeBack(req, '/special-gifts'));
    });

    app.post('/pledges/pay/:id', requireRole('chairperson', 'treasurer'), async (req, res) => {
        const add = parseFloat(req.body.add_paid) || 0;
        if (add > 0) {
            await q('UPDATE member_pledges SET paid_amount = paid_amount + $1 WHERE id=$2', [add, req.params.id]);
            await logActivity(req, 'PLEDGE_PAYMENT', `Pledge #${req.params.id} +${add} ETB`);
        }
        res.redirect(safeBack(req, '/treasurer'));
    });

    // ---- #18 CHARITY / BENEVOLENCE CRUD ----
    app.post('/charity/add', requireRole('chairperson', 'treasurer', 'deacon', 'elders'), async (req, res) => {
        await q('INSERT INTO charity_aid (recipient_name, category, amount, items_given, approved_by) VALUES ($1,$2,$3,$4,$5)', [
            xss(req.body.recipient_name || ''), xss(req.body.category || ''), parseFloat(req.body.amount) || 0, xss(req.body.items_given || ''), req.session.user.full_name
        ]);
        await logActivity(req, 'CHARITY_AID', `${req.body.category}: ${req.body.amount} ETB`);
        res.redirect(safeBack(req, '/deacon'));
    });

    // ---- #20 EXPENSE APPROVAL WORKFLOW ----
    app.post('/expense-requests/create', requireRole('chairperson', 'secretary', 'treasurer', 'auditor', 'deacon', 'elders'), async (req, res) => {
        await q('INSERT INTO expense_requests (requester_name, department, purpose, amount) VALUES ($1,$2,$3,$4)', [
            req.session.user.full_name, xss(req.body.department || ''), xss(req.body.purpose || ''), parseFloat(req.body.amount) || 0
        ]);
        await logActivity(req, 'REQUEST_EXPENSE', `${req.body.department}: ${req.body.amount} ETB`);
        res.redirect(safeBack(req, '/treasurer'));
    });

    app.post('/expense-requests/decide/:id', requireRole('chairperson', 'treasurer'), async (req, res) => {
        const act = req.query.act === 'approve' ? 'Approved' : 'Rejected';
        const row = await qOne('SELECT * FROM expense_requests WHERE id=$1', [req.params.id]);
        if (row && row.status === 'Pending') {
            await q('UPDATE expense_requests SET status=$1, reviewed_by=$2 WHERE id=$3', [act, req.session.user.full_name, row.id]);
            if (act === 'Approved') {
                await q("INSERT INTO finance_records (tx_type, category, amount, payer_or_payee, reference_no, recorded_by) VALUES ('Expense',$1,$2,$3,$4,$5)", [
                    row.department, row.amount, row.requester_name, `EXP-REQ-${row.id}`, req.session.user.full_name
                ]);
            }
            await logActivity(req, 'EXPENSE_' + act.toUpperCase(), `${row.department}: ${row.amount} ETB`);
        }
        res.redirect(safeBack(req, '/chairperson'));
    });

    // ---- #21 TRANSFER & RECOMMENDATION LETTERS ----
    app.post('/transfer-letter/request', async (req, res) => {
        await ready;
        const code = 'YAYE-LTR-' + crypto.randomInt(1000, 9999);
        await q('INSERT INTO transfer_letters (letter_code, member_name, member_code, destination_church, letter_type, status) VALUES ($1,$2,$3,$4,$5,$6)', [
            code, xss(req.body.member_name || ''), xss(req.body.member_code || ''), xss(req.body.destination_church || ''), xss(req.body.letter_type || 'የመዘዋወሪያ ደብዳቤ'), 'Pending'
        ]);
        res.redirect(safeBack(req, '/membership-form'));
    });

    app.get('/transfer-letter/print/:id', requireRole('chairperson', 'secretary'), async (req, res) => {
        const l = await qOne('SELECT * FROM transfer_letters WHERE id=$1', [req.params.id]);
        if (!l) return res.status(404).send('Letter not found');
        await q("UPDATE transfer_letters SET status='Issued', issued_by=$1 WHERE id=$2", [req.session.user.full_name, l.id]);
        const qrText = `Yaye Local Church | ${l.letter_code} | ${l.member_name} | ${l.letter_type}`;
        res.send(`<!DOCTYPE html>
<html lang="am"><head><meta charset="UTF-8" /><title>${l.letter_code}</title>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Ethiopic:wght@400;700;800&display=swap" rel="stylesheet">
<style>body{font-family:'Noto Sans Ethiopic',sans-serif;padding:24px;background:#f1f5f9;} .doc{max-width:740px;margin:0 auto;background:#fff;padding:36px;border:2px solid #1e3a8a;border-radius:10px;} @media print{.no-print{display:none!important;} body{background:#fff;padding:0;}}</style>
</head><body>
  <div class="doc">
    <div style="text-align:center;border-bottom:3px double #d4af37;padding-bottom:14px;">
      <img src="/logo.png" style="width:64px;height:64px;border-radius:50%;" onerror="this.style.display='none'" />
      <h2 style="margin:6px 0 2px;">የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን — ያዬ አጥቢያ</h2>
      <div style="color:#b45309;font-weight:700;">ETHIOPIA MISGANA EVANGELICAL CHURCH — YAYE LOCAL CHURCH</div>
    </div>
    <div style="display:flex;justify-content:space-between;margin:18px 0;font-size:0.9rem;">
      <div>ቁጥር: <strong>${esc(l.letter_code)}</strong></div>
      <div>ቀን: <strong>${new Date().toISOString().slice(0, 10)}</strong></div>
    </div>
    <p><strong>ለ:</strong> ${esc(l.destination_church)}</p>
    <h3 style="text-align:center;text-decoration:underline;color:#1e3a8a;">ጉዳዩ፦ ${esc(l.letter_type)}</h3>
    <p style="line-height:1.85;font-size:1.02rem;">
      ወንድማችን / እህታችን <strong>${esc(l.member_name)}</strong> ${l.member_code ? `(መለያ ቁጥር: ${esc(l.member_code)})` : ''} በያዬ አጥቢያ ቤተክርስቲያን በመልካም ክርስቲያናዊ ምስክርነትና ህብረት ሲመላለሱ የቆዩ ንቁ አባላችን መሆናቸውን እያረጋገጥን፣ በጌታ ፍቅር እንድትቀበሏቸውና በመንፈሳዊ ህብረት እንድታግዟቸው በትህትና እንጠይቃለን።
    </p>
    <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:40px;">
      <img src="/qr.png?d=${encodeURIComponent(qrText)}" style="width:92px;height:92px;border:1px solid #cbd5e1;padding:3px;" />
      <div style="text-align:center;">_______________________<br/><strong>የአጥቢያው ጸሐፊ / ሊቀመንበር</strong><br/><small>[የቤተክርስቲያኑ ማህተም]</small></div>
    </div>
  </div>
  <div class="no-print" style="text-align:center;margin-top:16px;">
    <button onclick="window.print()" style="background:#15803d;color:#fff;border:none;padding:10px 22px;border-radius:999px;font-weight:700;cursor:pointer;">🖨️ ደብዳቤውን አትም (Print / PDF)</button>
    <div style="margin-top:10px;"><a href="/secretary">&larr; ወደ ጸሐፊ ዳሽቦርድ ተመለስ</a></div>
  </div>
</body></html>`);
    });

    // ---- #22 CHOIR & STAFF QR CHECK-IN ----
    app.post('/qr-checkin/create', requireRole('chairperson', 'secretary', 'deacon', 'elders'), async (req, res) => {
        const scode = 'CHK-' + crypto.randomInt(1000, 9999);
        await q('INSERT INTO checkin_sessions (session_code, title, group_name, created_by) VALUES ($1,$2,$3,$4)', [
            scode, xss(req.body.title || ''), xss(req.body.group_name || ''), req.session.user.full_name
        ]);
        await logActivity(req, 'CREATE_QR_CHECKIN', req.body.title);
        res.redirect(safeBack(req, '/deacon'));
    });

    app.get('/qr-checkin/scan/:code', async (req, res) => {
        const lang = getLang(req);
        await ready;
        const code = String(req.params.code || '');
        const sess = await qOne('SELECT * FROM checkin_sessions WHERE session_code=$1', [code]);
        const body = `
          <div class="card" style="max-width:480px;margin:20px auto;padding:24px;">
            <h2 style="margin-top:0;">📲 ፈጣን የተገኝነት ማረጋገጫ (QR Check-In)</h2>
            <p style="font-weight:700;color:#1e3a8a;">${esc(sess ? sess.title : code)} (${esc(sess ? sess.group_name : 'አገልጋዮች')})</p>
            <form method="POST" action="/qr-checkin/scan/${encodeURIComponent(code)}?lang=${lang}">
              <input name="attendee_name" placeholder="ሙሉ ስምዎ *" required />
              <input name="phone" placeholder="ስልክ ቁጥር" />
              <input name="role_tag" placeholder="የአገልግሎት ክፍል (ለምሳሌ መዘምራን / ዲያቆን)" />
              <button type="submit" class="btn-success" style="width:100%;">✅ ተገኝቻለሁ (Check In)</button>
            </form>
            <div style="margin-top:14px;"><a href="/?lang=${lang}">&larr; ወደ ዋናው ገጽ</a></div>
          </div>`;
        res.send(renderLayout(req, { title: 'QR Check-In', body }));
    });

    app.post('/qr-checkin/scan/:code', async (req, res) => {
        const lang = getLang(req);
        await q('INSERT INTO checkin_logs (session_code, attendee_name, phone, role_tag) VALUES ($1,$2,$3,$4)', [
            xss(req.params.code || ''), xss(req.body.attendee_name || ''), xss(req.body.phone || ''), xss(req.body.role_tag || '')
        ]);
        res.redirect(`/qr-checkin/scan/${encodeURIComponent(req.params.code)}?saved=1&lang=${lang}`);
    });

    // ---- #23 LIVE CHURCH POLLS CRUD ----
    app.post('/polls/create', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        await q('INSERT INTO church_polls (question, opt1, opt2, opt3) VALUES ($1,$2,$3,$4)', [
            xss(req.body.question || ''), xss(req.body.opt1 || ''), xss(req.body.opt2 || ''), xss(req.body.opt3 || '')
        ]);
        await logActivity(req, 'CREATE_POLL', req.body.question);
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

    // ---- #24 EMERGENCY ALERT BANNER CRUD ----
    app.post('/emergency-alert/set', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        await q('UPDATE emergency_alerts SET is_active = FALSE');
        await q('INSERT INTO emergency_alerts (level, title, message, is_active, created_by) VALUES ($1,$2,$3,TRUE,$4)', [
            xss(req.body.level || 'urgent'), xss(req.body.title || ''), xss(req.body.message || ''), req.session.user.full_name
        ]);
        await refreshAlertCache();
        await logActivity(req, 'ALERT_ON', req.body.title);
        res.redirect(safeBack(req, '/chairperson'));
    });

    app.post('/emergency-alert/clear', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        await q('UPDATE emergency_alerts SET is_active = FALSE');
        await refreshAlertCache();
        await logActivity(req, 'ALERT_OFF', 'Turned off emergency banner');
        res.redirect(safeBack(req, '/chairperson'));
    });
};
