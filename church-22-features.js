/**
 * church-22-features.js — 22 New Ministry, Family, Finance & Analytics Features
 * (All 25 proposed features EXCEPT #11 Event RSVP, #12 Visitor Card, #13 Hall Booking)
 *
 * Included Features:
 *   #1  /sermons          — Sermon & Media Library
 *   #2  /hymns            — Digital Hymn & Choir Lyrics Book (Amharic & Sidaamu Afoo)
 *   #3  /bible-plan       — Daily Bible Reading Tracker (Progress %)
 *   #4  /testimonies      — Testimonies & Praise Wall (Submit + Staff Approval)
 *   #5  /fasting-guide    — Weekly Fasting & Prayer Guide (Mon–Sun)
 *   #6  /families         — Family & Household Grouping
 *   #7  /cell-groups      — Cell Group (Ketena) Hub & Weekly Reports
 *   #8  /sunday-school    — Sunday School & Children Registry
 *   #9  /baptism-class    — Discipleship & Baptism Class Tracker (Lessons 1–8)
 *   #10 /volunteers       — Volunteer & Ministry Sign-Up
 *   #14 /calendar         — Church Events & Holidays Calendar
 *   #15 /gallery          — Church Photo Gallery (DB-backed uploads)
 *   #16 /fundraising      — Fundraising Progress Thermometer (%)
 *   #17 /pledges          — Member Pledge Tracker
 *   #18 /charity          — Benevolence & Charity Fund (Staff Confidential)
 *   #19 /my-giving        — Personal Giving History Lookup
 *   #20 /expense-requests — Expense Approval Workflow (Staff -> Chairperson -> Finance)
 *   #21 /transfer-letter  — Transfer & Recommendation Letter (QR Printable PDF)
 *   #22 /qr-checkin       — Choir & Staff QR Check-In
 *   #23 /polls            — Live Church Polls & Surveys (%)
 *   #24 /emergency-alert  — Emergency Alert Banner (Auto-injected across ALL pages)
 *   #25 /analytics        — Ministry & Demographics Analytics (Chart.js)
 *   Hub: /more-features   — Master Directory of all 22 New Services
 */
const crypto = require('crypto');
const xss = require('xss');
const { esc, money, getLang, renderLayout } = require('./ui-theme');

