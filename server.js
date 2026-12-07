/**
 * server.js — Yaye Local Church Portal (Complete 10-Dashboard Production Server)
 * Auto Ethiopian Calendar + EAT Time for Treasurer & Deacon + Full 3-Language Engine (AM / EN / SID)
 */
try { require('dotenv').config(); } catch (_) {}

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const { Pool } = require('pg');
const multer = require('multer');
const bcrypt = require('bcryptjs');

let helmet = null;
let compression = null;
try { helmet = require('helmet'); } catch (_) {}
try { compression = require('compression'); } catch (_) {}

const { attachUpgradeRoutes } = require('./upgrade-middleware');
const { getActiveLang, normalizeLang } = require('./trilingual-ethiopian');

// Global crash shields (prevents 502 Bad Gateway / Exited with status 1 on Node.js v24)
process.on('unhandledRejection', (reason) => {
    console.error('[Unhandled Rejection Caught]', reason && reason.stack ? reason.stack : reason);
});
process.on('uncaughtException', (err) => {
    console.error('[Uncaught Exception Caught]', err && err.stack ? err.stack : err);
});

const app = express();
const PORT = process.env.PORT || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Auto-wrap ALL Express 4 async route handlers so rejected promises never crash the server
['get', 'post', 'put', 'delete', 'patch'].forEach((method) => {
    const orig = app[method].bind(app);
    app[method] = function (routePath, ...handlers) {
        if (method === 'get' && handlers.length === 0) return orig(routePath);
        const safeHandlers = handlers.map((fn) => {
            if (typeof fn !== 'function' || fn.length === 4) return fn;
            return function wrappedHandler(req, res, next) {
                try {
                    const out = fn(req, res, next);
                    if (out && typeof out.catch === 'function') out.catch(next);
                } catch (err) {
                    next(err);
                }
            };
        });
        return orig(routePath, ...safeHandlers);
    };
});

app.set('trust proxy', 1);

if (compression) app.use(compression());
if (helmet) {
    app.use(helmet({
        contentSecurityPolicy: false,
        crossOriginEmbedderPolicy: false
    }));
}

app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1d' }));

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL && !process.env.DATABASE_URL.includes('localhost')
        ? { rejectUnauthorized: false }
        : false,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 15000
});

pool.on('error', (err) => console.error('[PG Pool Error]', err.message));

const q = async (text, params = []) => (await pool.query(text, params)).rows;
const qOne = async (text, params = []) => (await pool.query(text, params)).rows[0] || null;

app.use(session({
    store: new pgSession({
        pool,
        tableName: 'session',
        createTableIfMissing: false,
        pruneSessionInterval: 60 * 15
    }),
    secret: process.env.SESSION_SECRET || 'YayeChurchPortalSecret2026!',
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: isProd,
        maxAge: 7 * 24 * 60 * 60 * 1000
    }
}));

// Global 3-Language Persistence Middleware:
// Clicking any of the 3 languages once saves it in cookie + session & syncs req.query.lang for ALL modules (including ui-theme.js!)
app.use((req, res, next) => {
    if (req.query && req.query.lang) {
        const chosen = normalizeLang(req.query.lang);
        res.cookie('yaye_lang', chosen, { maxAge: 365 * 24 * 60 * 60 * 1000, path: '/', sameSite: 'lax' });
        if (req.session) req.session.lang = chosen;
        req.query.lang = chosen;
    } else {
        const active = getActiveLang(req);
        req.query.lang = active;
    }
    next();
});

const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname || '').toLowerCase();
        cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
    }
});

const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

const saveFileToDb = async (file) => {
    if (!file) return null;
    try {
        const data = fs.readFileSync(file.path);
        await q(
            `INSERT INTO stored_files (name, mime, data) VALUES ($1, $2, $3)
             ON CONFLICT (name) DO UPDATE SET mime = EXCLUDED.mime, data = EXCLUDED.data`,
            [file.filename, file.mimetype || 'application/octet-stream', data]
        );
    } catch (_) {}
    return file.filename;
};