module.exports = function mountChurch22Features(app, ctx) {
    const { q, qOne, ready, upload, saveFileToDb, logActivity, requireRole } = ctx;

    const isStaff = (req) => Boolean(req.session && req.session.user);
    const hasRole = (req, ...roles) => Boolean(req.session && req.session.user && roles.includes(req.session.user.role));

    // In-memory cache for active Emergency Alert Banner (#24) so it adds zero latency
    let activeAlertCache = { active: false, level: 'urgent', title: '', message: '' };

    async function refreshAlertCache() {
        try {
            const row = await qOne('SELECT * FROM emergency_alerts WHERE is_active = TRUE ORDER BY id DESC LIMIT 1');
            if (row) {
                activeAlertCache = { active: true, level: row.level || 'urgent', title: row.title || '', message: row.message || '' };
            } else {
                activeAlertCache = { active: false, level: 'urgent', title: '', message: '' };
            }
        } catch (_) {}
    }

    // Initialize all 22 feature tables safely
    const featuresReady = (async () => {
        await ready;
        await q(`CREATE TABLE IF NOT EXISTS sermons (id SERIAL PRIMARY KEY, title TEXT NOT NULL, preacher TEXT, service_date TEXT, category TEXT DEFAULT 'Sunday Sermon', media_url TEXT, notes TEXT, created_by TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
        await q(`CREATE TABLE IF NOT EXISTS hymns (id SERIAL PRIMARY KEY, hymn_no TEXT, title TEXT NOT NULL, language TEXT DEFAULT 'አማርኛ', choir_group TEXT, lyrics TEXT NOT NULL, created_at TIMESTAMPTZ DEFAULT NOW());`);
        await q(`CREATE TABLE IF NOT EXISTS testimonies (id SERIAL PRIMARY KEY, author_name TEXT NOT NULL, title TEXT NOT NULL, story TEXT NOT NULL, is_approved BOOLEAN DEFAULT FALSE, praise_count INT DEFAULT 1, created_at TIMESTAMPTZ DEFAULT NOW());`);
        await q(`CREATE TABLE IF NOT EXISTS fasting_guides (id SERIAL PRIMARY KEY, day_name TEXT UNIQUE NOT NULL, day_order INT DEFAULT 1, theme TEXT NOT NULL, verse TEXT, prayer_points TEXT);`);
        await q(`CREATE TABLE IF NOT EXISTS families (id SERIAL PRIMARY KEY, family_code TEXT UNIQUE NOT NULL, head_name TEXT NOT NULL, spouse_name TEXT, children_names TEXT, members_count INT DEFAULT 1, phone TEXT, ketena TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
        await q(`CREATE TABLE IF NOT EXISTS cell_groups (id SERIAL PRIMARY KEY, group_name TEXT NOT NULL, leader_name TEXT, leader_phone TEXT, meeting_day TEXT, location TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
        await q(`CREATE TABLE IF NOT EXISTS cell_reports (id SERIAL PRIMARY KEY, group_id INT, group_name TEXT, report_date DATE DEFAULT CURRENT_DATE, attendance INT DEFAULT 0, offering NUMERIC(10,2) DEFAULT 0, summary TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
        await q(`CREATE TABLE IF NOT EXISTS sunday_school (id SERIAL PRIMARY KEY, child_name TEXT NOT NULL, age INT, age_group TEXT, parent_name TEXT, parent_phone TEXT, teacher_name TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
        await q(`CREATE TABLE IF NOT EXISTS baptism_classes (id SERIAL PRIMARY KEY, student_name TEXT NOT NULL, phone TEXT, teacher_name TEXT, lessons_done INT DEFAULT 1, status TEXT DEFAULT 'In Class', notes TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
        await q(`CREATE TABLE IF NOT EXISTS volunteer_signups (id SERIAL PRIMARY KEY, full_name TEXT NOT NULL, phone TEXT, ministry TEXT NOT NULL, availability TEXT, status TEXT DEFAULT 'Pending', created_at TIMESTAMPTZ DEFAULT NOW());`);
        await q(`CREATE TABLE IF NOT EXISTS church_calendar (id SERIAL PRIMARY KEY, event_date TEXT NOT NULL, ethiopian_date TEXT, title TEXT NOT NULL, category TEXT DEFAULT 'Church Event', details TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
        await q(`CREATE TABLE IF NOT EXISTS gallery_photos (id SERIAL PRIMARY KEY, album TEXT DEFAULT 'General', caption TEXT NOT NULL, photo_file TEXT NOT NULL, uploaded_by TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
        await q(`CREATE TABLE IF NOT EXISTS fundraising_campaigns (id SERIAL PRIMARY KEY, title TEXT NOT NULL, description TEXT, target_amount NUMERIC(12,2) NOT NULL DEFAULT 100000, raised_amount NUMERIC(12,2) NOT NULL DEFAULT 0, status TEXT DEFAULT 'Active', created_at TIMESTAMPTZ DEFAULT NOW());`);
        await q(`CREATE TABLE IF NOT EXISTS member_pledges (id SERIAL PRIMARY KEY, member_name TEXT NOT NULL, phone TEXT, campaign TEXT NOT NULL, pledged_amount NUMERIC(12,2) NOT NULL DEFAULT 0, paid_amount NUMERIC(12,2) NOT NULL DEFAULT 0, created_at TIMESTAMPTZ DEFAULT NOW());`);
        await q(`CREATE TABLE IF NOT EXISTS charity_aid (id SERIAL PRIMARY KEY, recipient_name TEXT NOT NULL, category TEXT, amount NUMERIC(12,2) DEFAULT 0, items_given TEXT, approved_by TEXT, aid_date DATE DEFAULT CURRENT_DATE, notes TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
        await q(`CREATE TABLE IF NOT EXISTS expense_requests (id SERIAL PRIMARY KEY, requester_name TEXT NOT NULL, department TEXT NOT NULL, purpose TEXT NOT NULL, amount NUMERIC(12,2) NOT NULL DEFAULT 0, status TEXT DEFAULT 'Pending', reviewed_by TEXT, review_note TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
        await q(`CREATE TABLE IF NOT EXISTS transfer_letters (id SERIAL PRIMARY KEY, letter_code TEXT UNIQUE NOT NULL, member_name TEXT NOT NULL, member_code TEXT, destination_church TEXT NOT NULL, letter_type TEXT DEFAULT 'Transfer Letter', status TEXT DEFAULT 'Pending', issued_by TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
        await q(`CREATE TABLE IF NOT EXISTS checkin_sessions (id SERIAL PRIMARY KEY, session_code TEXT UNIQUE NOT NULL, title TEXT NOT NULL, group_name TEXT, session_date DATE DEFAULT CURRENT_DATE, created_by TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
        await q(`CREATE TABLE IF NOT EXISTS checkin_logs (id SERIAL PRIMARY KEY, session_code TEXT NOT NULL, attendee_name TEXT NOT NULL, phone TEXT, role_tag TEXT, checked_at TIMESTAMPTZ DEFAULT NOW());`);
        await q(`CREATE TABLE IF NOT EXISTS church_polls (id SERIAL PRIMARY KEY, question TEXT NOT NULL, opt1 TEXT NOT NULL, opt2 TEXT NOT NULL, opt3 TEXT, votes1 INT DEFAULT 0, votes2 INT DEFAULT 0, votes3 INT DEFAULT 0, is_open BOOLEAN DEFAULT TRUE, created_at TIMESTAMPTZ DEFAULT NOW());`);
        await q(`CREATE TABLE IF NOT EXISTS emergency_alerts (id SERIAL PRIMARY KEY, level TEXT DEFAULT 'urgent', title TEXT NOT NULL, message TEXT NOT NULL, is_active BOOLEAN DEFAULT TRUE, created_by TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);

        // Seed 7-day fasting guide if empty
        const fgCount = await qOne('SELECT COUNT(*)::int AS c FROM fasting_guides');
        if (!fgCount || fgCount.c === 0) {
            const days = [
                [1, 'ሰኞ (Monday)', 'ምስጋናና የንስሐ ጸሎት', 'መዝሙር 51:10', 'ለግል ሕይወት መታደስና ለቤተክርስቲያን ቅድስና'],
                [2, 'ማክሰኞ (Tuesday)', 'ለቤተሰብና ለትዳር ሰላም', 'ኢያሱ 24:15', 'ለአጥቢያው ቤተሰቦች፣ ወላጆችና ልጆች ጥበቃ'],
                [3, 'ረቡዕ (Wednesday)', 'ለአገልጋዮችና ለአመራር', '1ኛ ጢሞቴዎስ 2:1-2', 'ለሽማግሌዎች፣ ዲያቆናት፣ መዘምራንና አስተማሪዎች'],
                [4, 'ሐሙስ (Thursday)', 'ለወንጌል ስርጭትና ሚሲዮን', 'ማቴዎስ 28:19', 'በያዬና በአካባቢው ለጠፉ ነፍሳት መዳን'],
                [5, 'ዓርብ (Friday)', 'ለታመሙና ለተቸገሩ', 'ያዕቆብ 5:15', 'ለፈውስ፣ ለመጽናናትና ለእግዚአብሔር ምሕረት'],
                [6, 'ቅዳሜ (Saturday)', 'ለወጣቶችና ለትውልድ', 'መዝሙር 119:9', 'ለወጣቶች ራዕይ፣ ትምህርትና መንፈሳዊ ዕድገት'],
                [7, 'እሁድ (Sunday)', 'ለአምልኮና ለቃሉ ኃይል', 'መዝሙር 122:1', 'የእግዚአብሔር ህልውና በጉባኤው እንዲገለጥ']
            ];
            for (const [ord, dname, theme, verse, pts] of days) {
                await q('INSERT INTO fasting_guides (day_order, day_name, theme, verse, prayer_points) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (day_name) DO NOTHING', [ord, dname, theme, verse, pts]);
            }
        }

        // Seed sample hymn if empty
        const hCount = await qOne('SELECT COUNT(*)::int AS c FROM hymns');
        if (!hCount || hCount.c === 0) {
            await q("INSERT INTO hymns (hymn_no, title, language, choir_group, lyrics) VALUES ('001', 'እግዚአብሔር ታማኝ ነው', 'አማርኛ', 'ዋና መዘምራን', 'እግዚአብሔር ታማኝ ነው በሁሉ ዘመን\nምሕረቱም አያልቅም ለዘላለም\nስሙን እንባርካለን በያዬ አጥቢያ\nክብርና ምስጋና ይሁን ለጌታ!')");
        }

        await refreshAlertCache();
    })().catch((err) => console.error('[22-Features Init Error]', err));

    // Shared clean styling + Feature #24 Emergency Alert Banner & Quick 22-Apps Launcher auto-injection
    const fStyles = `
      <style>
        .f22-card { background:rgba(255,255,255,0.96); color:#0f172a; border:1px solid rgba(212,175,55,0.42); border-radius:18px; padding:18px; margin-bottom:16px; box-shadow:0 10px 24px rgba(0,0,0,0.14); }
        html.yaye-dark .f22-card { background:rgba(15,23,42,0.94); color:#f8fafc; }
        .f22-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:14px; }
        .f22-row { display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:8px; align-items:end; }
        .f22-in { width:100%; padding:9px 11px; border-radius:9px; border:1px solid #cbd5e1; font-size:0.9rem; margin-bottom:8px; box-sizing:border-box; }
        .f22-btn { display:inline-flex; align-items:center; gap:5px; padding:8px 14px; border-radius:10px; border:none; font-weight:700; font-size:0.84rem; cursor:pointer; color:#fff; text-decoration:none; }
        .f22-blue { background:linear-gradient(135deg,#1e3a8a,#2563eb); }
        .f22-green { background:linear-gradient(135deg,#15803d,#16a34a); }
        .f22-gold { background:linear-gradient(135deg,#b45309,#d97706); }
        .f22-red { background:linear-gradient(135deg,#991b1b,#dc2626); }
        .f22-purple { background:linear-gradient(135deg,#581c87,#7c3aed); }
        .f22-bar { background:#e2e8f0; border-radius:999px; height:14px; overflow:hidden; margin:8px 0; }
        .f22-fill { height:100%; background:linear-gradient(90deg,#15803d,#22c55e,#d4af37); border-radius:999px; transition:width 0.4s ease; }
        .f22-hub-tile { display:flex; flex-direction:column; justify-content:space-between; padding:16px; border-radius:16px; color:#fff !important; text-decoration:none !important; box-shadow:0 10px 22px rgba(0,0,0,0.18); transition:transform 0.2s ease; }
        .f22-hub-tile:hover { transform:translateY(-4px); }
        .f22-tbl-wrap { width:100%; overflow-x:auto; }
        .f22-tbl { width:100%; border-collapse:collapse; font-size:0.86rem; margin-top:10px; }
        .f22-tbl th, .f22-tbl td { padding:9px 10px; border-bottom:1px solid rgba(148,163,184,0.28); text-align:left; }
        .f22-tbl th { background:rgba(30,58,138,0.1); font-weight:800; }
      </style>
    `;

    const backBar = (title, lang) => `
      ${fStyles}
      <div class="no-print" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:14px;background:rgba(11,25,44,0.88);padding:10px 14px;border-radius:14px;border:1px solid rgba(212,175,55,0.45);color:#fff;">
        <strong style="font-size:1rem;">${title}</strong>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <a href="/more-features?lang=${lang}" class="f22-btn f22-gold" style="padding:5px 11px;font-size:0.78rem;">✨ 22 አገልግሎቶች</a>
          <a href="/?lang=${lang}" class="f22-btn f22-blue" style="padding:5px 11px;font-size:0.78rem;">🏠 ዋና ገጽ</a>
        </div>
      </div>
    `;

    // Auto-inject Emergency Alert Banner (#24) & Floating 22-Features Launcher Pill on every HTML page
    app.use((req, res, next) => {
        const origSend = res.send.bind(res);
        res.send = function (body) {
            if (typeof body === 'string' && body.includes('<body')) {
                let injectTop = '';
                if (activeAlertCache.active) {
                    const bg = activeAlertCache.level === 'info' ? '#1e3a8a' : '#b91c1c';
                    injectTop += `
                      <div class="no-print" style="background:${bg};color:#fff;padding:10px 16px;text-align:center;font-weight:700;border-bottom:2px solid #fef08a;font-size:0.9rem;position:relative;z-index:9998;">
                        🚨 <strong>${esc(activeAlertCache.title)}:</strong> ${esc(activeAlertCache.message)}
                      </div>`;
                }
                const launcher = `
                  <a href="/more-features" class="no-print" style="position:fixed;left:12px;bottom:76px;z-index:9989;background:linear-gradient(135deg,#b45309,#d97706);color:#fff;text-decoration:none;padding:9px 14px;border-radius:999px;font-weight:800;font-size:0.8rem;box-shadow:0 8px 20px rgba(0,0,0,0.35);border:1px solid #fef08a;">
                    ✨ 22 አገልግሎቶች
                  </a>`;
                if (injectTop) body = body.replace(/(<body[^>]*>)/i, `$1${injectTop}`);
                if (!req.path.startsWith('/more-features') && body.includes('</body>')) {
                    body = body.replace('</body>', `${launcher}</body>`);
                }
            }
            return origSend(body);
        };
        next();
    });

    // =========================================================================
    // MASTER HUB FOR ALL 22 NEW FEATURES (/more-features)
    // =========================================================================
    app.get('/more-features', async (req, res) => {
        const lang = getLang(req);
        const tiles = [
            ['🎧', '1. የስብከትና መዝሙር ቤተ-መጻሕፍት', 'Sermons & Media Library', '/sermons', 'linear-gradient(135deg,#0f172a,#1e3a8a)'],
            ['🎵', '2. ዲጂታል የመዝሙር ደብተር', 'Amharic & Sidaamu Afoo Lyrics', '/hymns', 'linear-gradient(135deg,#4c1d95,#7c3aed)'],
            ['📖', '3. የዕለቱ መጽሐፍ ቅዱስ ንባብ', 'Daily Bible Reading Tracker', '/bible-plan', 'linear-gradient(135deg,#064e3b,#059669)'],
            ['🙌', '4. የምስክርነት ግድግዳ', 'Testimonies & Praise Wall', '/testimonies', 'linear-gradient(135deg,#7c2d12,#d97706)'],
            ['🕊️', '5. የሳምንቱ ጾምና ጸሎት መመሪያ', 'Mon–Sun Fasting & Prayer Guide', '/fasting-guide', 'linear-gradient(135deg,#1e3a8a,#0284c7)'],
            ['👨‍👩‍👧‍👦', '6. የቤተሰብ ትስስር መዝገብ', 'Family & Household Grouping', '/families', 'linear-gradient(135deg,#14532d,#16a34a)'],
            ['🏘️', '7. የቤት ህብረት (ቀጠና) ፖርታል', 'Cell Groups & Weekly Reports', '/cell-groups', 'linear-gradient(135deg,#134e4a,#0d9488)'],
            ['🧒', '8. የሰንበት ት/ቤትና ሕፃናት ክፍል', 'Sunday School Registry', '/sunday-school', 'linear-gradient(135deg,#9a3412,#ea580c)'],
            ['💧', '9. የጥምቀትና አዲስ አማኞች ክፍል', 'Discipleship Class (1–8)', '/baptism-class', 'linear-gradient(135deg,#1e40af,#3b82f6)'],
            ['🤝', '10. የበጎ ፈቃድ አገልጋይ ምዝገባ', 'Volunteer & Ministry Sign-Up', '/volunteers', 'linear-gradient(135deg,#831843,#db2777)'],
            ['📅', '14. የቤተክርስቲያን ዓመታዊ ካላንደር', 'Church Events & Holidays', '/calendar', 'linear-gradient(135deg,#0f172a,#334155)'],
            ['🖼️', '15. የፎቶ ጋለሪ አልበም', 'Church Photo Gallery', '/gallery', 'linear-gradient(135deg,#701a75,#a21caf)'],
            ['🏗️', '16. የሕንጻና ልማት ገቢ ባር', 'Fundraising Progress Thermometer', '/fundraising', 'linear-gradient(135deg,#065f46,#10b981)'],
            ['🤝', '17. የቃል ኪዳን ክትትል ሲስተም', 'Member Pledge Tracker', '/pledges', 'linear-gradient(135deg,#78350f,#b45309)'],
            ['❤️', '18. የበጎ አድራጎትና ድሆች መርጃ', 'Benevolence Fund (Staff)', '/charity', 'linear-gradient(135deg,#881337,#e11d48)'],
            ['🧾', '19. የግል አስራት ታሪክ ማረጋገጫ', 'Personal Giving Lookup', '/my-giving', 'linear-gradient(135deg,#1e3a8a,#4338ca)'],
            ['💳', '20. የወጪ መጠየቂያና ማጽደቂያ', 'Expense Approval Workflow (Staff)', '/expense-requests', 'linear-gradient(135deg,#312e81,#4f46e5)'],
            ['✉️', '21. የመዘዋወሪያና ምስክርነት ደብዳቤ', 'QR Transfer Letter (Print/PDF)', '/transfer-letter', 'linear-gradient(135deg,#14532d,#15803d)'],
            ['📲', '22. የአገልጋዮች QR ተገኝነት', 'Choir & Staff QR Check-In', '/qr-checkin', 'linear-gradient(135deg,#0c4a6e,#0284c7)'],
            ['🗳️', '23. የምዕመናን ድምፅ መስጫ', 'Live Church Polls & Surveys', '/polls', 'linear-gradient(135deg,#4c1d95,#9333ea)'],
            ['🚨', '24. የአስቸኳይ ጊዜ ማሳወቂያ ባነር', 'Emergency Alert Control (Staff)', '/emergency-alert', 'linear-gradient(135deg,#7f1d1d,#dc2626)'],
            ['📊', '25. የአጥቢያው አጠቃላይ ስታቲስቲክስ', 'Demographics & Analytics Charts', '/analytics', 'linear-gradient(135deg,#0f172a,#0d9488)']
        ];

        const body = `
          ${backBar('✨ የያዬ አጥቢያ 22 አዳዲስ ዘመናዊ አገልግሎቶች (Ministry Apps Hub)', lang)}
          <div class="f22-grid">
            ${tiles.map(([ic, title, sub, href, bg]) => `
              <a class="f22-hub-tile" href="${href}?lang=${lang}" style="background:${bg};">
                <div style="font-size:1.8rem;margin-bottom:6px;">${ic}</div>
                <div style="font-weight:800;font-size:0.98rem;">${title}</div>
                <div style="font-size:0.78rem;opacity:0.9;margin-top:4px;">${sub}</div>
              </a>`).join('')}
          </div>
        `;
        res.send(renderLayout(req, { title: '22 Ministry Features Hub', body }));
    });

    // =========================================================================
    // #1 SERMON & MEDIA LIBRARY (/sermons)
    // =========================================================================
    app.get('/sermons', async (req, res) => {
        const lang = getLang(req);
        await featuresReady;
        const rows = await q('SELECT * FROM sermons ORDER BY id DESC LIMIT 40');
        const staffForm = isStaff(req) ? `
          <div class="f22-card">
            <h3 style="margin-top:0;">+ አዲስ ስብከት ወይም ዝማሬ ጨምር (Staff)</h3>
            <form method="POST" action="/sermons/add?lang=${lang}">
              <div class="f22-row">
                <input class="f22-in" name="title" placeholder="የስብከቱ ርዕስ *" required />
                <input class="f22-in" name="preacher" placeholder="ሰባኪ / መዘምራን *" required />
                <input class="f22-in" name="service_date" placeholder="ቀን (ለምሳሌ እሁድ ታኅሣሥ 4)" />
              </div>
              <div class="f22-row">
                <select class="f22-in" name="category">
                  <option value="የእሁድ ስብከት">የእሁድ ስብከት</option>
                  <option value="የመጽሐፍ ቅዱስ ጥናት">የመጽሐፍ ቅዱስ ጥናት</option>
                  <option value="የመዘምራን ዝማሬ">የመዘምራን ዝማሬ</option>
                  <option value="ኮንፈረንስ">ኮንፈረንስ</option>
                </select>
                <input class="f22-in" name="media_url" placeholder="YouTube / Audio / Telegram ሊንክ (Optional)" />
              </div>
              <textarea class="f22-in" name="notes" rows="2" placeholder="አጭር የስብከቱ ማጠቃለያ..."></textarea>
              <button type="submit" class="f22-btn f22-blue">+ ልቀቅ</button>
            </form>
          </div>` : '';

        const body = `
          ${backBar('🎧 1. የስብከትና መዝሙር ቤተ-መጻሕፍት (Sermon & Media Library)', lang)}
          ${staffForm}
          <div class="f22-grid">
            ${rows.length ? rows.map(s => `
              <div class="f22-card">
                <span class="yaye-pill yaye-pill-blue">${esc(s.category)}</span>
                <h3 style="margin:8px 0 4px;">${esc(s.title)}</h3>
                <div style="font-size:0.84rem;color:#b45309;font-weight:700;">🎙️ ${esc(s.preacher || '-')} • 📅 ${esc(s.service_date || '-')}</div>
                <p style="font-size:0.88rem;line-height:1.55;">${esc(s.notes || '')}</p>
                ${s.media_url ? `<a href="${esc(s.media_url)}" target="_blank" rel="noopener" class="f22-btn f22-green">▶️ አዳምጥ / ተመልከት</a>` : ''}
              </div>`).join('') : '<div class="f22-card">እስካሁን የተጫነ ስብከት የለም። አመራሮች ሲገቡ መጨመር ይችላሉ።</div>'}
          </div>`;
        res.send(renderLayout(req, { title: 'Sermon Library', body }));
    });

    app.post('/sermons/add', requireRole('chairperson', 'secretary', 'elders', 'deacon'), async (req, res) => {
        const lang = getLang(req);
        await featuresReady;
        await q('INSERT INTO sermons (title, preacher, service_date, category, media_url, notes, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7)', [
            xss(req.body.title || ''), xss(req.body.preacher || ''), xss(req.body.service_date || ''),
            xss(req.body.category || 'Sermon'), xss(req.body.media_url || ''), xss(req.body.notes || ''), req.session.user.full_name
        ]);
        res.redirect(`/sermons?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // #2 DIGITAL HYMN & CHOIR LYRICS BOOK (/hymns)
    // =========================================================================
    app.get('/hymns', async (req, res) => {
        const lang = getLang(req);
        await featuresReady;
        const search = String(req.query.q || '').trim();
        const rows = search
            ? await q('SELECT * FROM hymns WHERE title ILIKE $1 OR lyrics ILIKE $1 OR hymn_no ILIKE $1 ORDER BY id DESC LIMIT 50', [`%${search}%`])
            : await q('SELECT * FROM hymns ORDER BY id DESC LIMIT 50');

        const staffForm = isStaff(req) ? `
          <div class="f22-card">
            <h3 style="margin-top:0;">+ አዲስ መዝሙር ጨምር</h3>
            <form method="POST" action="/hymns/add?lang=${lang}">
              <div class="f22-row">
                <input class="f22-in" name="hymn_no" placeholder="ቁጥር (ለምሳሌ 002)" />
                <input class="f22-in" name="title" placeholder="የመዝሙሩ ርዕስ *" required />
                <select class="f22-in" name="language"><option value="አማርኛ">አማርኛ</option><option value="Sidaamu Afoo">Sidaamu Afoo</option><option value="English">English</option></select>
                <input class="f22-in" name="choir_group" placeholder="መዘምራን ቡድን" />
              </div>
              <textarea class="f22-in" name="lyrics" rows="4" placeholder="ሙሉ የመዝሙሩ ግጥም *" required></textarea>
              <button type="submit" class="f22-btn f22-purple">+ መዝሙር አስቀምጥ</button>
            </form>
          </div>` : '';

        const body = `
          ${backBar('🎵 2. ዲጂታል የመዝሙር ደብተር (Digital Hymn Book)', lang)}
          <form method="GET" action="/hymns" class="f22-card f22-row">
            <input class="f22-in" name="q" value="${esc(search)}" placeholder="በመዝሙር ርዕስ፣ ቁጥር ወይም ግጥም ፈልግ..." style="margin:0;" />
            <button type="submit" class="f22-btn f22-blue">🔍 ፈልግ</button>
          </form>
          ${staffForm}
          ${rows.map(h => `
            <div class="f22-card">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
                <h3 style="margin:0;">🎵 #${esc(h.hymn_no || h.id)} — ${esc(h.title)}</h3>
                <span class="yaye-pill yaye-pill-gold">${esc(h.language)} • ${esc(h.choir_group || 'መዘምራን')}</span>
              </div>
              <pre style="white-space:pre-wrap;font-family:inherit;font-size:0.95rem;line-height:1.7;margin:12px 0 0;background:rgba(30,58,138,0.06);padding:12px;border-radius:10px;">${esc(h.lyrics)}</pre>
            </div>`).join('')}`;
        res.send(renderLayout(req, { title: 'Digital Hymn Book', body }));
    });

    app.post('/hymns/add', requireRole('chairperson', 'secretary', 'elders', 'deacon'), async (req, res) => {
        const lang = getLang(req);
        await featuresReady;
        await q('INSERT INTO hymns (hymn_no, title, language, choir_group, lyrics) VALUES ($1,$2,$3,$4,$5)', [
            xss(req.body.hymn_no || ''), xss(req.body.title || ''), xss(req.body.language || 'አማርኛ'), xss(req.body.choir_group || ''), xss(req.body.lyrics || '')
        ]);
        res.redirect(`/hymns?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // #3 DAILY BIBLE READING TRACKER (/bible-plan)
    // =========================================================================
    app.get('/bible-plan', (req, res) => {
        const lang = getLang(req);
        const readings = [
            ['ቀን 1', 'ዘፍጥረት 1–3 • መዝሙር 1'], ['ቀን 2', 'ዘፍጥረት 4–7 • መዝሙር 2'], ['ቀን 3', 'ዘፍጥረት 8–11 • መዝሙር 3'],
            ['ቀን 4', 'ማቴዎስ 1–3 • መዝሙር 8'], ['ቀን 5', 'ማቴዎስ 4–6 • መዝሙር 19'], ['ቀን 6', 'ማቴዎስ 7–9 • መዝሙር 23'],
            ['ቀን 7', 'ዮሐንስ 1–3 • መዝሙር 27'], ['ቀን 8', 'ዮሐንስ 4–6 • መዝሙር 34'], ['ቀን 9', 'ዮሐንስ 7–9 • መዝሙር 46'],
            ['ቀን 10', 'ዮሐንስ 10–12 • መዝሙር 51'], ['ቀን 11', 'ዮሐንስ 13–15 • መዝሙር 91'], ['ቀን 12', 'ዮሐንስ 16–18 • መዝሙር 100'],
            ['ቀን 13', 'ዮሐንስ 19–21 • መዝሙር 103'], ['ቀን 14', 'ሮሜ 1–4 • መዝሙር 119:1–32'], ['ቀን 15', 'ሮሜ 5–8 • መዝሙር 121'],
            ['ቀን 16', 'ሮሜ 9–12 • መዝሙር 139'], ['ቀን 17', 'ሮሜ 13–16 • መዝሙር 150'], ['ቀን 18', 'ኤፌሶን 1–3 • ምሳሌ 1'],
            ['ቀን 19', 'ኤፌሶን 4–6 • ምሳሌ 3'], ['ቀን 20', 'ፊልጵስዩስ 1–4 • ምሳሌ 4'], ['ቀን 21', 'ቆላስይስ 1–4 • ኢሳይያስ 40']
        ];

        const body = `
          ${backBar('📖 3. የዕለቱ የመጽሐፍ ቅዱስ ንባብ ዕቅድ (Daily Bible Reading Tracker)', lang)}
          <div class="f22-card">
            <h3 style="margin-top:0;">📊 የንባብ ሂደትዎ (Your Reading Progress): <span id="bpPct" style="color:#15803d;">0%</span></h3>
            <div class="f22-bar"><div id="bpBar" class="f22-fill" style="width:0%;"></div></div>
            <p style="font-size:0.84rem;margin:6px 0 0;">ያነበቡትን ቀን ሲነኩ ራሱ በስልክዎ ይመዘገባል።</p>
          </div>
          <div class="f22-grid">
            ${readings.map(([day, chap], idx) => `
              <div class="f22-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:0;">
                <div><strong>${day}</strong><br/><span style="font-size:0.88rem;">${chap}</span></div>
                <button type="button" class="f22-btn f22-blue bp-btn" data-idx="${idx}" onclick="toggleDay(${idx}, this)">✓ አንብቤያለሁ</button>
              </div>`).join('')}
          </div>
          <script>
            (function(){
              var key = 'yaye-bible-plan-v1';
              var done = JSON.parse(localStorage.getItem(key) || '[]');
              var total = ${readings.length};
              function render(){
                document.querySelectorAll('.bp-btn').forEach(function(b){
                  var i = Number(b.getAttribute('data-idx'));
                  if(done.indexOf(i) !== -1){ b.style.background='#15803d'; b.textContent='✅ ተነቧል'; }
                  else { b.style.background='#1e3a8a'; b.textContent='✓ አንብቤያለሁ'; }
                });
                var pct = Math.round((done.length / total) * 100);
                document.getElementById('bpPct').textContent = pct + '% (' + done.length + '/' + total + ')';
                document.getElementById('bpBar').style.width = pct + '%';
              }
              window.toggleDay = function(i){
                var pos = done.indexOf(i);
                if(pos === -1) done.push(i); else done.splice(pos, 1);
                localStorage.setItem(key, JSON.stringify(done));
                render();
              };
              render();
            })();
          </script>`;
        res.send(renderLayout(req, { title: 'Bible Reading Tracker', body }));
    });

    // =========================================================================
    // #4 TESTIMONIES & PRAISE WALL (/testimonies)
    // =========================================================================
    app.get('/testimonies', async (req, res) => {
        const lang = getLang(req);
        await featuresReady;
        const staff = isStaff(req);
        const rows = staff
            ? await q('SELECT * FROM testimonies ORDER BY id DESC LIMIT 40')
            : await q('SELECT * FROM testimonies WHERE is_approved = TRUE ORDER BY id DESC LIMIT 40');

        const body = `
          ${backBar('🙌 4. የምስክርነት ግድግዳ (Testimonies & Praise Wall)', lang)}
          <div class="f22-card">
            <h3 style="margin-top:0;">✍️ የእግዚአብሔርን ድንቅ ሥራ ይመስክሩ</h3>
            <form method="POST" action="/testimonies/submit?lang=${lang}">
              <div class="f22-row">
                <input class="f22-in" name="author_name" placeholder="ስምዎ (ወይም Anonymous) *" required />
                <input class="f22-in" name="title" placeholder="የምስክርነቱ ርዕስ (ለምሳሌ ከሕመም ተፈወስኩ) *" required />
              </div>
              <textarea class="f22-in" name="story" rows="3" placeholder="ምስክርነትዎን እዚህ ይጻፉ *" required></textarea>
              <button type="submit" class="f22-btn f22-gold">🙌 ምስክርነት ላክ</button>
            </form>
          </div>
          ${rows.length ? rows.map(r => `
            <div class="f22-card">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
                <h3 style="margin:0;">🙌 ${esc(r.title)}</h3>
                <span class="yaye-pill ${r.is_approved ? 'yaye-pill-green' : 'yaye-pill-gold'}">${r.is_approved ? 'Approved' : 'Pending Approval'}</span>
              </div>
              <small style="color:#64748b;">በ ${esc(r.author_name)}</small>
              <p style="line-height:1.65;">${esc(r.story)}</p>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <form method="POST" action="/testimonies/praise/${r.id}?lang=${lang}" style="margin:0;">
                  <button type="submit" class="f22-btn f22-blue">🙌 አሜን! ክብር ለጌታ (${r.praise_count || 1})</button>
                </form>
                ${staff && !r.is_approved ? `<form method="POST" action="/testimonies/approve/${r.id}?lang=${lang}" style="margin:0;"><button type="submit" class="f22-btn f22-green">✓ አጽድቅ</button></form>` : ''}
              </div>
            </div>`).join('') : '<div class="f22-card">እስካሁን የጸደቀ ምስክርነት የለም። የመጀመሪያውን ይላኩ!</div>'}`;
        res.send(renderLayout(req, { title: 'Testimonies Wall', body }));
    });

    app.post('/testimonies/submit', async (req, res) => {
        const lang = getLang(req);
        await featuresReady;
        await q('INSERT INTO testimonies (author_name, title, story, is_approved) VALUES ($1,$2,$3,$4)', [
            xss(req.body.author_name || 'Member'), xss(req.body.title || ''), xss(req.body.story || ''), isStaff(req)
        ]);
        res.redirect(`/testimonies?saved=1&lang=${lang}`);
    });

    app.post('/testimonies/praise/:id', async (req, res) => {
        const lang = getLang(req);
        await q('UPDATE testimonies SET praise_count = COALESCE(praise_count,1) + 1 WHERE id=$1', [req.params.id]);
        res.redirect(`/testimonies?lang=${lang}`);
    });

    app.post('/testimonies/approve/:id', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        const lang = getLang(req);
        await q('UPDATE testimonies SET is_approved = TRUE WHERE id=$1', [req.params.id]);
        res.redirect(`/testimonies?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // #5 WEEKLY FASTING & PRAYER GUIDE (/fasting-guide)
    // =========================================================================
    app.get('/fasting-guide', async (req, res) => {
        const lang = getLang(req);
        await featuresReady;
        const days = await q('SELECT * FROM fasting_guides ORDER BY day_order ASC');
        const staffForm = isStaff(req) ? `
          <div class="f22-card">
            <h3 style="margin-top:0;">✏️ የቀኑን የጾምና ጸሎት ርዕስ አዘምን (Staff)</h3>
            <form method="POST" action="/fasting-guide/save?lang=${lang}">
              <div class="f22-row">
                <select class="f22-in" name="day_name">
                  ${days.map(d => `<option value="${esc(d.day_name)}">${esc(d.day_name)}</option>`).join('')}
                </select>
                <input class="f22-in" name="theme" placeholder="የጸሎት ርዕስ *" required />
                <input class="f22-in" name="verse" placeholder="የመጽሐፍ ቅዱስ ጥቅስ *" required />
              </div>
              <input class="f22-in" name="prayer_points" placeholder="ዝርዝር የጸሎት ነጥቦች *" required />
              <button type="submit" class="f22-btn f22-blue">አዘምን</button>
            </form>
          </div>` : '';

        const body = `
          ${backBar('🕊️ 5. የሳምንቱ የጾምና ጸሎት መመሪያ (Mon–Sun Fasting Guide)', lang)}
          ${staffForm}
          <div class="f22-grid">
            ${days.map(d => `
              <div class="f22-card" style="border-top:4px solid #d4af37;">
                <span class="yaye-pill yaye-pill-gold">${esc(d.day_name)}</span>
                <h3 style="margin:8px 0 4px;">${esc(d.theme)}</h3>
                <div style="color:#1e3a8a;font-weight:700;font-size:0.86rem;">📖 ${esc(d.verse || '')}</div>
                <p style="font-size:0.88rem;line-height:1.55;margin-top:8px;">🙏 ${esc(d.prayer_points || '')}</p>
              </div>`).join('')}
          </div>`;
        res.send(renderLayout(req, { title: 'Fasting & Prayer Guide', body }));
    });

    app.post('/fasting-guide/save', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        const lang = getLang(req);
        await q('UPDATE fasting_guides SET theme=$1, verse=$2, prayer_points=$3 WHERE day_name=$4', [
            xss(req.body.theme || ''), xss(req.body.verse || ''), xss(req.body.prayer_points || ''), xss(req.body.day_name || '')
        ]);
        res.redirect(`/fasting-guide?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // #6 FAMILY & HOUSEHOLD GROUPING (/families)
    // =========================================================================
    app.get('/families', async (req, res) => {
        const lang = getLang(req);
        await featuresReady;
        const families = await q('SELECT * FROM families ORDER BY id DESC LIMIT 100');
        const body = `
          ${backBar('👨‍👩‍👧‍👦 6. የቤተሰብ ትስስር መዝገብ (Family & Household Grouping)', lang)}
          <div class="f22-card">
            <h3 style="margin-top:0;">+ አዲስ ቤተሰብ መዝግብ</h3>
            <form method="POST" action="/families/add?lang=${lang}">
              <div class="f22-row">
                <input class="f22-in" name="head_name" placeholder="የአባወራ / ቤተሰብ መሪ ሙሉ ስም *" required />
                <input class="f22-in" name="spouse_name" placeholder="የባለቤት ስም (Optional)" />
                <input class="f22-in" name="phone" placeholder="ስልክ ቁጥር *" required />
              </div>
              <div class="f22-row">
                <input class="f22-in" name="children_names" placeholder="የልጆች ስም (በኮማ ይለዩ)" />
                <input class="f22-in" type="number" name="members_count" value="2" min="1" placeholder="ጠቅላላ የቤተሰብ ብዛት" />
                <input class="f22-in" name="ketena" placeholder="ቀጠና / ህብረት" />
              </div>
              <button type="submit" class="f22-btn f22-green">+ ቤተሰብ መዝግብ</button>
            </form>
          </div>
          <div class="f22-card f22-tbl-wrap">
            <table class="f22-tbl">
              <tr><th>ኮድ</th><th>አባወራ / መሪ</th><th>ባለቤት</th><th>ልጆች</th><th>ብዛት</th><th>ስልክ</th><th>ቀጠና</th></tr>
              ${families.map(f => `<tr><td><code>${esc(f.family_code)}</code></td><td><strong>${esc(f.head_name)}</strong></td><td>${esc(f.spouse_name || '-')}</td><td>${esc(f.children_names || '-')}</td><td>${f.members_count}</td><td>${esc(f.phone || '-')}</td><td>${esc(f.ketena || '-')}</td></tr>`).join('')}
            </table>
          </div>`;
        res.send(renderLayout(req, { title: 'Family Grouping', body }));
    });

    app.post('/families/add', async (req, res) => {
        const lang = getLang(req);
        await featuresReady;
        const fcode = 'FAM-' + crypto.randomInt(1000, 9999);
        await q('INSERT INTO families (family_code, head_name, spouse_name, children_names, members_count, phone, ketena) VALUES ($1,$2,$3,$4,$5,$6,$7)', [
            fcode, xss(req.body.head_name || ''), xss(req.body.spouse_name || ''), xss(req.body.children_names || ''),
            parseInt(req.body.members_count, 10) || 1, xss(req.body.phone || ''), xss(req.body.ketena || '')
        ]);
        res.redirect(`/families?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // #7 CELL GROUP (KETENA) HUB & WEEKLY REPORTS (/cell-groups)
    // =========================================================================
    app.get('/cell-groups', async (req, res) => {
        const lang = getLang(req);
        await featuresReady;
        const groups = await q('SELECT * FROM cell_groups ORDER BY id ASC');
        const reports = await q('SELECT * FROM cell_reports ORDER BY id DESC LIMIT 20');

        const body = `
          ${backBar('🏘️ 7. የቤት ህብረት (ቀጠና) ፖርታል (Cell Group Hub)', lang)}
          <div class="f22-grid">
            <div class="f22-card">
              <h3 style="margin-top:0;">+ አዲስ ቀጠና / የቤት ህብረት መዝግብ</h3>
              <form method="POST" action="/cell-groups/add?lang=${lang}">
                <input class="f22-in" name="group_name" placeholder="የቀጠናው ስም (ለምሳሌ ቀጠና 1 — ሰላም ህብረት) *" required />
                <input class="f22-in" name="leader_name" placeholder="የቀጠናው መሪ ስም *" required />
                <input class="f22-in" name="leader_phone" placeholder="የመሪው ስልክ" />
                <input class="f22-in" name="meeting_day" placeholder="የስብሰባ ቀንና ሰዓት (ለምሳሌ ሐሙስ 11:00)" />
                <input class="f22-in" name="location" placeholder="የስብሰባ ቦታ / ሰፈር" />
                <button type="submit" class="f22-btn f22-blue">+ ቀጠና ጨምር</button>
              </form>
            </div>

            <div class="f22-card">
              <h3 style="margin-top:0;">📋 ሳምንታዊ የቀጠና ሪፖርት ላክ</h3>
              <form method="POST" action="/cell-groups/report?lang=${lang}">
                <input class="f22-in" name="group_name" placeholder="የቀጠናው ስም *" required />
                <div class="f22-row">
                  <input class="f22-in" type="number" name="attendance" placeholder="የተገኙ ሰዎች ብዛት *" required />
                  <input class="f22-in" type="number" step="0.01" name="offering" placeholder="የህብረት መባ (ETB)" value="0" />
                </div>
                <textarea class="f22-in" name="summary" rows="2" placeholder="የሳምንቱ የጸሎትና ህብረት ማጠቃለያ..."></textarea>
                <button type="submit" class="f22-btn f22-green">📤 ሪፖርት ላክ</button>
              </form>
            </div>
          </div>

          <div class="f22-card f22-tbl-wrap">
            <h3 style="margin-top:0;">🏘️ የያዬ አጥቢያ የቤት ህብረቶች (${groups.length})</h3>
            <table class="f22-tbl">
              <tr><th>ቀጠና</th><th>መሪ</th><th>ስልክ</th><th>ቀን</th><th>ቦታ</th></tr>
              ${groups.map(g => `<tr><td><strong>${esc(g.group_name)}</strong></td><td>${esc(g.leader_name)}</td><td>${esc(g.leader_phone || '-')}</td><td>${esc(g.meeting_day || '-')}</td><td>${esc(g.location || '-')}</td></tr>`).join('')}
            </table>
          </div>

          <div class="f22-card f22-tbl-wrap">
            <h3 style="margin-top:0;">📊 የቅርብ ጊዜ የቀጠና ሪፖርቶች</h3>
            <table class="f22-tbl">
              <tr><th>ቀን</th><th>ቀጠና</th><th>ተሳታፊ</th><th>መባ (ETB)</th><th>ማጠቃለያ</th></tr>
              ${reports.map(r => `<tr><td>${esc(String(r.report_date || '').slice(0, 10))}</td><td><strong>${esc(r.group_name)}</strong></td><td>${r.attendance}</td><td>${money(r.offering)}</td><td>${esc(r.summary || '-')}</td></tr>`).join('')}
            </table>
          </div>`;
        res.send(renderLayout(req, { title: 'Cell Group Hub', body }));
    });

    app.post('/cell-groups/add', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        const lang = getLang(req);
        await q('INSERT INTO cell_groups (group_name, leader_name, leader_phone, meeting_day, location) VALUES ($1,$2,$3,$4,$5)', [
            xss(req.body.group_name || ''), xss(req.body.leader_name || ''), xss(req.body.leader_phone || ''), xss(req.body.meeting_day || ''), xss(req.body.location || '')
        ]);
        res.redirect(`/cell-groups?saved=1&lang=${lang}`);
    });

    app.post('/cell-groups/report', async (req, res) => {
        const lang = getLang(req);
        await q('INSERT INTO cell_reports (group_name, attendance, offering, summary) VALUES ($1,$2,$3,$4)', [
            xss(req.body.group_name || ''), parseInt(req.body.attendance, 10) || 0, parseFloat(req.body.offering) || 0, xss(req.body.summary || '')
        ]);
        res.redirect(`/cell-groups?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // #8 SUNDAY SCHOOL & CHILDREN REGISTRY (/sunday-school)
    // =========================================================================
    app.get('/sunday-school', async (req, res) => {
        const lang = getLang(req);
        await featuresReady;
        const kids = await q('SELECT * FROM sunday_school ORDER BY id DESC LIMIT 100');
        const body = `
          ${backBar('🧒 8. የሰንበት ትምህርት ቤትና ሕፃናት ክፍል (Sunday School)', lang)}
          <div class="f22-card">
            <h3 style="margin-top:0;">+ ሕፃን መዝግብ</h3>
            <form method="POST" action="/sunday-school/add?lang=${lang}">
              <div class="f22-row">
                <input class="f22-in" name="child_name" placeholder="የልጁ ሙሉ ስም *" required />
                <input class="f22-in" type="number" name="age" min="2" max="17" placeholder="ዕድሜ *" required />
                <select class="f22-in" name="age_group">
                  <option value="ጀማሪ (4–7 ዓመት)">ጀማሪ (4–7 ዓመት)</option>
                  <option value="መካከለኛ (8–11 ዓመት)">መካከለኛ (8–11 ዓመት)</option>
                  <option value="ታዳጊ (12–15 ዓመት)">ታዳጊ (12–15 ዓመት)</option>
                </select>
              </div>
              <div class="f22-row">
                <input class="f22-in" name="parent_name" placeholder="የወላጅ ስም *" required />
                <input class="f22-in" name="parent_phone" placeholder="የወላጅ ስልክ *" required />
                <input class="f22-in" name="teacher_name" placeholder="የሰንበት ት/ቤት አስተማሪ" />
              </div>
              <button type="submit" class="f22-btn f22-gold">+ መዝግብ</button>
            </form>
          </div>
          <div class="f22-card f22-tbl-wrap">
            <table class="f22-tbl">
              <tr><th>የልጁ ስም</th><th>ዕድሜ</th><th>ክፍል</th><th>ወላጅ</th><th>ስልክ</th><th>አስተማሪ</th></tr>
              ${kids.map(k => `<tr><td><strong>${esc(k.child_name)}</strong></td><td>${k.age || '-'}</td><td><span class="yaye-pill yaye-pill-blue">${esc(k.age_group)}</span></td><td>${esc(k.parent_name)}</td><td>${esc(k.parent_phone)}</td><td>${esc(k.teacher_name || '-')}</td></tr>`).join('')}
            </table>
          </div>`;
        res.send(renderLayout(req, { title: 'Sunday School Registry', body }));
    });

    app.post('/sunday-school/add', async (req, res) => {
        const lang = getLang(req);
        await q('INSERT INTO sunday_school (child_name, age, age_group, parent_name, parent_phone, teacher_name) VALUES ($1,$2,$3,$4,$5,$6)', [
            xss(req.body.child_name || ''), parseInt(req.body.age, 10) || 6, xss(req.body.age_group || ''),
            xss(req.body.parent_name || ''), xss(req.body.parent_phone || ''), xss(req.body.teacher_name || '')
        ]);
        res.redirect(`/sunday-school?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // #9 DISCIPLESHIP & BAPTISM CLASS TRACKER (/baptism-class)
    // =========================================================================
    app.get('/baptism-class', async (req, res) => {
        const lang = getLang(req);
        await featuresReady;
        const students = await q('SELECT * FROM baptism_classes ORDER BY id DESC LIMIT 60');
        const staff = isStaff(req);

        const body = `
          ${backBar('💧 9. የጥምቀትና አዲስ አማኞች ትምህርት ክትትል (Lessons 1–8)', lang)}
          <div class="f22-card">
            <h3 style="margin-top:0;">+ ለጥምቀት / ደቀመዝሙርነት ትምህርት ተመዝገብ</h3>
            <form method="POST" action="/baptism-class/add?lang=${lang}" class="f22-row">
              <input class="f22-in" name="student_name" placeholder="ሙሉ ስም *" required />
              <input class="f22-in" name="phone" placeholder="ስልክ ቁጥር *" required />
              <input class="f22-in" name="teacher_name" placeholder="አስተማሪ (Optional)" />
              <button type="submit" class="f22-btn f22-blue">+ ተመዝገብ</button>
            </form>
          </div>
          <div class="f22-card f22-tbl-wrap">
            <table class="f22-tbl">
              <tr><th>ተማሪ</th><th>ስልክ</th><th>የትምህርት ሂደት (ከ8 ክፍሎች)</th><th>ሁኔታ</th>${staff ? '<th>አዘምን</th>' : ''}</tr>
              ${students.map(s => {
                const pct = Math.min(100, Math.round(((s.lessons_done || 0) / 8) * 100));
                return `
                  <tr>
                    <td><strong>${esc(s.student_name)}</strong></td>
                    <td>${esc(s.phone || '-')}</td>
                    <td style="min-width:160px;"><strong>${s.lessons_done}/8 (${pct}%)</strong><div class="f22-bar" style="height:8px;"><div class="f22-fill" style="width:${pct}%;"></div></div></td>
                    <td><span class="yaye-pill ${s.status === 'Baptized' ? 'yaye-pill-green' : 'yaye-pill-gold'}">${esc(s.status)}</span></td>
                    ${staff ? `<td>
                      <form method="POST" action="/baptism-class/progress/${s.id}?lang=${lang}" style="display:flex;gap:4px;margin:0;">
                        <input type="number" name="lessons_done" value="${s.lessons_done}" min="0" max="8" style="width:52px;padding:4px;margin:0;" />
                        <select name="status" style="width:auto;padding:4px;margin:0;"><option value="In Class" ${s.status === 'In Class' ? 'selected' : ''}>In Class</option><option value="Ready" ${s.status === 'Ready' ? 'selected' : ''}>Ready</option><option value="Baptized" ${s.status === 'Baptized' ? 'selected' : ''}>Baptized</option></select>
                        <button type="submit" class="f22-btn f22-green" style="padding:4px 8px;">Save</button>
                      </form>
                    </td>` : ''}
                  </tr>`;
              }).join('')}
            </table>
          </div>`;
        res.send(renderLayout(req, { title: 'Baptism & Discipleship Class', body }));
    });

    app.post('/baptism-class/add', async (req, res) => {
        const lang = getLang(req);
        await q('INSERT INTO baptism_classes (student_name, phone, teacher_name) VALUES ($1,$2,$3)', [
            xss(req.body.student_name || ''), xss(req.body.phone || ''), xss(req.body.teacher_name || '')
        ]);
        res.redirect(`/baptism-class?saved=1&lang=${lang}`);
    });

    app.post('/baptism-class/progress/:id', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        const lang = getLang(req);
        await q('UPDATE baptism_classes SET lessons_done=$1, status=$2 WHERE id=$3', [
            parseInt(req.body.lessons_done, 10) || 1, xss(req.body.status || 'In Class'), req.params.id
        ]);
        res.redirect(`/baptism-class?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // #10 VOLUNTEER & MINISTRY SIGN-UP (/volunteers)
    // =========================================================================
    app.get('/volunteers', async (req, res) => {
        const lang = getLang(req);
        await featuresReady;
        const staff = isStaff(req);
        const rows = staff ? await q('SELECT * FROM volunteer_signups ORDER BY id DESC LIMIT 60') : [];
        const body = `
          ${backBar('🤝 10. የበጎ ፈቃድ አገልጋዮች መመዝገቢያ (Volunteer Sign-Up)', lang)}
          <div class="f22-card">
            <h3 style="margin-top:0;">🙌 በያዬ አጥቢያ በበጎ ፈቃድ ለማገልገል ይመዝገቡ</h3>
            <form method="POST" action="/volunteers/apply?lang=${lang}">
              <div class="f22-row">
                <input class="f22-in" name="full_name" placeholder="ሙሉ ስም *" required />
                <input class="f22-in" name="phone" placeholder="ስልክ ቁጥር *" required />
                <select class="f22-in" name="ministry">
                  <option value="መዘምራን / Choir">መዘምራን / Choir</option>
                  <option value="ሚዲያና ድምፅ / Media & Sound">ሚዲያና ድምፅ / Media & Sound</option>
                  <option value="አስተናጋጅና ጽዳት / Ushers & Hospitality">አስተናጋጅና ጽዳት / Ushers & Hospitality</option>
                  <option value="ወንጌል ስርጭት / Evangelism">ወንጌል ስርጭት / Evangelism</option>
                  <option value="ሰንበት ት/ቤት / Sunday School">ሰንበት ት/ቤት / Sunday School</option>
                </select>
                <input class="f22-in" name="availability" placeholder="የሚመችዎት ቀን (ለምሳሌ እሁድ / ቅዳሜ)" />
              </div>
              <button type="submit" class="f22-btn f22-purple">🤝 ለአገልግሎት ተመዝገብ</button>
            </form>
          </div>
          ${staff ? `
            <div class="f22-card f22-tbl-wrap">
              <h3 style="margin-top:0;">📋 ያመለከቱ አገልጋዮች (${rows.length})</h3>
              <table class="f22-tbl">
                <tr><th>ስም</th><th>ስልክ</th><th>ዘርፍ</th><th>ቀን</th><th>ሁኔታ</th><th>እርምጃ</th></tr>
                ${rows.map(v => `
                  <tr>
                    <td><strong>${esc(v.full_name)}</strong></td><td>${esc(v.phone)}</td><td>${esc(v.ministry)}</td><td>${esc(v.availability || '-')}</td>
                    <td><span class="yaye-pill ${v.status === 'Approved' ? 'yaye-pill-green' : 'yaye-pill-gold'}">${esc(v.status)}</span></td>
                    <td>${v.status !== 'Approved' ? `<form method="POST" action="/volunteers/approve/${v.id}?lang=${lang}" style="margin:0;"><button class="f22-btn f22-green" style="padding:4px 9px;">✓ ተቀበል</button></form>` : '✓'}</td>
                  </tr>`).join('')}
              </table>
            </div>` : ''}`;
        res.send(renderLayout(req, { title: 'Volunteer Sign-Up', body }));
    });

    app.post('/volunteers/apply', async (req, res) => {
        const lang = getLang(req);
        await q('INSERT INTO volunteer_signups (full_name, phone, ministry, availability) VALUES ($1,$2,$3,$4)', [
            xss(req.body.full_name || ''), xss(req.body.phone || ''), xss(req.body.ministry || ''), xss(req.body.availability || '')
        ]);
        res.redirect(`/volunteers?saved=1&lang=${lang}`);
    });

    app.post('/volunteers/approve/:id', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        const lang = getLang(req);
        await q("UPDATE volunteer_signups SET status='Approved' WHERE id=$1", [req.params.id]);
        res.redirect(`/volunteers?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // #14 CHURCH EVENTS & HOLIDAYS CALENDAR (/calendar)
    // =========================================================================
    app.get('/calendar', async (req, res) => {
        const lang = getLang(req);
        await featuresReady;
        const events = await q('SELECT * FROM church_calendar ORDER BY event_date ASC, id DESC LIMIT 50');
        const staffForm = isStaff(req) ? `
          <div class="f22-card">
            <h3 style="margin-top:0;">+ አዲስ የበዓል ወይም ጉባኤ ቀን ጨምር</h3>
            <form method="POST" action="/calendar/add?lang=${lang}">
              <div class="f22-row">
                <input class="f22-in" type="date" name="event_date" required />
                <input class="f22-in" name="ethiopian_date" placeholder="የኢትዮጵያ ቀን (ለምሳሌ ታኅሣሥ 29)" />
                <input class="f22-in" name="title" placeholder="የፕሮግራሙ ስም *" required />
                <select class="f22-in" name="category"><option value="ዋና በዓል">ዋና በዓል</option><option value="ጉባኤ / ኮንፈረንስ">ጉባኤ / ኮንፈረንስ</option><option value="የጸሎትና ጾም ሳምንት">የጸሎትና ጾም ሳምንት</option><option value="የጥምቀት ቀን">የጥምቀት ቀን</option></select>
              </div>
              <input class="f22-in" name="details" placeholder="ዝርዝር መረጃ..." />
              <button type="submit" class="f22-btn f22-blue">+ ካላንደር ላይ አስቀምጥ</button>
            </form>
          </div>` : '';

        const body = `
          ${backBar('📅 14. የቤተክርስቲያን ዓመታዊ ካላንደር (Church Events & Holidays)', lang)}
          ${staffForm}
          <div class="f22-grid">
            ${events.length ? events.map(e => `
              <div class="f22-card" style="border-left:5px solid #1e3a8a;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span class="yaye-pill yaye-pill-blue">📅 ${esc(e.event_date)}</span>
                  <span class="yaye-pill yaye-pill-gold">${esc(e.category)}</span>
                </div>
                ${e.ethiopian_date ? `<div style="font-size:0.82rem;color:#b45309;font-weight:700;margin-top:6px;">🇪🇹 ${esc(e.ethiopian_date)}</div>` : ''}
                <h3 style="margin:6px 0 4px;">${esc(e.title)}</h3>
                <p style="font-size:0.88rem;margin:0;">${esc(e.details || '')}</p>
              </div>`).join('') : '<div class="f22-card">እስካሁን የተመዘገበ የካላንደር ፕሮግራም የለም።</div>'}
          </div>`;
        res.send(renderLayout(req, { title: 'Church Calendar', body }));
    });

    app.post('/calendar/add', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        const lang = getLang(req);
        await q('INSERT INTO church_calendar (event_date, ethiopian_date, title, category, details) VALUES ($1,$2,$3,$4,$5)', [
            xss(req.body.event_date || ''), xss(req.body.ethiopian_date || ''), xss(req.body.title || ''), xss(req.body.category || ''), xss(req.body.details || '')
        ]);
        res.redirect(`/calendar?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // #15 CHURCH PHOTO GALLERY (/gallery)
    // =========================================================================
    app.get('/gallery', async (req, res) => {
        const lang = getLang(req);
        await featuresReady;
        const photos = await q('SELECT * FROM gallery_photos ORDER BY id DESC LIMIT 40');
        const staffForm = isStaff(req) ? `
          <div class="f22-card">
            <h3 style="margin-top:0;">📷 አዲስ ፎቶ ወደ ጋለሪ ጫን (Staff)</h3>
            <form method="POST" action="/gallery/upload?lang=${lang}" enctype="multipart/form-data" class="f22-row">
              <select class="f22-in" name="album"><option value="የአምልኮ ፕሮግራም">የአምልኮ ፕሮግራም</option><option value="የጥምቀት ቀን">የጥምቀት ቀን</option><option value="ጉባኤና ኮንፈረንስ">ጉባኤና ኮንፈረንስ</option><option value="መዘምራንና ወጣቶች">መዘምራንና ወጣቶች</option></select>
              <input class="f22-in" name="caption" placeholder="የፎቶው መግለጫ *" required />
              <input class="f22-in" type="file" name="photo" accept="image/*" required />
              <button type="submit" class="f22-btn f22-purple">⬆️ ፎቶ ጫን</button>
            </form>
          </div>` : '';

        const body = `
          ${backBar('🖼️ 15. የቤተክርስቲያን ፎቶ ጋለሪ አልበም (Photo Gallery)', lang)}
          ${staffForm}
          <div class="f22-grid">
            ${photos.length ? photos.map(p => `
              <div class="f22-card" style="padding:12px;">
                <img src="/files/${encodeURIComponent(p.photo_file)}" alt="${esc(p.caption)}" style="width:100%;height:200px;object-fit:cover;border-radius:12px;" />
                <div style="margin-top:8px;"><span class="yaye-pill yaye-pill-gold">${esc(p.album)}</span></div>
                <div style="font-weight:700;margin-top:6px;">${esc(p.caption)}</div>
              </div>`).join('') : '<div class="f22-card">እስካሁን የተጫነ ፎቶ የለም። አመራሮች ሲገቡ መጫን ይችላሉ።</div>'}
          </div>`;
        res.send(renderLayout(req, { title: 'Church Photo Gallery', body }));
    });

    app.post('/gallery/upload', requireRole('chairperson', 'secretary', 'elders', 'deacon'), upload.single('photo'), async (req, res) => {
        const lang = getLang(req);
        const fname = await saveFileToDb(req.file);
        if (fname) {
            await q('INSERT INTO gallery_photos (album, caption, photo_file, uploaded_by) VALUES ($1,$2,$3,$4)', [
                xss(req.body.album || 'General'), xss(req.body.caption || 'Church Photo'), fname, req.session.user.full_name
            ]);
        }
        res.redirect(`/gallery?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // #16 FUNDRAISING PROGRESS THERMOMETER (/fundraising)
    // =========================================================================
    app.get('/fundraising', async (req, res) => {
        const lang = getLang(req);
        await featuresReady;
        const camps = await q('SELECT * FROM fundraising_campaigns ORDER BY id DESC');
        const staff = hasRole(req, 'chairperson', 'treasurer');

        const staffForm = staff ? `
          <div class="f22-card">
            <h3 style="margin-top:0;">+ አዲስ የልማት/ሕንጻ ገቢ ማሰባሰቢያ ፍጠር</h3>
            <form method="POST" action="/fundraising/add?lang=${lang}" class="f22-row">
              <input class="f22-in" name="title" placeholder="የፕሮጀክቱ ስም (ለምሳሌ የሕንጻ ግንባታ) *" required />
              <input class="f22-in" type="number" step="0.01" name="target_amount" placeholder="የታለመው ገንዘብ (ETB) *" required />
              <input class="f22-in" type="number" step="0.01" name="raised_amount" placeholder="እስካሁን የተሰበሰበ (ETB)" value="0" />
              <button type="submit" class="f22-btn f22-green">+ ጀምር</button>
            </form>
          </div>` : '';

        const body = `
          ${backBar('🏗️ 16. የሕንጻና ልማት ገቢ ማሰባሰቢያ ባር (Fundraising Thermometer)', lang)}
          ${staffForm}
          ${camps.length ? camps.map(c => {
            const target = Number(c.target_amount) || 1;
            const raised = Number(c.raised_amount) || 0;
            const pct = Math.min(100, Math.round((raised / target) * 100));
            return `
              <div class="f22-card">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
                  <h3 style="margin:0;">🏗️ ${esc(c.title)}</h3>
                  <span class="yaye-pill yaye-pill-green" style="font-size:0.9rem;">${pct}% ተሳክቷል</span>
                </div>
                <div class="f22-bar" style="height:18px;"><div class="f22-fill" style="width:${pct}%;"></div></div>
                <div style="display:flex;justify-content:space-between;font-weight:700;font-size:0.92rem;">
                  <span>የተሰበሰበ: ${money(raised)} ETB</span>
                  <span>ዒላማ: ${money(target)} ETB</span>
                </div>
                <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                  <a href="/special-gifts?lang=${lang}" class="f22-btn f22-gold">🎁 አስተዋጽኦ አድርግ</a>
                  <a href="/pledges?lang=${lang}" class="f22-btn f22-blue">🤝 ቃል ኪዳን ግባ</a>
                  ${staff ? `
                    <form method="POST" action="/fundraising/update/${c.id}?lang=${lang}" style="display:flex;gap:6px;margin:0;margin-left:auto;">
                      <input type="number" step="0.01" name="raised_amount" value="${raised}" style="width:130px;padding:6px;margin:0;" />
                      <button type="submit" class="f22-btn f22-green">አዘምን</button>
                    </form>` : ''}
                </div>
              </div>`;
          }).join('') : '<div class="f22-card">እስካሁን የተጀመረ የልማት ዘመቻ የለም።</div>'}`;
        res.send(renderLayout(req, { title: 'Fundraising Progress', body }));
    });

    app.post('/fundraising/add', requireRole('chairperson', 'treasurer'), async (req, res) => {
        const lang = getLang(req);
        await q('INSERT INTO fundraising_campaigns (title, target_amount, raised_amount) VALUES ($1,$2,$3)', [
            xss(req.body.title || ''), parseFloat(req.body.target_amount) || 10000, parseFloat(req.body.raised_amount) || 0
        ]);
        res.redirect(`/fundraising?saved=1&lang=${lang}`);
    });

    app.post('/fundraising/update/:id', requireRole('chairperson', 'treasurer'), async (req, res) => {
        const lang = getLang(req);
        await q('UPDATE fundraising_campaigns SET raised_amount=$1 WHERE id=$2', [parseFloat(req.body.raised_amount) || 0, req.params.id]);
        res.redirect(`/fundraising?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // #17 MEMBER PLEDGE TRACKER (/pledges)
    // =========================================================================
    app.get('/pledges', async (req, res) => {
        const lang = getLang(req);
        await featuresReady;
        const staff = hasRole(req, 'chairperson', 'treasurer', 'auditor');
        const pledges = staff ? await q('SELECT * FROM member_pledges ORDER BY id DESC LIMIT 80') : [];

        const body = `
          ${backBar('🤝 17. የቃል ኪዳን ክትትል ሲስተም (Member Pledge Tracker)', lang)}
          <div class="f22-card">
            <h3 style="margin-top:0;">✍️ ለቤተክርስቲያን ልማት ቃል ኪዳን ይግቡ</h3>
            <form method="POST" action="/pledges/add?lang=${lang}" class="f22-row">
              <input class="f22-in" name="member_name" placeholder="ሙሉ ስም *" required />
              <input class="f22-in" name="phone" placeholder="ስልክ ቁጥር *" required />
              <input class="f22-in" name="campaign" placeholder="የልማቱ ስም (ለምሳሌ ሕንጻ ግንባታ) *" required />
              <input class="f22-in" type="number" step="0.01" name="pledged_amount" placeholder="የቃል ኪዳን መጠን (ETB) *" required />
              <button type="submit" class="f22-btn f22-gold">🤝 ቃል ኪዳን መዝግብ</button>
            </form>
          </div>
          ${staff ? `
            <div class="f22-card f22-tbl-wrap">
              <h3 style="margin-top:0;">📊 የአባላት ቃል ኪዳንና ክፍያ ክትትል</h3>
              <table class="f22-tbl">
                <tr><th>ስም & ስልክ</th><th>ፕሮጀክት</th><th>ቃል የተገባ</th><th>የተከፈለ</th><th>ቀሪ</th><th>ክፍያ ጨምር</th></tr>
                ${pledges.map(p => {
                  const rem = Math.max(0, Number(p.pledged_amount) - Number(p.paid_amount));
                  return `
                    <tr>
                      <td><strong>${esc(p.member_name)}</strong><br/><small>${esc(p.phone || '')}</small></td>
                      <td>${esc(p.campaign)}</td>
                      <td>${money(p.pledged_amount)}</td>
                      <td style="color:#15803d;font-weight:700;">${money(p.paid_amount)}</td>
                      <td style="color:${rem > 0 ? '#dc2626' : '#15803d'};font-weight:700;">${money(rem)}</td>
                      <td>
                        <form method="POST" action="/pledges/pay/${p.id}?lang=${lang}" style="display:flex;gap:4px;margin:0;">
                          <input type="number" step="0.01" name="add_paid" placeholder="+ETB" style="width:80px;padding:4px;margin:0;" required />
                          <button type="submit" class="f22-btn f22-green" style="padding:4px 8px;">+ ክፈል</button>
                        </form>
                      </td>
                    </tr>`;
                }).join('')}
              </table>
            </div>` : '<div class="f22-card">ቃል ኪዳንዎን ከመዘገቡ በኋላ ገንዘብ ያዡ ክፍያዎን ይከታተላል።</div>'}`;
        res.send(renderLayout(req, { title: 'Pledge Tracker', body }));
    });

    app.post('/pledges/add', async (req, res) => {
        const lang = getLang(req);
        await q('INSERT INTO member_pledges (member_name, phone, campaign, pledged_amount) VALUES ($1,$2,$3,$4)', [
            xss(req.body.member_name || ''), xss(req.body.phone || ''), xss(req.body.campaign || ''), parseFloat(req.body.pledged_amount) || 0
        ]);
        res.redirect(`/pledges?saved=1&lang=${lang}`);
    });

    app.post('/pledges/pay/:id', requireRole('chairperson', 'treasurer'), async (req, res) => {
        const lang = getLang(req);
        const add = parseFloat(req.body.add_paid) || 0;
        if (add > 0) await q('UPDATE member_pledges SET paid_amount = paid_amount + $1 WHERE id=$2', [add, req.params.id]);
        res.redirect(`/pledges?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // #18 BENEVOLENCE & CHARITY FUND (/charity — Staff Confidential)
    // =========================================================================
    app.get('/charity', requireRole('chairperson', 'treasurer', 'deacon', 'elders', 'auditor'), async (req, res) => {
        const lang = getLang(req);
        await featuresReady;
        const rows = await q('SELECT * FROM charity_aid ORDER BY id DESC LIMIT 60');
        const total = rows.reduce((s, r) => s + Number(r.amount || 0), 0);

        const body = `
          ${backBar('❤️ 18. የበጎ አድራጎትና የድሆች መርጃ መዝገብ (Confidential Charity Fund)', lang)}
          <div class="f22-card">
            <h3 style="margin-top:0;">+ አዲስ እርዳታ መዝግብ (ጠቅላላ የተሰጠ: ${money(total)} ETB)</h3>
            <form method="POST" action="/charity/add?lang=${lang}">
              <div class="f22-row">
                <input class="f22-in" name="recipient_name" placeholder="የተረጂው ስም / ቤተሰብ *" required />
                <select class="f22-in" name="category"><option value="የሕክምና እርዳታ">የሕክምና እርዳታ</option><option value="የምግብና አልባሳት">የምግብና አልባሳት</option><option value="የትምህርት ድጋፍ">የትምህርት ድጋፍ</option><option value="የቤት ኪራይና አስቸኳይ">የቤት ኪራይና አስቸኳይ</option></select>
                <input class="f22-in" type="number" step="0.01" name="amount" placeholder="የገንዘብ መጠን (ETB)" value="0" />
              </div>
              <input class="f22-in" name="items_given" placeholder="በዓይነት የተሰጠ (ለምሳሌ ዱቄት፣ ዘይት) እና ማስታወሻ" />
              <button type="submit" class="f22-btn f22-red">❤️ እርዳታውን መዝግብ</button>
            </form>
          </div>
          <div class="f22-card f22-tbl-wrap">
            <table class="f22-tbl">
              <tr><th>ቀን</th><th>ተረጂ</th><th>ዓይነት</th><th>ገንዘብ (ETB)</th><th>በዓይነት</th><th>አጽዳቂ</th></tr>
              ${rows.map(r => `<tr><td>${esc(String(r.aid_date || '').slice(0, 10))}</td><td><strong>${esc(r.recipient_name)}</strong></td><td>${esc(r.category)}</td><td>${money(r.amount)}</td><td>${esc(r.items_given || '-')}</td><td>${esc(r.approved_by || '-')}</td></tr>`).join('')}
            </table>
          </div>`;
        res.send(renderLayout(req, { title: 'Charity & Benevolence Fund', body }));
    });

    app.post('/charity/add', requireRole('chairperson', 'treasurer', 'deacon', 'elders'), async (req, res) => {
        const lang = getLang(req);
        await q('INSERT INTO charity_aid (recipient_name, category, amount, items_given, approved_by) VALUES ($1,$2,$3,$4,$5)', [
            xss(req.body.recipient_name || ''), xss(req.body.category || ''), parseFloat(req.body.amount) || 0, xss(req.body.items_given || ''), req.session.user.full_name
        ]);
        await logActivity(req, 'CHARITY_AID', `Recorded charity aid (${req.body.amount} ETB)`);
        res.redirect(`/charity?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // #19 PERSONAL GIVING HISTORY LOOKUP (/my-giving)
    // =========================================================================
    app.get('/my-giving', async (req, res) => {
        const lang = getLang(req);
        await featuresReady;
        const phone = String(req.query.phone || '').trim();
        let gifts = [];
        let pledges = [];
        if (phone.length >= 6) {
            gifts = await q('SELECT * FROM special_gifts WHERE phone ILIKE $1 ORDER BY id DESC LIMIT 30', [`%${phone}%`]);
            pledges = await q('SELECT * FROM member_pledges WHERE phone ILIKE $1 ORDER BY id DESC LIMIT 20', [`%${phone}%`]);
        }
        const totalGiven = gifts.reduce((s, g) => s + Number(g.amount || 0), 0);

        const body = `
          ${backBar('🧾 19. የግል አስራትና ስጦታ ታሪክ ማረጋገጫ (Personal Giving Lookup)', lang)}
          <div class="f22-card">
            <h3 style="margin-top:0;">🔍 በስልክ ቁጥርዎ የራስዎን የስጦታና ቃል ኪዳን ታሪክ ይመልከቱ</h3>
            <form method="GET" action="/my-giving" class="f22-row">
              <input class="f22-in" name="phone" value="${esc(phone)}" placeholder="ስልክ ቁጥርዎን ያስገቡ (ለምሳሌ 0911...)" required />
              <button type="submit" class="f22-btn f22-blue">🔍 ታሪኬን አሳይ</button>
            </form>
          </div>
          ${phone ? `
            <div class="f22-card f22-tbl-wrap">
              <h3 style="margin-top:0;">🎁 የተመዘገቡ ስጦታዎች (ጠቅላላ: ${money(totalGiven)} ETB)</h3>
              <table class="f22-tbl">
                <tr><th>ቀን</th><th>ዓላማ</th><th>መጠን (ETB)</th><th>Ref</th><th>ሁኔታ</th></tr>
                ${gifts.length ? gifts.map(g => `<tr><td>${esc(String(g.created_at || '').slice(0, 10))}</td><td>${esc(g.purpose)}</td><td><strong>${money(g.amount)}</strong></td><td>${esc(g.transaction_ref || '-')}</td><td><span class="yaye-pill ${g.status === 'Approved' ? 'yaye-pill-green' : 'yaye-pill-gold'}">${esc(g.status)}</span></td></tr>`).join('') : '<tr><td colspan="5">በዚህ ስልክ ቁጥር የተመዘገበ ስጦታ አልተገኘም።</td></tr>'}
              </table>
            </div>
            <div class="f22-card f22-tbl-wrap">
              <h3 style="margin-top:0;">🤝 የቃል ኪዳን ሁኔታ</h3>
              <table class="f22-tbl">
                <tr><th>ፕሮጀክት</th><th>ቃል የተገባ</th><th>የተከፈለ</th><th>ቀሪ</th></tr>
                ${pledges.length ? pledges.map(p => `<tr><td>${esc(p.campaign)}</td><td>${money(p.pledged_amount)}</td><td>${money(p.paid_amount)}</td><td>${money(Math.max(0, Number(p.pledged_amount) - Number(p.paid_amount)))}</td></tr>`).join('') : '<tr><td colspan="4">የተመዘገበ ቃል ኪዳን የለም።</td></tr>'}
              </table>
            </div>` : ''}`;
        res.send(renderLayout(req, { title: 'My Giving History', body }));
    });

    // =========================================================================
    // #20 EXPENSE APPROVAL WORKFLOW (/expense-requests — Staff -> Chairperson -> Finance)
    // =========================================================================
    app.get('/expense-requests', requireRole('chairperson', 'secretary', 'treasurer', 'auditor', 'deacon', 'elders'), async (req, res) => {
        const lang = getLang(req);
        await featuresReady;
        const rows = await q('SELECT * FROM expense_requests ORDER BY id DESC LIMIT 50');
        const canApprove = hasRole(req, 'chairperson', 'treasurer');

        const body = `
          ${backBar('💳 20. የወጪ መጠየቂያና ማጽደቂያ ሂደት (Expense Approval Workflow)', lang)}
          <div class="f22-card">
            <h3 style="margin-top:0;">+ አዲስ የወጪ ጥያቄ አቅርብ</h3>
            <form method="POST" action="/expense-requests/create?lang=${lang}" class="f22-row">
              <input class="f22-in" name="department" placeholder="የአገልግሎት ክፍል (ለምሳሌ መዘምራን / ድምፅ) *" required />
              <input class="f22-in" name="purpose" placeholder="የወጪው ምክንያት *" required />
              <input class="f22-in" type="number" step="0.01" name="amount" placeholder="የተጠየቀ ገንዘብ (ETB) *" required />
              <button type="submit" class="f22-btn f22-blue">📤 ጥያቄ ላክ</button>
            </form>
          </div>
          <div class="f22-card f22-tbl-wrap">
            <table class="f22-tbl">
              <tr><th>ጠያቂ & ክፍል</th><th>ምክንያት</th><th>መጠን (ETB)</th><th>ሁኔታ</th>${canApprove ? '<th>ውሳኔ</th>' : ''}</tr>
              ${rows.map(r => `
                <tr>
                  <td><strong>${esc(r.requester_name)}</strong><br/><small>${esc(r.department)}</small></td>
                  <td>${esc(r.purpose)}</td>
                  <td><strong>${money(r.amount)}</strong></td>
                  <td><span class="yaye-pill ${r.status === 'Approved' ? 'yaye-pill-green' : (r.status === 'Rejected' ? 'yaye-pill-red' : 'yaye-pill-gold')}">${esc(r.status)}</span></td>
                  ${canApprove ? `<td>${r.status === 'Pending' ? `
                    <div style="display:flex;gap:4px;">
                      <form method="POST" action="/expense-requests/decide/${r.id}?act=approve&lang=${lang}" style="margin:0;"><button class="f22-btn f22-green" style="padding:4px 8px;">✓ አጽድቅ</button></form>
                      <form method="POST" action="/expense-requests/decide/${r.id}?act=reject&lang=${lang}" style="margin:0;"><button class="f22-btn f22-red" style="padding:4px 8px;">✕ ውድቅ</button></form>
                    </div>` : esc(r.reviewed_by || '')}</td>` : ''}
                </tr>`).join('')}
            </table>
          </div>`;
        res.send(renderLayout(req, { title: 'Expense Approval Workflow', body }));
    });

    app.post('/expense-requests/create', requireRole('chairperson', 'secretary', 'treasurer', 'auditor', 'deacon', 'elders'), async (req, res) => {
        const lang = getLang(req);
        await q('INSERT INTO expense_requests (requester_name, department, purpose, amount) VALUES ($1,$2,$3,$4)', [
            req.session.user.full_name, xss(req.body.department || ''), xss(req.body.purpose || ''), parseFloat(req.body.amount) || 0
        ]);
        res.redirect(`/expense-requests?saved=1&lang=${lang}`);
    });

    app.post('/expense-requests/decide/:id', requireRole('chairperson', 'treasurer'), async (req, res) => {
        const lang = getLang(req);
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
        res.redirect(`/expense-requests?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // #21 TRANSFER & RECOMMENDATION LETTER (/transfer-letter)
    // =========================================================================
    app.get('/transfer-letter', async (req, res) => {
        const lang = getLang(req);
        await featuresReady;
        const staff = hasRole(req, 'chairperson', 'secretary');
        const rows = staff ? await q('SELECT * FROM transfer_letters ORDER BY id DESC LIMIT 40') : [];

        const body = `
          ${backBar('✉️ 21. የመዘዋወሪያና ምስክርነት ደብዳቤ (Transfer & Recommendation Letter)', lang)}
          <div class="f22-card">
            <h3 style="margin-top:0;">📄 የሸኚ ወይም የምስክርነት ደብዳቤ ይጠይቁ</h3>
            <form method="POST" action="/transfer-letter/request?lang=${lang}" class="f22-row">
              <input class="f22-in" name="member_name" placeholder="ሙሉ ስም *" required />
              <input class="f22-in" name="member_code" placeholder="የአባልነት ኮድ (Optional)" />
              <input class="f22-in" name="destination_church" placeholder="የሚሄዱበት ቤተክርስቲያን / አድራሻ *" required />
              <select class="f22-in" name="letter_type"><option value="የአባልነት መዘዋወሪያ (ሸኚ) ደብዳቤ">የመዘዋወሪያ (ሸኚ) ደብዳቤ</option><option value="የመልካም ምስክርነት ደብዳቤ">የምስክርነት ደብዳቤ</option></select>
              <button type="submit" class="f22-btn f22-green">✉️ ደብዳቤ ጠይቅ</button>
            </form>
          </div>
          ${staff ? `
            <div class="f22-card f22-tbl-wrap">
              <h3 style="margin-top:0;">📋 የቀረቡ የደብዳቤ ጥያቄዎች</h3>
              <table class="f22-tbl">
                <tr><th>ኮድ</th><th>አባል</th><th>ዓይነት</th><th>መድረሻ</th><th>እርምጃ</th></tr>
                ${rows.map(l => `
                  <tr>
                    <td><code>${esc(l.letter_code)}</code></td><td><strong>${esc(l.member_name)}</strong></td><td>${esc(l.letter_type)}</td><td>${esc(l.destination_church)}</td>
                    <td><a href="/transfer-letter/print/${l.id}" class="f22-btn f22-blue" style="padding:5px 10px;">🖨️ ኦፊሴላዊ ደብዳቤ አትም</a></td>
                  </tr>`).join('')}
              </table>
            </div>` : '<div class="f22-card">ጥያቄዎን ሲልኩ ጸሐፊው ወይም ሊቀመንበሩ በQR የተረጋገጠ ኦፊሴላዊ ደብዳቤ ያትሙልዎታል።</div>'}`;
        res.send(renderLayout(req, { title: 'Transfer Letter', body }));
    });

    app.post('/transfer-letter/request', async (req, res) => {
        const lang = getLang(req);
        const code = 'YAYE-LTR-' + crypto.randomInt(1000, 9999);
        await q('INSERT INTO transfer_letters (letter_code, member_name, member_code, destination_church, letter_type, status) VALUES ($1,$2,$3,$4,$5,$6)', [
            code, xss(req.body.member_name || ''), xss(req.body.member_code || ''), xss(req.body.destination_church || ''), xss(req.body.letter_type || 'Transfer Letter'), isStaff(req) ? 'Approved' : 'Pending'
        ]);
        res.redirect(`/transfer-letter?saved=1&lang=${lang}`);
    });

    app.get('/transfer-letter/print/:id', requireRole('chairperson', 'secretary'), async (req, res) => {
        const l = await qOne('SELECT * FROM transfer_letters WHERE id=$1', [req.params.id]);
        if (!l) return res.status(404).send('Letter not found');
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
  </div>
</body></html>`);
    });

    // =========================================================================
    // #22 CHOIR & STAFF QR CHECK-IN (/qr-checkin)
    // =========================================================================
    app.get('/qr-checkin', async (req, res) => {
        const lang = getLang(req);
        await featuresReady;
        const sessions = await q('SELECT * FROM checkin_sessions ORDER BY id DESC LIMIT 10');
        const logs = await q('SELECT * FROM checkin_logs ORDER BY id DESC LIMIT 30');
        const host = `${req.protocol}://${req.get('host')}`;
        const staff = isStaff(req);

        const body = `
          ${backBar('📲 22. የአገልጋዮችና መዘምራን QR ፈጣን ተገኝነት (QR Check-In)', lang)}
          ${staff ? `
            <div class="f22-card">
              <h3 style="margin-top:0;">+ አዲስ የስብሰባ/ልምምድ QR ኮድ ፍጠር</h3>
              <form method="POST" action="/qr-checkin/create?lang=${lang}" class="f22-row">
                <input class="f22-in" name="title" placeholder="የፕሮግራሙ ስም (ለምሳሌ የቅዳሜ መዘምራን ልምምድ) *" required />
                <input class="f22-in" name="group_name" placeholder="ቡድን (መዘምራን / ዲያቆናት / አመራር)" />
                <button type="submit" class="f22-btn f22-blue">📲 QR ፍጠር</button>
              </form>
            </div>` : ''}
          <div class="f22-grid">
            ${sessions.map(s => {
              const scanUrl = `${host}/qr-checkin/scan/${encodeURIComponent(s.session_code)}`;
              return `
                <div class="f22-card" style="text-align:center;">
                  <span class="yaye-pill yaye-pill-blue">${esc(s.group_name || 'አገልጋዮች')}</span>
                  <h3 style="margin:8px 0;">${esc(s.title)}</h3>
                  <img src="/qr.png?d=${encodeURIComponent(scanUrl)}" alt="Check-in QR" style="width:130px;height:130px;border:1px solid #cbd5e1;padding:4px;border-radius:10px;background:#fff;" />
                  <div style="margin-top:10px;"><a href="/qr-checkin/scan/${encodeURIComponent(s.session_code)}" class="f22-btn f22-green">✅ አሁን Check-In አድርግ</a></div>
                </div>`;
            }).join('')}
          </div>
          ${staff ? `
            <div class="f22-card f22-tbl-wrap">
              <h3 style="margin-top:0;">✅ የቅርብ ጊዜ Check-In ዝርዝር (${logs.length})</h3>
              <table class="f22-tbl">
                <tr><th>ኮድ</th><th>ስም</th><th>ስልክ</th><th>ዘርፍ</th></tr>
                ${logs.map(l => `<tr><td><code>${esc(l.session_code)}</code></td><td><strong>${esc(l.attendee_name)}</strong></td><td>${esc(l.phone || '-')}</td><td>${esc(l.role_tag || '-')}</td></tr>`).join('')}
              </table>
            </div>` : ''}`;
        res.send(renderLayout(req, { title: 'QR Check-In', body }));
    });

    app.post('/qr-checkin/create', requireRole('chairperson', 'secretary', 'deacon', 'elders'), async (req, res) => {
        const lang = getLang(req);
        const scode = 'CHK-' + crypto.randomInt(1000, 9999);
        await q('INSERT INTO checkin_sessions (session_code, title, group_name, created_by) VALUES ($1,$2,$3,$4)', [
            scode, xss(req.body.title || ''), xss(req.body.group_name || ''), req.session.user.full_name
        ]);
        res.redirect(`/qr-checkin?saved=1&lang=${lang}`);
    });

    app.get('/qr-checkin/scan/:code', async (req, res) => {
        const lang = getLang(req);
        const code = String(req.params.code || '');
        const sess = await qOne('SELECT * FROM checkin_sessions WHERE session_code=$1', [code]);
        const body = `
          ${backBar('📲 ፈጣን የተገኝነት ማረጋገጫ (Quick Check-In)', lang)}
          <div class="f22-card" style="max-width:480px;margin:0 auto;">
            <h3 style="margin-top:0;">✅ ${esc(sess ? sess.title : code)}</h3>
            <form method="POST" action="/qr-checkin/scan/${encodeURIComponent(code)}?lang=${lang}">
              <input class="f22-in" name="attendee_name" placeholder="ሙሉ ስምዎ *" required />
              <input class="f22-in" name="phone" placeholder="ስልክ ቁጥር" />
              <input class="f22-in" name="role_tag" placeholder="የአገልግሎት ክፍል (ለምሳሌ መዘምራን)" />
              <button type="submit" class="f22-btn f22-green" style="width:100%;justify-content:center;">✅ ተገኝቻለሁ (Check In)</button>
            </form>
          </div>`;
        res.send(renderLayout(req, { title: 'Quick Check-In', body }));
    });

    app.post('/qr-checkin/scan/:code', async (req, res) => {
        const lang = getLang(req);
        await q('INSERT INTO checkin_logs (session_code, attendee_name, phone, role_tag) VALUES ($1,$2,$3,$4)', [
            xss(req.params.code || ''), xss(req.body.attendee_name || ''), xss(req.body.phone || ''), xss(req.body.role_tag || '')
        ]);
        res.redirect(`/qr-checkin?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // #23 LIVE CHURCH POLLS & SURVEYS (/polls)
    // =========================================================================
    app.get('/polls', async (req, res) => {
        const lang = getLang(req);
        await featuresReady;
        const polls = await q('SELECT * FROM church_polls ORDER BY id DESC LIMIT 15');
        const staffForm = isStaff(req) ? `
          <div class="f22-card">
            <h3 style="margin-top:0;">+ አዲስ የምዕመናን ድምፅ መስጫ ፍጠር (Staff)</h3>
            <form method="POST" action="/polls/create?lang=${lang}">
              <input class="f22-in" name="question" placeholder="ጥያቄ (ለምሳሌ የቀጣዩ ኮንፈረንስ ቀን የቱ ይሻላል?) *" required />
              <div class="f22-row">
                <input class="f22-in" name="opt1" placeholder="ምርጫ 1 *" required />
                <input class="f22-in" name="opt2" placeholder="ምርጫ 2 *" required />
                <input class="f22-in" name="opt3" placeholder="ምርጫ 3 (Optional)" />
              </div>
              <button type="submit" class="f22-btn f22-purple">🗳️ ድምፅ መስጫ ክፈት</button>
            </form>
          </div>` : '';

        const body = `
          ${backBar('🗳️ 23. የምዕመናን የድምፅ መስጫ እና መጠይቅ (Live Polls)', lang)}
          ${staffForm}
          ${polls.length ? polls.map(p => {
            const tot = Math.max(1, (p.votes1 || 0) + (p.votes2 || 0) + (p.votes3 || 0));
            const opts = [[1, p.opt1, p.votes1 || 0], [2, p.opt2, p.votes2 || 0], ...(p.opt3 ? [[3, p.opt3, p.votes3 || 0]] : [])];
            return `
              <div class="f22-card">
                <h3 style="margin-top:0;">🗳️ ${esc(p.question)}</h3>
                ${opts.map(([idx, lbl, v]) => {
                  const pct = Math.round((v / tot) * 100);
                  return `
                    <div style="margin-bottom:10px;">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                        <span><strong>${esc(lbl)}</strong> (${v} ድምፅ — ${pct}%)</span>
                        <form method="POST" action="/polls/vote/${p.id}?opt=${idx}&lang=${lang}" style="margin:0;">
                          <button type="submit" class="f22-btn f22-blue" style="padding:4px 12px;">ድምፅ ስጥ</button>
                        </form>
                      </div>
                      <div class="f22-bar" style="height:10px;"><div class="f22-fill" style="width:${pct}%;"></div></div>
                    </div>`;
                }).join('')}
              </div>`;
          }).join('') : '<div class="f22-card">እስካሁን የተከፈተ የድምፅ መስጫ የለም።</div>'}`;
        res.send(renderLayout(req, { title: 'Church Polls', body }));
    });

    app.post('/polls/create', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        const lang = getLang(req);
        await q('INSERT INTO church_polls (question, opt1, opt2, opt3) VALUES ($1,$2,$3,$4)', [
            xss(req.body.question || ''), xss(req.body.opt1 || ''), xss(req.body.opt2 || ''), xss(req.body.opt3 || '')
        ]);
        res.redirect(`/polls?saved=1&lang=${lang}`);
    });

    app.post('/polls/vote/:id', async (req, res) => {
        const lang = getLang(req);
        const opt = parseInt(req.query.opt, 10);
        if (opt === 1) await q('UPDATE church_polls SET votes1 = votes1 + 1 WHERE id=$1', [req.params.id]);
        if (opt === 2) await q('UPDATE church_polls SET votes2 = votes2 + 1 WHERE id=$1', [req.params.id]);
        if (opt === 3) await q('UPDATE church_polls SET votes3 = votes3 + 1 WHERE id=$1', [req.params.id]);
        res.redirect(`/polls?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // #24 EMERGENCY ALERT BANNER CONTROL (/emergency-alert — Staff)
    // =========================================================================
    app.get('/emergency-alert', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        const lang = getLang(req);
        await featuresReady;
        await refreshAlertCache();

        const body = `
          ${backBar('🚨 24. የአስቸኳይ ጊዜ ማሳወቂያ ባነር መቆጣጠሪያ (Emergency Alert Banner)', lang)}
          <div class="f22-card">
            <h3 style="margin-top:0;">አሁን ያለው ሁኔታ: ${activeAlertCache.active ? '<span class="yaye-pill yaye-pill-red">🚨 በርቷል (ACTIVE)</span>' : '<span class="yaye-pill yaye-pill-green">ጠፍቷል (OFF)</span>'}</h3>
            <form method="POST" action="/emergency-alert/set?lang=${lang}">
              <div class="f22-row">
                <select class="f22-in" name="level">
                  <option value="urgent">🚨 ቀይ — አስቸኳይ ማሳወቂያ / መርዶ / የጸሎት ጥሪ</option>
                  <option value="info">📢 ሰማያዊ — አስፈላጊ የፕሮግራም ለውጥ</option>
                </select>
                <input class="f22-in" name="title" placeholder="ርዕስ (ለምሳሌ አስቸኳይ የጸሎት ጥሪ) *" required />
              </div>
              <textarea class="f22-in" name="message" rows="2" placeholder="ከሁሉም ገጾች አናት ላይ የሚታይ አጭር መልዕክት *" required></textarea>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="submit" class="f22-btn f22-red">🚨 ባነሩን አብራ (Publish Live)</button>
                <a href="/emergency-alert/clear?lang=${lang}" class="f22-btn f22-green">✓ ባነሩን አጥፋ (Turn Off)</a>
              </div>
            </form>
          </div>`;
        res.send(renderLayout(req, { title: 'Emergency Alert Banner', body }));
    });

    app.post('/emergency-alert/set', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        const lang = getLang(req);
        await q('UPDATE emergency_alerts SET is_active = FALSE');
        await q('INSERT INTO emergency_alerts (level, title, message, is_active, created_by) VALUES ($1,$2,$3,TRUE,$4)', [
            xss(req.body.level || 'urgent'), xss(req.body.title || ''), xss(req.body.message || ''), req.session.user.full_name
        ]);
        await refreshAlertCache();
        res.redirect(`/emergency-alert?saved=1&lang=${lang}`);
    });

    app.get('/emergency-alert/clear', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
        const lang = getLang(req);
        await q('UPDATE emergency_alerts SET is_active = FALSE');
        await refreshAlertCache();
        res.redirect(`/emergency-alert?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // #25 MINISTRY & DEMOGRAPHICS ANALYTICS (/analytics)
    // =========================================================================
    app.get('/analytics', async (req, res) => {
        const lang = getLang(req);
        await featuresReady;
        const byGender = await q("SELECT COALESCE(NULLIF(gender,''),'Unspecified') AS lbl, COUNT(*)::int AS c FROM members GROUP BY lbl");
        const byMinistry = await q("SELECT COALESCE(NULLIF(ministry,''),'Congregation') AS lbl, COUNT(*)::int AS c FROM members GROUP BY lbl ORDER BY c DESC LIMIT 8");
        const byKetena = await q("SELECT COALESCE(NULLIF(cell_group,''),'Unassigned') AS lbl, COUNT(*)::int AS c FROM members GROUP BY lbl ORDER BY c DESC LIMIT 8");
        const totalMembers = byGender.reduce((s, r) => s + r.c, 0);
        const totalFamilies = (await qOne('SELECT COUNT(*)::int AS c FROM families'))?.c || 0;
        const totalKids = (await qOne('SELECT COUNT(*)::int AS c FROM sunday_school'))?.c || 0;
        const totalGroups = (await qOne('SELECT COUNT(*)::int AS c FROM cell_groups'))?.c || 0;

        const body = `
          ${backBar('📊 25. የአጥቢያው አጠቃላይ ስታቲስቲክስ (Demographics & Ministry Analytics)', lang)}
          <div class="yaye-stats-row">
            <div class="yaye-stat-card"><div class="yaye-stat-val">${totalMembers}</div><div class="yaye-stat-lbl">ጠቅላላ አባላት</div></div>
            <div class="yaye-stat-card"><div class="yaye-stat-val">${totalFamilies}</div><div class="yaye-stat-lbl">የተመዘገቡ ቤተሰቦች</div></div>
            <div class="yaye-stat-card"><div class="yaye-stat-val">${totalKids}</div><div class="yaye-stat-lbl">የሰንበት ት/ቤት ሕፃናት</div></div>
            <div class="yaye-stat-card"><div class="yaye-stat-val">${totalGroups}</div><div class="yaye-stat-lbl">የቤት ህብረቶች (ቀጠና)</div></div>
          </div>
          <div class="f22-grid">
            <div class="f22-card"><h3 style="margin-top:0;">👥 የአባላት ስርጭት በጾታ</h3><canvas id="anGender" height="190"></canvas></div>
            <div class="f22-card"><h3 style="margin-top:0;">⛪ የአባላት ስርጭት በአገልግሎት ዘርፍ</h3><canvas id="anMin" height="190"></canvas></div>
            <div class="f22-card"><h3 style="margin-top:0;">🏘️ የአባላት ስርጭት በቀጠና (Cell Group)</h3><canvas id="anKet" height="190"></canvas></div>
          </div>
          <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
          <script>
            new Chart(document.getElementById('anGender'), {
              type: 'doughnut',
              data: { labels: ${JSON.stringify(byGender.length ? byGender.map(r => r.lbl) : ['No Data'])}, datasets: [{ data: ${JSON.stringify(byGender.length ? byGender.map(r => r.c) : [1])}, backgroundColor: ['#1e3a8a','#db2777','#d97706'] }] }
            });
            new Chart(document.getElementById('anMin'), {
              type: 'bar',
              data: { labels: ${JSON.stringify(byMinistry.length ? byMinistry.map(r => r.lbl) : ['No Data'])}, datasets: [{ label: 'አባላት', data: ${JSON.stringify(byMinistry.length ? byMinistry.map(r => r.c) : [0])}, backgroundColor: '#15803d', borderRadius: 6 }] }
            });
            new Chart(document.getElementById('anKet'), {
              type: 'bar',
              data: { labels: ${JSON.stringify(byKetena.length ? byKetena.map(r => r.lbl) : ['No Data'])}, datasets: [{ label: 'አባላት', data: ${JSON.stringify(byKetena.length ? byKetena.map(r => r.c) : [0])}, backgroundColor: '#7c3aed', borderRadius: 6 }] }
            });
          </script>`;
        res.send(renderLayout(req, { title: 'Church Analytics', body }));
    });
};