async function initDb() {
    // 1. Core Portal Tables
    await q(`CREATE TABLE IF NOT EXISTS stored_files (name TEXT PRIMARY KEY, mime TEXT, data BYTEA, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS staff_users (id SERIAL PRIMARY KEY, role TEXT UNIQUE NOT NULL, username TEXT NOT NULL, full_name TEXT NOT NULL, password_hash TEXT NOT NULL, updated_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS activity_logs (id SERIAL PRIMARY KEY, actor_role TEXT, actor_name TEXT, action TEXT, details TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS members (id SERIAL PRIMARY KEY, member_code TEXT UNIQUE NOT NULL, full_name TEXT NOT NULL, gender TEXT, phone TEXT, address TEXT, ministry TEXT, cell_group TEXT, baptism_date TEXT, photo_file TEXT, status TEXT DEFAULT 'Active', created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS finance_records (id SERIAL PRIMARY KEY, tx_type TEXT NOT NULL, category TEXT NOT NULL, amount NUMERIC(12,2) NOT NULL DEFAULT 0, payer_or_payee TEXT, reference_no TEXT, notes TEXT, recorded_by TEXT, verified_by_auditor BOOLEAN DEFAULT FALSE, flagged_by_auditor BOOLEAN DEFAULT FALSE, auditor_note TEXT, tx_date DATE DEFAULT CURRENT_DATE, eth_date TEXT, eth_time TEXT, recorded_at_eat TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS deacon_offerings (id SERIAL PRIMARY KEY, service_date DATE DEFAULT CURRENT_DATE, service_type TEXT, cash_amount NUMERIC(12,2) DEFAULT 0, digital_amount NUMERIC(12,2) DEFAULT 0, counted_by TEXT, witnesses TEXT, notes TEXT, eth_date TEXT, eth_time TEXT, recorded_at_eat TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS special_gifts (id SERIAL PRIMARY KEY, donor_name TEXT, phone TEXT, purpose TEXT, amount NUMERIC(12,2) DEFAULT 0, payment_method TEXT, transaction_ref TEXT, receipt_file TEXT, status TEXT DEFAULT 'Pending', eth_date TEXT, eth_time TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS suggestions (id SERIAL PRIMARY KEY, sender_name TEXT, category TEXT, message TEXT NOT NULL, reply TEXT, status TEXT DEFAULT 'New', is_read BOOLEAN DEFAULT FALSE, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS elders_requests (id SERIAL PRIMARY KEY, requester_name TEXT NOT NULL, phone TEXT, request_type TEXT, details TEXT NOT NULL, assigned_elder TEXT, status TEXT DEFAULT 'Open', elder_notes TEXT, prayed_count INT DEFAULT 1, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS announcements (id SERIAL PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL, category TEXT DEFAULT 'General', event_date TEXT, attachment_file TEXT, created_by TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS bank_accounts (id SERIAL PRIMARY KEY, bank_name TEXT NOT NULL, account_name TEXT NOT NULL, account_number TEXT NOT NULL, is_active BOOLEAN DEFAULT TRUE);`);

    // 2. 15 Admin Feature Tables
    await q(`CREATE TABLE IF NOT EXISTS church_assets (id SERIAL PRIMARY KEY, asset_code TEXT, item_name TEXT NOT NULL, category TEXT DEFAULT 'General', quantity INT DEFAULT 1, condition TEXT DEFAULT 'Good', assigned_to TEXT, notes TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS meeting_minutes (id SERIAL PRIMARY KEY, meeting_date DATE DEFAULT CURRENT_DATE, committee TEXT DEFAULT 'Church Board', title TEXT NOT NULL, decisions TEXT NOT NULL, action_owner TEXT, status TEXT DEFAULT 'Pending', created_by TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS monthly_budgets (id SERIAL PRIMARY KEY, budget_month TEXT NOT NULL, category TEXT NOT NULL, planned_amount NUMERIC(12,2) NOT NULL DEFAULT 0, created_by TEXT, created_at TIMESTAMPTZ DEFAULT NOW(), UNIQUE(budget_month, category));`);
    await q(`CREATE TABLE IF NOT EXISTS service_attendance (id SERIAL PRIMARY KEY, service_date DATE DEFAULT CURRENT_DATE, service_type TEXT NOT NULL, adults INT DEFAULT 0, youth INT DEFAULT 0, children INT DEFAULT 0, new_guests INT DEFAULT 0, total_count INT DEFAULT 0, recorded_by TEXT, notes TEXT, eth_date TEXT, eth_time TEXT, recorded_at_eat TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS duty_rosters (id SERIAL PRIMARY KEY, service_date TEXT NOT NULL, service_type TEXT DEFAULT 'Sunday Main Service', worship_leader TEXT, preacher TEXT, choir_group TEXT, sound_tech TEXT, ushers TEXT, created_by TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);

    // 3. 22 Integrated Ministry Feature Tables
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

    // Safe column migrations (including Ethiopian Calendar date & time columns!)
    const migrations = [
        "ALTER TABLE finance_records ADD COLUMN IF NOT EXISTS flagged_by_auditor BOOLEAN DEFAULT FALSE",
        "ALTER TABLE finance_records ADD COLUMN IF NOT EXISTS auditor_note TEXT",
        "ALTER TABLE finance_records ADD COLUMN IF NOT EXISTS tx_date DATE DEFAULT CURRENT_DATE",
        "ALTER TABLE finance_records ADD COLUMN IF NOT EXISTS verified_by_auditor BOOLEAN DEFAULT FALSE",
        "ALTER TABLE finance_records ADD COLUMN IF NOT EXISTS eth_date TEXT",
        "ALTER TABLE finance_records ADD COLUMN IF NOT EXISTS eth_time TEXT",
        "ALTER TABLE finance_records ADD COLUMN IF NOT EXISTS recorded_at_eat TEXT",
        "ALTER TABLE deacon_offerings ADD COLUMN IF NOT EXISTS eth_date TEXT",
        "ALTER TABLE deacon_offerings ADD COLUMN IF NOT EXISTS eth_time TEXT",
        "ALTER TABLE deacon_offerings ADD COLUMN IF NOT EXISTS recorded_at_eat TEXT",
        "ALTER TABLE service_attendance ADD COLUMN IF NOT EXISTS eth_date TEXT",
        "ALTER TABLE service_attendance ADD COLUMN IF NOT EXISTS eth_time TEXT",
        "ALTER TABLE service_attendance ADD COLUMN IF NOT EXISTS recorded_at_eat TEXT",
        "ALTER TABLE special_gifts ADD COLUMN IF NOT EXISTS eth_date TEXT",
        "ALTER TABLE special_gifts ADD COLUMN IF NOT EXISTS eth_time TEXT",
        "ALTER TABLE suggestions ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'New'",
        "ALTER TABLE suggestions ADD COLUMN IF NOT EXISTS reply TEXT",
        "ALTER TABLE suggestions ADD COLUMN IF NOT EXISTS is_read BOOLEAN DEFAULT FALSE",
        "ALTER TABLE elders_requests ADD COLUMN IF NOT EXISTS prayed_count INT DEFAULT 1",
        "ALTER TABLE elders_requests ADD COLUMN IF NOT EXISTS assigned_elder TEXT",
        "ALTER TABLE elders_requests ADD COLUMN IF NOT EXISTS elder_notes TEXT",
        "ALTER TABLE members ADD COLUMN IF NOT EXISTS birth_date TEXT",
        "ALTER TABLE members ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Active'",
        "ALTER TABLE members ADD COLUMN IF NOT EXISTS cell_group TEXT"
    ];
    for (const sql of migrations) {
        try { await q(sql); } catch (_) {}
    }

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

    const hCount = await qOne('SELECT COUNT(*)::int AS c FROM hymns');
    if (!hCount || hCount.c === 0) {
        await q("INSERT INTO hymns (hymn_no, title, language, choir_group, lyrics) VALUES ('001', 'እግዚአብሔር ታማኝ ነው', 'አማርኛ', 'ዋና መዘምራን', 'እግዚአብሔር ታማኝ ነው በሁሉ ዘመን\nምሕረቱም አያልቅም ለዘላለም\nስሙን እንባርካለን በያዬ አጥቢያ\nክብርና ምስጋና ይሁን ለጌታ!')");
    }

    const defaults = [
        ['chairperson', 'chairperson', 'Yaye Church Chairperson', 'YayeChair2026!'],
        ['secretary', 'secretary', 'Yaye Church Secretary', 'YayeSec2026!'],
        ['treasurer', 'treasurer', 'Yaye Church Treasurer', 'YayeTreas2026!'],
        ['auditor', 'auditor', 'Yaye Church Auditor', 'YayeAudit2026!'],
        ['deacon', 'deacon', 'Yaye Head Deacon', 'YayeDeacon2026!'],
        ['elders', 'elders', 'Yaye Elders Council', 'YayeElders2026!']
    ];

    for (const [role, username, fullName, plainPass] of defaults) {
        const exists = await qOne('SELECT id FROM staff_users WHERE role = $1', [role]);
        if (!exists) {
            const hash = await bcrypt.hash(plainPass, 10);
            await q('INSERT INTO staff_users (role, username, full_name, password_hash) VALUES ($1, $2, $3, $4)', [role, username, fullName, hash]);
        }
    }
}

const ready = initDb().catch((err) => console.error('[DB Init Error]', err));

const logActivity = async (req, action, details = '') => {
    try {
        const u = req.session && req.session.user;
        await q('INSERT INTO activity_logs (actor_role, actor_name, action, details) VALUES ($1, $2, $3, $4)',
            [u ? u.role : 'public', u ? u.full_name : 'Guest', action, String(details).slice(0, 500)]);
    } catch (_) {}
};

const lazyPruneSessions = () => {};

const requireRole = (...roles) => (req, res, next) => {
    const u = req.session && req.session.user;
    if (!u || (roles.length && !roles.includes(u.role))) {
        const target = roles[0] || '';
        const lang = getActiveLang(req);
        return res.redirect(`/login?role=${encodeURIComponent(target)}&lang=${lang}`);
    }
    next();
};

const ctx = { pool, q, qOne, ready, upload, uploadDir, saveFileToDb, logActivity, lazyPruneSessions, requireRole };

const safeMount = (modPath, fnOverride) => {
    try {
        const fn = fnOverride || require(modPath);
        if (typeof fn === 'function') fn(app, ctx);
    } catch (err) {
        console.error(`[SafeMount Error in ${modPath}]`, err && err.stack ? err.stack : err);
    }
};

safeMount('./id-card-system');
safeMount('./upgrade-middleware', attachUpgradeRoutes);
safeMount('./chairperson-25-suite');
safeMount('./enterprise-20-features');
safeMount('./church-22-features');
safeMount('./public-portal');
safeMount('./staff-dashboards');

app.use((err, req, res, next) => {
    console.error('[Express Error]', err);
    if (res.headersSent) return next(err);
    res.status(500).send(`
        <div style="font-family:sans-serif;padding:24px;max-width:560px;margin:40px auto;border:1px solid #fecaca;background:#fef2f2;border-radius:12px;">
            <h2 style="color:#991b1b;margin-top:0;">Something went wrong. Please go back and try again.</h2>
            <p style="color:#4b5563;">${err.message ? String(err.message).replace(/</g, '&lt;') : 'Unexpected server error'}</p>
            <a href="/" style="display:inline-block;margin-top:12px;color:#1e3a8a;font-weight:bold;">&larr; Home</a>
        </div>
    `);
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Yaye Local Church Portal running on port ${PORT}`);
});
